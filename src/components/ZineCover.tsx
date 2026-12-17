import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { BackendStatus } from '../api';
import type { DiscoverCard } from '../types';
import { formatGameLabel, formatGradeBadge, formatUsd, getOptimizedImageUrl } from '../api';

interface ZineCoverProps {
  previewCards: DiscoverCard[];
  isLoadingPreview: boolean;
  backendStatus: BackendStatus;
  onTuneIn: () => void;
}

const FALLBACK_SILHOUETTES = [
  {
    id: 'preview-1',
    title: 'Vaulted Pokémon Slab',
    tag: 'PSA 10 · Artwork Match',
    accent: '#D6A8DE',
  },
  {
    id: 'preview-2',
    title: 'Vaulted One Piece Slab',
    tag: 'BGS 9.5 · Collector Grade',
    accent: '#45C486',
  },
  {
    id: 'preview-3',
    title: 'Vaulted Pokémon Slab',
    tag: 'CGC 10 · Below FMV',
    accent: '#F2B857',
  },
];

export function ZineCover({
  previewCards,
  isLoadingPreview,
  backendStatus,
  onTuneIn,
}: ZineCoverProps) {
  const cards = previewCards.slice(0, 3);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20, transition: { duration: 0.35 } }}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0D0E10] px-5 py-8 sm:px-10 sm:py-10"
    >
      {/* Pastel Lilac & Mint Organic Zine Shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.svg
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          viewBox="0 0 600 600"
          className="absolute -right-28 -top-28 h-[420px] w-[420px] sm:h-[520px] sm:w-[520px]"
          aria-hidden="true"
        >
          <path
            d="M446,96C514,155,546,260,505,349C464,438,350,511,246,506C142,501,48,418,43,316C38,214,122,93,225,57C328,21,378,37,446,96Z"
            fill="#D6A8DE"
            fillOpacity="0.18"
          />
          <path
            d="M430,130C485,180,505,270,468,340C431,410,336,460,252,448C168,436,96,362,96,274C96,186,168,84,255,66C342,48,375,80,430,130Z"
            stroke="#D6A8DE"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            fill="none"
          />
        </motion.svg>

        <motion.svg
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.0, delay: 0.1, ease: 'easeOut' }}
          viewBox="0 0 500 500"
          className="absolute -bottom-32 -left-24 h-[360px] w-[360px] sm:h-[440px] sm:w-[440px]"
          aria-hidden="true"
        >
          <path
            d="M396,120C445,182,452,282,402,356C352,430,245,478,158,444C71,410,4,294,25,198C46,102,155,26,248,32C341,38,347,58,396,120Z"
            fill="#45C486"
            fillOpacity="0.16"
          />
        </motion.svg>
      </div>

      {/* Zine Masthead */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#D6A8DE] font-display text-sm font-bold text-[#0D0E10]">
            R
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-white/70">
            RESŌNA × RENAISS
          </span>
        </div>
        <span className="rounded-full border border-white/10 bg-[#16171B] px-3 py-1 font-mono text-[11px] text-white/60">
          BNB CHAIN · VAULTED SLABS
        </span>
      </header>

      {/* Main Editorial Hero + 3-Card Live Preview */}
      <div className="relative z-10 mx-auto my-10 grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#45C486]/30 bg-[#45C486]/12 px-3.5 py-1.5 text-xs font-medium text-[#86E6B7]"
          >
            <span className="h-2 w-2 rounded-full bg-[#45C486]" />
            Mood-first taste instrument
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06 }}
            className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#F5F4F0] sm:text-6xl lg:text-7xl"
          >
            Collect what
            <span className="block text-[#D6A8DE]">feels like you.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            Real vaulted Pokémon &amp; One Piece cards matched to how you actually feel right now.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={onTuneIn}
              className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#F5F4F0] px-7 py-3.5 font-display text-base font-bold text-[#0D0E10] shadow-[0_12px_36px_rgba(214,168,222,0.22)] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              Tune In
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0D0E10] text-[#F5F4F0] transition-transform group-hover:translate-x-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <span className="font-mono text-xs text-white/45">
              8 human moods · 0ms visual routing
            </span>
          </motion.div>
        </div>

        {/* 3-Card Live Preview Fan */}
        <div className="relative flex flex-col gap-3">
          <div className="flex items-center justify-between px-1 font-mono text-[11px] uppercase tracking-widest text-white/45">
            <span>Live Renaiss Preview</span>
            {backendStatus === 'waking' ? (
              <span className="inline-flex items-center gap-1.5 text-[#D6A8DE]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D6A8DE]" />
                Waking up Resona...
              </span>
            ) : (
              <span>{cards.length > 0 ? `${cards.length} slabs tuned` : 'Ready to tune'}</span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {cards.length > 0
              ? cards.map((card, idx) => (
                  <motion.button
                    key={card.tokenId}
                    type="button"
                    onClick={onTuneIn}
                    initial={{ opacity: 0, y: 20, rotate: idx === 0 ? -2 : idx === 2 ? 2 : 0 }}
                    animate={{ opacity: 1, y: 0, rotate: idx === 0 ? -1.5 : idx === 2 ? 1.5 : 0 }}
                    transition={{ delay: 0.15 + idx * 0.08, type: 'spring', stiffness: 220, damping: 20 }}
                    whileHover={{ y: -6, rotate: 0 }}
                    className="group cursor-pointer overflow-hidden rounded-3xl border border-white/10 bg-[#16171B] p-2.5 text-left transition-colors hover:border-white/25"
                  >
                    <div className="aspect-square w-full overflow-hidden rounded-2xl bg-[#0D0E10]">
                      <img
                        src={getOptimizedImageUrl(card.imageUrl)}
                        alt={card.name}
                        decoding="async"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-2.5 space-y-1 px-1">
                      <div className="flex items-center justify-between font-mono text-[10px] text-white/55">
                        <span>{formatGameLabel(card.game)}</span>
                        <span>{formatGradeBadge(card)}</span>
                      </div>
                      <p className="line-clamp-1 text-xs font-medium text-[#F5F4F0]">
                        {card.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#45C486]">
                        {card.effectivePriceUsd !== null
                          ? formatUsd(card.effectivePriceUsd)
                          : card.actionLabel}
                      </p>
                    </div>
                  </motion.button>
                ))
              : FALLBACK_SILHOUETTES.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + idx * 0.08 }}
                    className="rounded-3xl border border-white/10 bg-[#16171B] p-3"
                  >
                    <div
                      className={`flex aspect-[4/5] w-full flex-col justify-between rounded-2xl border border-white/5 bg-[#0D0E10] p-3 ${
                        isLoadingPreview ? 'animate-pulse' : ''
                      }`}
                    >
                      <span
                        className="h-2.5 w-10 rounded-full"
                        style={{ backgroundColor: item.accent }}
                      />
                      <div className="space-y-1">
                        <p className="font-display text-xs font-semibold text-white/85">
                          {item.title}
                        </p>
                        <p className="font-mono text-[10px] text-white/45">{item.tag}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
          </div>
        </div>
      </div>

      {/* Zine Footer */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-5 font-mono text-[11px] text-white/45">
        <span>ISSUE 02 · CURATED BY CLIP VISUAL RESONANCE</span>
        <span>POKÉMON &amp; ONE PIECE · RENAISS.XYZ</span>
      </footer>
    </motion.section>
  );
}
