import { useState, type MouseEvent as ReactMouseEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import { ArrowUp, ExternalLink, Heart, RefreshCw } from 'lucide-react';
import type { DiscoverCard, MoodId } from '../types';
import { MOOD_MAP } from '../moods';
import { formatGameLabel, formatGradeBadge, formatShortStatus, formatUsd, getOptimizedImageUrl } from '../api';
import { ProofPills } from './ProofPills';

interface PullCardStageProps {
  card: DiscoverCard | null;
  activeMood: MoodId;
  isLoading: boolean;
  isSaved: boolean;
  hasPulled: boolean;
  onPullCard: () => void;
  onFeelsLikeMe: (card: DiscoverCard) => void;
  onPullAnother: (card: DiscoverCard) => void;
  onInspect: (card: DiscoverCard) => void;
  onRenaissClick: (card: DiscoverCard) => void;
}

export function PullCardStage({
  card,
  activeMood,
  isLoading,
  isSaved,
  hasPulled,
  onPullCard,
  onFeelsLikeMe,
  onPullAnother,
  onInspect,
  onRenaissClick,
}: PullCardStageProps) {
  const moodSpec = MOOD_MAP[activeMood];
  const [sleeveHintPulled, setSleeveHintPulled] = useState(false);

  // 3D holographic pointer tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-9, 9]), {
    stiffness: 220,
    damping: 22,
  });

  const handlePointerMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handlePullDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.y < -38 || info.velocity.y < -250) {
      setSleeveHintPulled(true);
      onPullCard();
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
      {/* Folder Sleeve + Pulled Slab Stage */}
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#16171B] px-4 pb-7 pt-6 sm:px-8 sm:pt-8">
        {/* Top subtle status row */}
        <div className="mb-5 flex items-center justify-between font-mono text-[11px] text-white/50">
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: moodSpec.accent }}
            />
            FOLDER {moodSpec.folderCode} · {moodSpec.label.toUpperCase()}
          </span>
          <span>{hasPulled && card ? formatGameLabel(card.game) : 'PULL TO REVEAL'}</span>
        </div>

        {/* Interactive Folder Sleeve + Card */}
        <div className="relative flex min-h-[380px] flex-col items-center justify-center sm:min-h-[430px]">
          <AnimatePresence mode="wait">
            {!hasPulled ? (
              <motion.div
                key={`sleeve-${activeMood}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -28, scale: 0.96 }}
                drag="y"
                dragConstraints={{ top: -85, bottom: 0 }}
                dragElastic={0.22}
                onDragEnd={handlePullDragEnd}
                className="relative flex w-full max-w-[300px] cursor-grab flex-col items-center active:cursor-grabbing"
              >
                {/* Peeking slab silhouette inside folder */}
                <motion.div
                  animate={{ y: sleeveHintPulled ? -14 : [-2, -8, -2] }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                  className="mb-[-48px] flex h-44 w-52 flex-col justify-between rounded-t-3xl border border-white/15 bg-[#0D0E10] p-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-white/45">
                    <span>RENAISS VAULT</span>
                    <span>{card ? formatGradeBadge(card) : '512-D'}</span>
                  </div>
                  <div className="flex items-center justify-center">
                    <div
                      className="h-11 w-8 rounded-lg border opacity-45"
                      style={{ borderColor: moodSpec.accent }}
                    />
                  </div>
                </motion.div>

                {/* Pastel Collector Folder Front */}
                <div
                  className="relative z-10 flex h-44 w-full flex-col justify-between rounded-3xl border border-white/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
                  style={{ backgroundColor: moodSpec.accent, color: moodSpec.inkOnAccent }}
                >
                  <div className="flex items-center justify-between font-mono text-xs font-semibold opacity-80">
                    <span>{moodSpec.folderCode} / {moodSpec.label.toUpperCase()}</span>
                    <ArrowUp className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold leading-tight">
                      {moodSpec.subtitle}
                    </p>
                    <p className="mt-1 text-xs font-medium opacity-75">
                      Drag upward or tap Pull a Card
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onPullCard}
                  disabled={isLoading || !card}
                  className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#F5F4F0] px-7 py-3 font-display text-sm font-bold text-[#0D0E10] shadow-lg transition hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowUp className="h-4 w-4" />
                  {isLoading ? 'Tuning Vault…' : 'Pull a Card'}
                </button>
              </motion.div>
            ) : card ? (
              <motion.div
                key={card.tokenId}
                initial={{ opacity: 0, y: 78, scale: 0.92, rotate: -1.5 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, y: -48, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 250, damping: 22 }}
                className="flex w-full flex-col items-center"
              >
                {/* 3D Tilt Slab Container (melts seamlessly into #0D0E10 / #16171B) */}
                <motion.div
                  onMouseMove={handlePointerMove}
                  onMouseLeave={handlePointerLeave}
                  onClick={() => onInspect(card)}
                  style={{
                    rotateX,
                    rotateY,
                    transformPerspective: 950,
                  }}
                  whileTap={{ scale: 0.985 }}
                  className="group relative w-full max-w-[310px] cursor-pointer rounded-3xl bg-[#0D0E10] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/[0.08]"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#0D0E10]">
                    <img
                      src={getOptimizedImageUrl(card.imageUrl)}
                      alt={card.name}
                      decoding="async"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.025]"
                    />
                    {/* Subtle holographic sheen */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      style={{
                        background: `radial-gradient(circle at 30% 20%, ${moodSpec.accent}22, transparent 58%)`,
                      }}
                    />
                  </div>
                </motion.div>

                {/* Pulled Card Details & Quote */}
                <div className="mt-6 w-full space-y-4">
                  {/* Metadata Row: Title + Grader/Availability/Price + 3 Palette Dots */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="rounded-full border border-white/10 bg-[#0D0E10] px-2.5 py-0.5 text-white/85">
                          {formatGradeBadge(card)}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 ${
                            card.status === 'LISTED'
                              ? 'border-[#45C486]/35 bg-[#45C486]/12 text-[#86E6B7]'
                              : card.status === 'MAKE_OFFER'
                                ? 'border-[#F2B857]/35 bg-[#F2B857]/12 text-[#F7CE86]'
                                : 'border-white/10 bg-white/[0.04] text-white/65'
                          }`}
                        >
                          {formatShortStatus(card.status)}
                        </span>
                        {card.palette.length > 0 && (
                          <span className="inline-flex items-center gap-1 pl-1" title="Dominant art palette">
                            {card.palette.slice(0, 3).map((hex) => (
                              <span
                                key={hex}
                                className="h-2.5 w-2.5 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-bold leading-snug text-[#F5F4F0] sm:text-xl">
                        {card.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-white/50">{card.set}</p>
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-lg font-semibold text-[#F5F4F0]">
                        {formatUsd(card.askPriceUsd ?? card.fmvUsd)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-white/45">
                        {card.askPriceUsd !== null ? 'Ask Price' : card.fmvUsd !== null ? 'Est. FMV' : 'Vaulted'}
                      </div>
                    </div>
                  </div>

                  {/* Hero Emotional Quote */}
                  <blockquote
                    className="rounded-2xl border border-white/[0.06] border-l-2 px-4 py-3.5"
                    style={{
                      borderLeftColor: moodSpec.accent,
                      backgroundColor: `${moodSpec.accent}12`,
                    }}
                  >
                    <p className="font-display text-base font-medium leading-relaxed text-[#F5F4F0] sm:text-lg">
                      “{card.quote || card.whyThisCard}”
                    </p>
                  </blockquote>

                  {/* Understated JetBrains Mono Proof Pills */}
                  <ProofPills card={card} accentColor={moodSpec.accent} compact />

                  {/* Three Tactile Actions */}
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => onFeelsLikeMe(card)}
                      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition active:scale-[0.98] ${
                        isSaved
                          ? 'border-transparent text-[#0D0E10]'
                          : 'border-white/12 bg-[#1E2026] text-[#F5F4F0] hover:border-white/25'
                      }`}
                      style={
                        isSaved
                          ? { backgroundColor: moodSpec.accent, color: moodSpec.inkOnAccent }
                          : undefined
                      }
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      {isSaved ? 'Saved to Deck' : 'Feels Like Me'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onPullAnother(card)}
                      disabled={isLoading}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#0D0E10] px-4 py-3 text-sm font-semibold text-white/85 transition hover:border-white/25 hover:text-white active:scale-[0.98] disabled:opacity-50"
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                      Pull Another
                    </button>

                    <a
                      href={card.renaissUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRenaissClick(card)}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F5F4F0] px-4 py-3 text-sm font-semibold text-[#0D0E10] transition hover:bg-white active:scale-[0.98]"
                    >
                      View on Renaiss
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="py-12 text-center">
                <p className="font-display text-lg text-white/75">
                  {isLoading
                    ? 'Tuning live slabs…'
                    : 'No slabs matched this exact filter yet.'}
                </p>
                <p className="mt-1 text-xs text-white/45">
                  Try widening your budget ceiling or toggling Buy Now Only.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
