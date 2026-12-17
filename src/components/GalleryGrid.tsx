import { AnimatePresence, motion } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import type { DiscoverCard } from '../types';
import { formatGameLabel, formatGradeBadge, formatShortStatus, formatUsd, getOptimizedImageUrl } from '../api';
import { ProofPills } from './ProofPills';

interface GalleryGridProps {
  cards: DiscoverCard[];
  accentColor: string;
  savedIds: Set<string>;
  isLoading: boolean;
  onInspect: (card: DiscoverCard) => void;
  onFeelsLikeMe: (card: DiscoverCard) => void;
  onPass: (card: DiscoverCard) => void;
}

export function GalleryGrid({
  cards,
  accentColor,
  savedIds,
  isLoading,
  onInspect,
  onFeelsLikeMe,
  onPass,
}: GalleryGridProps) {
  if (!isLoading && cards.length === 0) {
    return (
      <div className="rounded-3xl border border-white/[0.08] bg-[#16171B] px-6 py-14 text-center">
        <p className="font-display text-xl font-semibold text-[#F5F4F0]">
          No slabs inside this budget &amp; filter combo.
        </p>
        <p className="mt-2 text-sm text-white/55">
          Slide the hardware budget ruler to a wider ceiling or switch All / Pokémon / One Piece.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      layout
      className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3"
    >
      <AnimatePresence mode="popLayout">
        {cards.map((card) => {
          const isSaved = savedIds.has(card.tokenId);
          return (
            <motion.article
              layout
              key={card.tokenId}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -10 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#16171B] p-3 transition-colors hover:border-white/20 sm:p-4"
            >
              {/* Slab Photography */}
              <button
                type="button"
                onClick={() => onInspect(card)}
                className="relative block w-full cursor-pointer overflow-hidden rounded-2xl bg-[#0D0E10] text-left"
              >
                <div className="aspect-square w-full overflow-hidden">
                  <img
                    src={getOptimizedImageUrl(card.imageUrl)}
                    alt={card.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                {/* Top floating micro tags */}
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 font-mono text-[10px]">
                  <span className="rounded-full bg-[#0D0E10]/85 px-2 py-0.5 text-white/85 backdrop-blur-sm">
                    {formatGameLabel(card.game)}
                  </span>
                </div>
              </button>

              {/* Card Body */}
              <div className="mt-3 flex flex-1 flex-col justify-between space-y-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-white/60">{formatGradeBadge(card)}</span>
                    <span
                      className={
                        card.status === 'LISTED'
                          ? 'text-[#7AE4AE]'
                          : card.status === 'MAKE_OFFER'
                            ? 'text-[#F7CE86]'
                            : 'text-white/50'
                      }
                    >
                      {formatShortStatus(card.status)} ·{' '}
                      {formatUsd(card.effectivePriceUsd)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspect(card)}
                    className="line-clamp-2 cursor-pointer text-left font-display text-sm font-bold leading-snug text-[#F5F4F0] hover:underline sm:text-base"
                  >
                    {card.name}
                  </button>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/70">
                    “{card.quote || card.whyThisCard}”
                  </p>
                </div>

                <div className="space-y-2.5">
                  <ProofPills card={card} accentColor={accentColor} compact />

                  {/* Inline Rocchio Feedback Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onFeelsLikeMe(card)}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        isSaved
                          ? 'border-transparent text-[#0D0E10]'
                          : 'border-white/10 bg-[#1E2026] text-white/85 hover:border-white/25'
                      }`}
                      style={isSaved ? { backgroundColor: accentColor } : undefined}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      <span className="truncate">{isSaved ? 'Saved' : 'Feels Like Me'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onPass(card)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0D0E10] p-2 text-white/55 transition hover:border-white/25 hover:text-white"
                      aria-label={`Pass on ${card.name}`}
                      title="Pass (refines live taste)"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
}
