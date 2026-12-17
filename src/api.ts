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

const RAW_VITE_API_URL = (import.meta.env.VITE_API_URL || '').trim();
const IS_LOCAL_HOSTNAME =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = (
  RAW_VITE_API_URL || (import.meta.env.DEV ? '' : IS_LOCAL_HOSTNAME ? 'http://localhost:8000' : '')
).replace(/\/+$/, '');

export const IS_API_CONFIGURED = import.meta.env.DEV || Boolean(API_BASE_URL);

export type BackendStatus = 'checking' | 'waking' | 'ready' | 'error';

export class ApiTimeoutError extends Error {
  constructor(message = 'Request timed out while waiting for RESŌNA API.') {
    super(message);
    this.name = 'ApiTimeoutError';
  }
}

export class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

function assertApiConfigured(): void {
  if (!IS_API_CONFIGURED) {
    throw new Error(
      'VITE_API_URL is not configured for this production build. Set VITE_API_URL in Vercel and redeploy.',
    );
  }
}

function isTransientError(err: unknown): boolean {
  if (err instanceof ApiTimeoutError) return true;
  if (err instanceof ApiHttpError) {
    return err.status === 429 || err.status === 502 || err.status === 503 || err.status === 504;
  }
  if (err instanceof TypeError) return true; // Browser fetch network / CORS / connection reset errors
  return false;
}

function sleepWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 20000,
): Promise<Response> {
  const callerSignal = init.signal ?? undefined;
  if (callerSignal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new ApiTimeoutError();
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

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

export async function fetchHealth(
  signal?: AbortSignal,
  timeoutMs = 15000,
): Promise<HealthResponse> {
  assertApiConfigured();
  const res = await fetchWithTimeout(`${API_BASE_URL}/health`, { signal }, timeoutMs);
  if (!res.ok) {
    throw new ApiHttpError(`API health check failed (${res.status})`, res.status);
  }
  return res.json() as Promise<HealthResponse>;
}

const WAKE_BACKOFF_MS = [2000, 3000, 5000, 7000, 10000];
let _inflightWake: Promise<HealthResponse> | null = null;

export async function wakeUpBackend(options: {
  signal?: AbortSignal;
  onWaking?: (attempt: number, maxAttempts: number) => void;
} = {}): Promise<HealthResponse> {
  assertApiConfigured();
  const { signal, onWaking } = options;
  const maxAttempts = WAKE_BACKOFF_MS.length + 1;

  if (!_inflightWake) {
    _inflightWake = (async () => {
      let lastError: unknown;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        if (attempt > 1) {
          onWaking?.(attempt, maxAttempts);
        }
        const slowTimer =
          attempt === 1
            ? window.setTimeout(() => {
                onWaking?.(1, maxAttempts);
              }, 2200)
            : null;
        try {
          return await fetchHealth(signal, 18000);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            throw err;
          }
          lastError = err;
          if (!isTransientError(err) || attempt === maxAttempts) {
            throw err;
          }
          onWaking?.(attempt, maxAttempts);
          await sleepWithSignal(WAKE_BACKOFF_MS[attempt - 1], signal);
        } finally {
          if (slowTimer !== null) window.clearTimeout(slowTimer);
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Unable to wake RESŌNA API.');
    })().finally(() => {
      _inflightWake = null;
    });
  }

  return _inflightWake;
}

export async function fetchDiscover(
  payload: DiscoverRequest,
  signal?: AbortSignal,
): Promise<DiscoverResponse> {
  assertApiConfigured();
  const retryDelays = [1500, 3500];
  const maxAttempts = retryDelays.length + 1;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/v1/discover`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal,
        },
        25000,
      );

      if (!res.ok) {
        let detail = `Discovery request failed (${res.status})`;
        try {
          const errBody = (await res.json()) as { detail?: string };
          if (errBody?.detail) detail = errBody.detail;
        } catch {
          // Ignore JSON parse errors on non-JSON error responses
        }
        throw new ApiHttpError(detail, res.status);
      }
      return (await res.json()) as DiscoverResponse;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err;
      if (!isTransientError(err) || attempt === maxAttempts) {
        throw err;
      }
      await sleepWithSignal(retryDelays[attempt - 1], signal);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Discovery request failed.');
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
