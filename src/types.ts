export type MoodId =
  | 'hyped'
  | 'happy'
  | 'chill'
  | 'loved'
  | 'sad'
  | 'lonely'
  | 'angry'
  | 'stressed';

export type GameFilter = 'all' | 'pokemon' | 'one_piece';

export type PriorityMode = 'artwork' | 'collectibility' | 'value';

export type CardStatus = 'LISTED' | 'MAKE_OFFER' | 'POOL';

export type ViewMode = 'pull' | 'gallery';

export type TasteEventType =
  | 'pull'
  | 'like'
  | 'pass'
  | 'mood_switch'
  | 'renaiss_click';

export interface ScoreBreakdown {
  visualAffinity: number;
  rawClipSimilarity: number;
  collectibility: number;
  value: number;
  listedBoost?: number;
  discountPct: number | null;
  weights: Record<string, number>;
}

export interface DiscoverCard {
  tokenId: string; // Strictly string (256-bit uint)
  name: string;
  game: 'pokemon' | 'one_piece';
  set: string;
  grader: string;
  grade: string;
  gradeNumeric: number;
  askPriceUsd: number | null;
  fmvUsd: number | null;
  effectivePriceUsd: number | null;
  status: CardStatus;
  actionLabel: string;
  imageUrl: string;
  renaissUrl: string;
  palette: string[];
  colorTags: string[];
  score: number;
  scoreBreakdown: ScoreBreakdown;
  quote: string;
  whyThisCard: string;
}

export interface DiscoverRequest {
  mood: MoodId;
  game: GameFilter;
  priority: PriorityMode;
  budget: number | null;
  listedOnly?: boolean;
  likedIds?: string[];
  rejectedIds?: string[];
  excludeIds?: string[];
  usedQuotes?: string[];
  limit?: number;
}

export interface DiscoverResponse {
  mood: MoodId;
  resolvedMood: MoodId;
  game: GameFilter;
  priority: PriorityMode;
  budget: number | null;
  listedOnly: boolean;
  rocchioApplied: boolean;
  crossIpBalanced: boolean;
  crossIpFallbackQueried: boolean;
  candidateCount: number;
  recommendations: DiscoverCard[];
}

export interface HealthResponse {
  status: string;
  service: string;
  pineconeConfigured: boolean;
  index: string;
  namespace: string;
  moodsLoaded: string[];
}

export interface CollectorRead {
  archetype: string;
  grade: string;
  dominantMood: MoodId;
  oneLiner: string;
}

export interface CollectorProfile {
  profileId: string;
  likedIds: string[];
  rejectedIds: string[];
  moodCounts: Record<string, number>;
  gamePref: GameFilter;
  priorityPref: PriorityMode;
  budgetPref: number | null;
  totalActions: number;
  collectorRead: CollectorRead | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileEventPayload {
  eventType: TasteEventType;
  mood?: MoodId;
  tokenId?: string;
  game?: GameFilter;
  priceUsd?: number | null;
  gamePref?: GameFilter;
  priorityPref?: PriorityMode;
  budgetPref?: number | null;
}

export interface ProfileEventResponse {
  ok: boolean;
  profileId: string;
  totalActions: number;
  collectorRead: CollectorRead | null;
  profile: CollectorProfile;
}

export interface PersistedTasteState {
  likedIds: string[];
  rejectedIds: string[];
  excludeIds: string[];
  activeMood: MoodId;
  game: GameFilter;
  priority: PriorityMode;
  budget: number | null;
  listedOnly: boolean;
}

export interface SavedDeckItem {
  card: DiscoverCard;
  savedMood: MoodId;
  savedAt: string;
}
