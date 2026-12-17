import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Heart, X } from 'lucide-react';
import type { DiscoverCard } from '../types';
import { formatGameLabel, formatUsd, getOptimizedImageUrl } from '../api';
import { ProofPills } from './ProofPills';

interface InspectionModalProps {
  card: DiscoverCard | null;
  accentColor: string;
  isSaved: boolean;
  onClose: () => void;
  onFeelsLikeMe: (card: DiscoverCard) => void;
  onRenaissClick: (card: DiscoverCard) => void;
}

export function InspectionModal({
  card,
  accentColor,
  isSaved,
  onClose,
  onFeelsLikeMe,
  onRenaissClick,
}: InspectionModalProps) {
  return (
    <AnimatePresence>
      {card && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/12 bg-[#16171B] p-5 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#0D0E10] text-white/70 hover:text-white"
              aria-label="Close inspection modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid gap-6 md:grid-cols-[0.95fr_1.05fr]">
              {/* Full Slab Render */}
              <div className="flex items-center justify-center rounded-2xl bg-[#0D0E10] p-3">
                <img
                  src={getOptimizedImageUrl(card.imageUrl)}
                  alt={card.name}
                  decoding="async"
                  className="max-h-[420px] w-full rounded-xl object-contain"
                />
              </div>

              {/* Details & Signals */}
              <div className="flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/60">
                    <span>{formatGameLabel(card.game)}</span>
                    <span>·</span>
                    <span>{card.grader} {card.grade}</span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold leading-snug text-[#F5F4F0] sm:text-2xl">
                      {card.name}
                    </h2>
                    <p className="mt-1 text-xs text-white/50">{card.set}</p>
                  </div>

                  {/* Hero Quote */}
                  <blockquote
                    className="rounded-2xl border border-white/[0.06] border-l-2 px-4 py-3.5"
                    style={{
                      borderLeftColor: accentColor,
                      backgroundColor: `${accentColor}14`,
                    }}
                  >
                    <p className="font-display text-base font-medium leading-relaxed text-[#F5F4F0]">
                      “{card.quote || card.whyThisCard}”
                    </p>
                  </blockquote>

                  {/* Proof Pills */}
                  <ProofPills card={card} accentColor={accentColor} />

                  {/* Pricing Readout */}
                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/[0.08] bg-[#0D0E10] p-3.5 font-mono">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-white/45">
                        {card.askPriceUsd !== null ? 'Ask Price' : 'Status'}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-[#F5F4F0]">
                        {card.askPriceUsd !== null ? formatUsd(card.askPriceUsd) : card.actionLabel}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-white/45">
                        RIX FMV
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-white/85">
                        {formatUsd(card.fmvUsd)}
                      </p>
                    </div>
                  </div>

                  {/* Score Breakdown Bars */}
                  <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#0D0E10] p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-white/45">
                      Signal Breakdown
                    </div>
                    {[
                      { label: 'Visual Match', val: card.scoreBreakdown.visualAffinity },
                      { label: 'Collectibility', val: card.scoreBreakdown.collectibility },
                      { label: 'Value', val: card.scoreBreakdown.value },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between font-mono text-[11px] text-white/70">
                          <span>{row.label}</span>
                          <span>{Math.round(row.val * 100)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round(row.val * 100)}%`,
                              backgroundColor: accentColor,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Palette Hex Chips */}
                  {card.palette.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {card.palette.map((hex) => (
                        <span
                          key={hex}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D0E10] px-2.5 py-1 font-mono text-[11px] text-white/75"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: hex }}
                          />
                          {hex}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal Actions */}
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onFeelsLikeMe(card)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      isSaved
                        ? 'border-transparent text-[#0D0E10]'
                        : 'border-white/12 bg-[#1E2026] text-[#F5F4F0] hover:border-white/25'
                    }`}
                    style={isSaved ? { backgroundColor: accentColor } : undefined}
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'Saved' : 'Feels Like Me'}
                  </button>

                  <a
                    href={card.renaissUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onRenaissClick(card)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#F5F4F0] px-5 py-3 text-sm font-bold text-[#0D0E10] transition hover:bg-white"
                  >
                    {card.actionLabel}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
