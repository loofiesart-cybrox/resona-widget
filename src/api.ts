import type {
  CardStatus,
  CollectorProfile,
  DiscoverCard,
  DiscoverRequest,
  DiscoverResponse,
  HealthResponse,
  PersistedTasteState,
  ProfileEventPayload,
  ProfileEventResponse,
  SavedDeckItem,
} from './types';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'http://localhost:8000')
).replace(/\/+$/, '');

export function getOptimizedImageUrl(imageUrl: string, width = 640): string {
  const trimmed = (imageUrl || '').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${API_BASE_URL}/v1/image?url=${encodeURIComponent(trimmed)}&w=${width}`;
}

const _preloadedUrls = new Set<string>();

export function preloadCardImages(cards: DiscoverCard[], count = 4, width = 640): void {
  if (typeof Image === 'undefined') return;
  for (const card of cards.slice(0, count)) {
    const src = getOptimizedImageUrl(card.imageUrl, width);
    if (!src || _preloadedUrls.has(src)) continue;
    _preloadedUrls.add(src);
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
}

const UID_STORAGE_KEY = 'resona_uid';
const DECK_STORAGE_KEY = 'resona_renaiss_taste_deck_v2';
const TASTE_STATE_STORAGE_KEY = 'resona_taste_state_v2';

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/health`, { signal });
  if (!res.ok) {
    throw new Error(`API health check failed (${res.status})`);
  }
  return res.json() as Promise<HealthResponse>;
}

export async function fetchDiscover(
  payload: DiscoverRequest,
  signal?: AbortSignal,
): Promise<DiscoverResponse> {
  const res = await fetch(`${API_BASE_URL}/v1/discover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let detail = `Discovery request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { detail?: string };
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(detail);
  }
  return res.json() as Promise<DiscoverResponse>;
}

export async function fetchCollectorProfile(
  profileId: string,
  signal?: AbortSignal,
): Promise<CollectorProfile> {
  const res = await fetch(
    `${API_BASE_URL}/v1/profile/${encodeURIComponent(profileId)}`,
    { signal },
  );
  if (!res.ok) {
    throw new Error(`Profile fetch failed (${res.status})`);
  }
  return res.json() as Promise<CollectorProfile>;
}

export async function postCollectorEvent(
  profileId: string,
  payload: ProfileEventPayload,
): Promise<ProfileEventResponse> {
  const res = await fetch(
    `${API_BASE_URL}/v1/profile/${encodeURIComponent(profileId)}/event`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    throw new Error(`Profile event failed (${res.status})`);
  }
  return res.json() as Promise<ProfileEventResponse>;
}

export async function deleteCollectorProfile(profileId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/v1/profile/${encodeURIComponent(profileId)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) {
    throw new Error(`Profile reset failed (${res.status})`);
  }
}

export function getOrCreateCollectorUid(): string {
  try {
    const existing = window.localStorage.getItem(UID_STORAGE_KEY);
    if (existing && existing.trim().length > 0) return existing.trim();
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `resona_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(UID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `resona_ephemeral_${Date.now()}`;
  }
}

export function loadTasteState(): Partial<PersistedTasteState> {
  try {
    const raw = window.localStorage.getItem(TASTE_STATE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedTasteState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function persistTasteState(state: PersistedTasteState): void {
  try {
    window.localStorage.setItem(TASTE_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearTasteState(): void {
  try {
    window.localStorage.removeItem(TASTE_STATE_STORAGE_KEY);
    window.localStorage.removeItem(DECK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

export function formatShortStatus(status: CardStatus): string {
  if (status === 'LISTED') return 'Buy Now';
  if (status === 'MAKE_OFFER') return 'Make an Offer';
  return 'In Pack';
}

export function formatVisualMatchPct(card: DiscoverCard): number {
  return Math.max(1, Math.min(99, Math.round(card.scoreBreakdown.visualAffinity * 100)));
}

export function formatGradeBadge(card: DiscoverCard): string {
  if (card.grader === 'RAW' || card.gradeNumeric <= 0) return 'RAW';
  return `${card.grader} ${card.gradeNumeric}`;
}

export function formatGameLabel(game: DiscoverCard['game']): string {
  return game === 'one_piece' ? 'One Piece' : 'Pokémon';
}

export function loadSavedDeck(): SavedDeckItem[] {
  try {
    const raw = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedDeckItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedDeck(items: SavedDeckItem[]): void {
  try {
    window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}
