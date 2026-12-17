import type { DiscoverCard } from '../types';
import {
  formatGradeBadge,
  formatShortStatus,
  formatUsd,
  formatVisualMatchPct,
} from '../api';

interface ProofPillsProps {
  card: DiscoverCard;
  accentColor: string;
  compact?: boolean;
}

export function ProofPills({ card, accentColor, compact = false }: ProofPillsProps) {
  const matchPct = formatVisualMatchPct(card);
  const gradeLabel = formatGradeBadge(card);
  const discountPct = card.scoreBreakdown.discountPct;
  const showUnderFmv =
    card.status === 'LISTED' && discountPct !== null && discountPct >= 1;

  return (
    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tracking-tight">
      <span
        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[#F5F4F0]"
        style={{
          borderColor: `${accentColor}45`,
          backgroundColor: `${accentColor}16`,
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
        {matchPct}% visual match
      </span>

      <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-white/80">
        {gradeLabel}
      </span>

      {showUnderFmv && (
        <span className="inline-flex items-center rounded-full border border-[#45C486]/30 bg-[#45C486]/12 px-2.5 py-0.5 text-[#7AE4AE]">
          {Math.round(discountPct)}% under FMV
        </span>
      )}

      {!compact && (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 ${
            card.status === 'LISTED'
              ? 'border-[#45C486]/25 bg-[#45C486]/10 text-[#86E6B7]'
              : card.status === 'MAKE_OFFER'
                ? 'border-[#F2B857]/25 bg-[#F2B857]/10 text-[#F7CE86]'
                : 'border-white/10 bg-white/[0.04] text-white/65'
          }`}
        >
          {formatShortStatus(card.status)}
          {card.effectivePriceUsd !== null
            ? ` · ${formatUsd(card.effectivePriceUsd)}`
            : ''}
        </span>
      )}
    </div>
  );
}
