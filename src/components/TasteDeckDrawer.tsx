import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, RotateCcw, Trash2, X } from 'lucide-react';
import { MOOD_MAP } from '../moods';
import type { DiscoverCard, MoodId, SavedDeckItem } from '../types';
import { formatGameLabel, formatGradeBadge, formatUsd, getOptimizedImageUrl } from '../api';

interface TasteDeckDrawerProps {
  isOpen: boolean;
  items: SavedDeckItem[];
  onClose: () => void;
  onRemoveItem: (tokenId: string) => void;
  onResetTaste: () => void;
  onRenaissClick: (card: DiscoverCard) => void;
}

export function TasteDeckDrawer({
  isOpen,
  items,
  onClose,
  onRemoveItem,
  onResetTaste,
  onRenaissClick,
}: TasteDeckDrawerProps) {
  const pokemonCount = items.filter((i) => i.card.game === 'pokemon').length;
  const onePieceCount = items.filter((i) => i.card.game === 'one_piece').length;
  const totalCount = items.length;
  const pokemonPct = totalCount > 0 ? Math.round((pokemonCount / totalCount) * 100) : 50;

  // Compute dominant moods ranked by saves
  const moodCounts = items.reduce<Partial<Record<MoodId, number>>>((acc, item) => {
    acc[item.savedMood] = (acc[item.savedMood] ?? 0) + 1;
    return acc;
  }, {});
  const rankedMoods = (Object.entries(moodCounts) as [MoodId, number][]).sort(
    (a, b) => b[1] - a[1],
  );

  // Collected hex palette bar
  const paletteSwatches = Array.from(
    new Set(items.flatMap((i) => i.card.palette)),
  ).slice(0, 12);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32 }}
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#1E2026] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
                  Mood Summary
                </span>
                <h2 className="font-display text-xl font-bold text-[#F5F4F0]">
                  Your Taste Deck ({totalCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#16171B] text-white/70 hover:text-white"
                aria-label="Close Taste Deck"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Live Taste DNA Card */}
              <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#16171B] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-white/50">
                    Live Taste DNA
                  </span>
                  <button
                    type="button"
                    onClick={onResetTaste}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-[#0D0E10] px-2.5 py-1 font-mono text-[10px] text-white/65 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Taste
                  </button>
                </div>

                {/* Dominant Everyday Moods */}
                {rankedMoods.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {rankedMoods.map(([moodId, count]) => {
                      const spec = MOOD_MAP[moodId];
                      return (
                        <span
                          key={moodId}
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
                          style={{ backgroundColor: spec.accent, color: spec.inkOnAccent }}
                        >
                          {spec.label}
                          <span className="opacity-70">×{count}</span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-white/50">
                    Tap <strong className="text-white/80">Feels Like Me</strong> on any card to sculpt your mood &amp; palette DNA.
                  </p>
                )}

                {/* Collected Hex Palette Bar */}
                {paletteSwatches.length > 0 && (
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] text-white/45">
                      COLLECTED PALETTE
                    </div>
                    <div className="flex h-3 overflow-hidden rounded-full border border-white/10">
                      {paletteSwatches.map((hex) => (
                        <div
                          key={hex}
                          className="h-full flex-1"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Pokémon vs One Piece Balance */}
                <div>
                  <div className="mb-1.5 flex justify-between font-mono text-[10px] text-white/55">
                    <span>Pokémon ({pokemonCount})</span>
                    <span>One Piece ({onePieceCount})</span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-[#0D0E10]">
                    <div
                      className="h-full bg-[#D6A8DE] transition-all duration-300"
                      style={{ width: `${pokemonPct}%` }}
                    />
                    <div
                      className="h-full bg-[#45C486] transition-all duration-300"
                      style={{ width: `${100 - pokemonPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Saved Slabs List */}
              {items.length > 0 && (
                <div className="space-y-3">
                  {items.map(({ card, savedMood }) => {
                    const spec = MOOD_MAP[savedMood];
                    return (
                      <div
                        key={card.tokenId}
                        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#16171B] p-2.5"
                      >
                        <img
                          src={getOptimizedImageUrl(card.imageUrl)}
                          alt={card.name}
                          decoding="async"
                          className="h-16 w-16 shrink-0 rounded-xl bg-[#0D0E10] object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: spec.accent }}
                            />
                            <span className="text-white/60">
                              {spec.label} · {formatGameLabel(card.game)} · {formatGradeBadge(card)}
                            </span>
                          </div>
                          <p className="truncate font-display text-sm font-semibold text-[#F5F4F0]">
                            {card.name}
                          </p>
                          <p className="font-mono text-xs text-[#45C486]">
                            {formatUsd(card.effectivePriceUsd)} · {card.actionLabel}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1">
                          <a
                            href={card.renaissUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onRenaissClick(card)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F5F4F0] text-[#0D0E10] hover:bg-white"
                            aria-label={`Open ${card.name} on Renaiss`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(card.tokenId)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#0D0E10] text-white/55 hover:text-white"
                            aria-label={`Remove ${card.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
