import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Layers, LayoutGrid, RectangleVertical } from 'lucide-react';
import {
  clearTasteState,
  deleteCollectorProfile,
  fetchCollectorProfile,
  fetchDiscover,
  getOrCreateCollectorUid,
  loadSavedDeck,
  loadTasteState,
  persistSavedDeck,
  persistTasteState,
  postCollectorEvent,
  preloadCardImages,
  wakeUpBackend,
  type BackendStatus,
} from './api';
import { MOOD_MAP } from './moods';
import type {
  CollectorRead,
  DiscoverCard,
  GameFilter,
  MoodId,
  PriorityMode,
  ProfileEventPayload,
  SavedDeckItem,
  ViewMode,
} from './types';
import { ZineCover } from './components/ZineCover';
import { MoodFolderDial } from './components/MoodFolderDial';
import { PullCardStage } from './components/PullCardStage';
import { BudgetRuler } from './components/BudgetRuler';
import { GalleryGrid } from './components/GalleryGrid';
import { InspectionModal } from './components/InspectionModal';
import { TasteDeckDrawer } from './components/TasteDeckDrawer';
import { ArchetypeWhisper } from './components/ArchetypeWhisper';

const GAME_TABS: { id: GameFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pokemon', label: 'Pokémon' },
  { id: 'one_piece', label: 'One Piece' },
];

export function App() {
  const initialTasteRef = useRef(loadTasteState());
  const collectorUidRef = useRef(getOrCreateCollectorUid());

  const [showCover, setShowCover] = useState(true);
  const [activeMood, setActiveMood] = useState<MoodId>(
    initialTasteRef.current.activeMood ?? 'chill',
  );
  const [game, setGame] = useState<GameFilter>(
    initialTasteRef.current.game ?? 'all',
  );
  const [priority, setPriority] = useState<PriorityMode>(
    initialTasteRef.current.priority ?? 'artwork',
  );
  const [budget, setBudget] = useState<number | null>(
    initialTasteRef.current.budget !== undefined ? initialTasteRef.current.budget : null,
  );
  const [listedOnly, setListedOnly] = useState<boolean>(
    initialTasteRef.current.listedOnly ?? false,
  );
  const [viewMode, setViewMode] = useState<ViewMode>('pull');

  const [likedIds, setLikedIds] = useState<string[]>(
    initialTasteRef.current.likedIds ?? [],
  );
  const [rejectedIds, setRejectedIds] = useState<string[]>(
    initialTasteRef.current.rejectedIds ?? [],
  );
  const [excludeIds, setExcludeIds] = useState<string[]>(
    initialTasteRef.current.excludeIds ?? [],
  );
  const [usedQuotes, setUsedQuotes] = useState<string[]>([]);

  const [savedDeck, setSavedDeck] = useState<SavedDeckItem[]>(() => loadSavedDeck());
  const [deckOpen, setDeckOpen] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<DiscoverCard | null>(null);

  const [collectorRead, setCollectorRead] = useState<CollectorRead | null>(null);
  const [whisperDismissed, setWhisperDismissed] = useState(false);

  const [cards, setCards] = useState<DiscoverCard[]>([]);
  const [coverPreviewCards, setCoverPreviewCards] = useState<DiscoverCard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCover, setIsLoadingCover] = useState(true);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');
  const [apiError, setApiError] = useState<string | null>(null);

  const [hasPulled, setHasPulled] = useState(false);
  const [pullSignal, setPullSignal] = useState(0);
  const [tastePulseSignal, setTastePulseSignal] = useState(0);

  const activeSpec = MOOD_MAP[activeMood];

  const savedIdSet = useMemo(
    () => new Set(savedDeck.map((item) => item.card.tokenId)),
    [savedDeck],
  );

  // Persist Taste Deck & full taste state locally
  useEffect(() => {
    persistSavedDeck(savedDeck);
  }, [savedDeck]);

  useEffect(() => {
    persistTasteState({
      likedIds,
      rejectedIds,
      excludeIds,
      activeMood,
      game,
      priority,
      budget,
      listedOnly,
    });
  }, [likedIds, rejectedIds, excludeIds, activeMood, game, priority, budget, listedOnly]);

  // Coordinate backend wake-up on startup (handles Render cold starts without request storms)
  const ensureBackendReady = useCallback((signal?: AbortSignal) => {
    setBackendStatus('checking');
    setApiError(null);
    return wakeUpBackend({
      signal,
      onWaking: () => {
        setBackendStatus('waking');
      },
    })
      .then(() => {
        setBackendStatus('ready');
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setBackendStatus('error');
        setIsLoadingCover(false);
        setApiError(
          err instanceof Error ? err.message : 'Unable to reach RESŌNA API.',
        );
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void ensureBackendReady(controller.signal);
    return () => controller.abort();
  }, [ensureBackendReady]);

  // Silently hydrate collector profile from backend SQLite once backend is awake
  useEffect(() => {
    if (backendStatus !== 'ready') return;
    const controller = new AbortController();
    fetchCollectorProfile(collectorUidRef.current, controller.signal)
      .then((profile) => {
        if (profile.likedIds.length > 0) {
          setLikedIds((prev) => Array.from(new Set([...prev, ...profile.likedIds])));
        }
        if (profile.rejectedIds.length > 0) {
          setRejectedIds((prev) => Array.from(new Set([...prev, ...profile.rejectedIds])));
          setExcludeIds((prev) => Array.from(new Set([...prev, ...profile.rejectedIds])));
        }
        if (initialTasteRef.current.game === undefined && profile.gamePref) {
          setGame(profile.gamePref);
        }
        if (initialTasteRef.current.priority === undefined && profile.priorityPref) {
          setPriority(profile.priorityPref);
        }
        if (initialTasteRef.current.budget === undefined && profile.budgetPref !== undefined) {
          setBudget(profile.budgetPref);
        }
        if (profile.collectorRead) {
          setCollectorRead(profile.collectorRead);
        }
      })
      .catch(() => {
        // Local storage remains authoritative if API is temporarily offline
      });
    return () => controller.abort();
  }, [backendStatus]);

  const syncEvent = useCallback(
    (payload: ProfileEventPayload) => {
      postCollectorEvent(collectorUidRef.current, {
        ...payload,
        gamePref: payload.gamePref ?? game,
        priorityPref: payload.priorityPref ?? priority,
        budgetPref: 'budgetPref' in payload ? payload.budgetPref : budget,
      })
        .then((res) => {
          if (res.collectorRead) {
            setCollectorRead(res.collectorRead);
          }
        })
        .catch(() => {
          // Non-blocking telemetry/profile sync
        });
    },
    [game, priority, budget],
  );

  // Fetch initial 3-card preview for Opening Zine Cover once backend is awake
  useEffect(() => {
    if (backendStatus !== 'ready') return;
    const controller = new AbortController();
    setIsLoadingCover(true);
    fetchDiscover(
      { mood: 'loved', game: 'all', priority: 'artwork', budget: null, limit: 3 },
      controller.signal,
    )
      .then((res) => {
        setCoverPreviewCards(res.recommendations);
        preloadCardImages(res.recommendations, 3);
      })
      .catch(() => {
        // Cover renders editorial silhouettes gracefully if backend isn't ready
      })
      .finally(() => {
        setIsLoadingCover(false);
      });
    return () => controller.abort();
  }, [backendStatus]);

  // Fetch live discoveries whenever mood/game/priority/budget/feedback changes
  const runDiscover = useCallback(
    async (signal?: AbortSignal) => {
      if (backendStatus !== 'ready') return;
      setIsLoading(true);
      setApiError(null);
      try {
        const res = await fetchDiscover(
          {
            mood: activeMood,
            game,
            priority,
            budget,
            listedOnly,
            likedIds: likedIds.length > 0 ? likedIds : undefined,
            rejectedIds: rejectedIds.length > 0 ? rejectedIds : undefined,
            excludeIds: excludeIds.length > 0 ? excludeIds : undefined,
            usedQuotes: usedQuotes.length > 0 ? usedQuotes : undefined,
            limit: 12,
          },
          signal,
        );
        setCards(res.recommendations);
        preloadCardImages(res.recommendations, 6);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setApiError(
          err instanceof Error ? err.message : 'Unable to reach RESŌNA API.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [backendStatus, activeMood, game, priority, budget, listedOnly, likedIds, rejectedIds, excludeIds, usedQuotes],
  );

  useEffect(() => {
    const controller = new AbortController();
    void runDiscover(controller.signal);
    return () => controller.abort();
  }, [runDiscover]);

  const leadPulledCard = cards[0] ?? null;

  const handleSelectMood = (mood: MoodId) => {
    setActiveMood(mood);
    setHasPulled(false);
    syncEvent({ eventType: 'mood_switch', mood });
  };

  const handlePullCard = () => {
    setHasPulled(true);
    setPullSignal((n) => n + 1);
    if (leadPulledCard) {
      syncEvent({
        eventType: 'pull',
        mood: activeMood,
        tokenId: leadPulledCard.tokenId,
        game: leadPulledCard.game,
        priceUsd: leadPulledCard.effectivePriceUsd,
      });
    }
  };

  const handleFeelsLikeMe = (card: DiscoverCard) => {
    setTastePulseSignal((n) => n + 1);
    setLikedIds((prev) =>
      prev.includes(card.tokenId) ? prev : [...prev, card.tokenId],
    );
    setSavedDeck((prev) => {
      if (prev.some((item) => item.card.tokenId === card.tokenId)) return prev;
      return [
        { card, savedMood: activeMood, savedAt: new Date().toISOString() },
        ...prev,
      ];
    });
    syncEvent({
      eventType: 'like',
      mood: activeMood,
      tokenId: card.tokenId,
      game: card.game,
      priceUsd: card.effectivePriceUsd,
    });
  };

  const handlePullAnother = (card: DiscoverCard) => {
    setPullSignal((n) => n + 1);
    setHasPulled(true);
    setRejectedIds((prev) =>
      prev.includes(card.tokenId) ? prev : [...prev, card.tokenId],
    );
    setExcludeIds((prev) =>
      prev.includes(card.tokenId) ? prev : [...prev, card.tokenId],
    );
    if (card.quote) {
      setUsedQuotes((prev) =>
        prev.includes(card.quote) ? prev : [...prev, card.quote],
      );
    }
    syncEvent({
      eventType: 'pass',
      mood: activeMood,
      tokenId: card.tokenId,
      game: card.game,
      priceUsd: card.effectivePriceUsd,
    });
  };

  const handlePass = (card: DiscoverCard) => {
    setRejectedIds((prev) =>
      prev.includes(card.tokenId) ? prev : [...prev, card.tokenId],
    );
    setExcludeIds((prev) =>
      prev.includes(card.tokenId) ? prev : [...prev, card.tokenId],
    );
    if (card.quote) {
      setUsedQuotes((prev) =>
        prev.includes(card.quote) ? prev : [...prev, card.quote],
      );
    }
    syncEvent({
      eventType: 'pass',
      mood: activeMood,
      tokenId: card.tokenId,
      game: card.game,
      priceUsd: card.effectivePriceUsd,
    });
  };

  const handleRenaissClick = (card: DiscoverCard) => {
    syncEvent({
      eventType: 'renaiss_click',
      mood: activeMood,
      tokenId: card.tokenId,
      game: card.game,
      priceUsd: card.effectivePriceUsd,
    });
  };

  const handleResetTaste = () => {
    clearTasteState();
    setLikedIds([]);
    setRejectedIds([]);
    setExcludeIds([]);
    setUsedQuotes([]);
    setSavedDeck([]);
    setCollectorRead(null);
    setWhisperDismissed(false);
    void deleteCollectorProfile(collectorUidRef.current).catch(() => {});
  };

  const handleRemoveSavedItem = (tokenId: string) => {
    setSavedDeck((prev) => prev.filter((item) => item.card.tokenId !== tokenId));
    setLikedIds((prev) => prev.filter((id) => id !== tokenId));
  };

  return (
    <div className="min-h-screen bg-[#0D0E10] text-[#F5F4F0]">
      <AnimatePresence mode="wait">
        {showCover ? (
          <ZineCover
            key="zine-cover"
            previewCards={coverPreviewCards}
            isLoadingPreview={isLoadingCover}
            backendStatus={backendStatus}
            onTuneIn={() => setShowCover(false)}
          />
        ) : (
          <motion.main
            key="main-instrument"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-5 sm:px-8 sm:pt-7"
          >
            {/* Top Hardware Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowCover(true)}
                className="inline-flex cursor-pointer items-center gap-2.5 text-left"
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl font-display text-sm font-bold text-[#0D0E10]"
                  style={{ backgroundColor: activeSpec.accent }}
                >
                  R
                </span>
                <div>
                  <span className="block font-display text-sm font-bold leading-none text-[#F5F4F0]">
                    RESŌNA × Renaiss
                  </span>
                  <span className="font-mono text-[10px] text-white/45">
                    8-MOOD TASTE ENGINE
                  </span>
                </div>
              </button>

              {/* Floating Top Game Pill Tabs: All · Pokémon · One Piece */}
              <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#16171B] p-1">
                {GAME_TABS.map((tab) => {
                  const active = game === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGame(tab.id)}
                      className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:px-4 ${
                        active ? 'text-[#0D0E10]' : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="game-tab-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#F5F4F0]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* View Mode Switch + Taste Deck Drawer Trigger */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#16171B] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('pull')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      viewMode === 'pull'
                        ? 'bg-[#1E2026] text-white'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    <RectangleVertical className="h-3.5 w-3.5" />
                    Pull
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      viewMode === 'gallery'
                        ? 'bg-[#1E2026] text-white'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Gallery
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDeckOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/12 bg-[#16171B] px-3.5 py-2 font-mono text-xs font-medium text-[#F5F4F0] transition hover:border-white/25"
                >
                  <Layers className="h-3.5 w-3.5" style={{ color: activeSpec.accent }} />
                  <span>Deck</span>
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
                    style={{ backgroundColor: activeSpec.accent, color: activeSpec.inkOnAccent }}
                  >
                    {savedDeck.length}
                  </span>
                </button>
              </div>
            </header>

            {/* Curved 8-Mood Collector Folder Dial */}
            <MoodFolderDial
              activeMood={activeMood}
              onSelectMood={handleSelectMood}
              isLoading={isLoading}
              pullSignal={pullSignal}
              tastePulseSignal={tastePulseSignal}
            />

            {/* Cold-Start Waking Banner */}
            {backendStatus === 'waking' && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#D6A8DE]/30 bg-[#D6A8DE]/10 px-4 py-3 text-xs text-[#EBD2F0]">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#D6A8DE]" />
                  <span>
                    <strong className="font-semibold">Waking up Resona...</strong>{' '}
                    Connecting to the taste engine. Cards will appear automatically in a moment.
                  </span>
                </div>
              </div>
            )}

            {/* API Status Banner (only shown if API unavailable / unconfigured) */}
            {apiError && backendStatus !== 'waking' && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-3 text-xs text-[#FFB39F]">
                <div>
                  <strong className="font-semibold">API Notice:</strong> {apiError}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (backendStatus === 'error') {
                      void ensureBackendReady();
                    } else {
                      void runDiscover();
                    }
                  }}
                  className="shrink-0 cursor-pointer rounded-full border border-[#FF6B4A]/40 bg-[#FF6B4A]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#FFD0C4] transition hover:bg-[#FF6B4A]/25"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Hardware Budget & Priority Controls */}
            <BudgetRuler
              budget={budget}
              onChangeBudget={setBudget}
              priority={priority}
              onChangePriority={setPriority}
              listedOnly={listedOnly}
              onToggleListedOnly={() => setListedOnly((v) => !v)}
              accentColor={activeSpec.accent}
            />

            {/* Main Discovery Stage: Pull Focus Mode vs Living Gallery Grid */}
            {viewMode === 'pull' ? (
              <PullCardStage
                card={leadPulledCard}
                activeMood={activeMood}
                isLoading={isLoading}
                isSaved={leadPulledCard ? savedIdSet.has(leadPulledCard.tokenId) : false}
                hasPulled={hasPulled}
                onPullCard={handlePullCard}
                onFeelsLikeMe={handleFeelsLikeMe}
                onPullAnother={handlePullAnother}
                onInspect={setInspectedCard}
                onRenaissClick={handleRenaissClick}
              />
            ) : (
              <GalleryGrid
                cards={cards}
                accentColor={activeSpec.accent}
                savedIds={savedIdSet}
                isLoading={isLoading}
                onInspect={setInspectedCard}
                onFeelsLikeMe={handleFeelsLikeMe}
                onPass={handlePass}
              />
            )}
          </motion.main>
        )}
      </AnimatePresence>

      {/* Lulu v0 Minimal Collector Archetype Side Whisper */}
      {!showCover && (
        <ArchetypeWhisper
          collectorRead={collectorRead}
          dismissed={whisperDismissed}
          onDismiss={() => setWhisperDismissed(true)}
        />
      )}

      {/* Inspection Modal */}
      <InspectionModal
        card={inspectedCard}
        accentColor={activeSpec.accent}
        isSaved={inspectedCard ? savedIdSet.has(inspectedCard.tokenId) : false}
        onClose={() => setInspectedCard(null)}
        onFeelsLikeMe={handleFeelsLikeMe}
        onRenaissClick={handleRenaissClick}
      />

      {/* Mood Summary / Taste Deck Drawer */}
      <TasteDeckDrawer
        isOpen={deckOpen}
        items={savedDeck}
        onClose={() => setDeckOpen(false)}
        onRemoveItem={handleRemoveSavedItem}
        onResetTaste={handleResetTaste}
        onRenaissClick={handleRenaissClick}
      />
    </div>
  );
}

export default App;
