import { motion } from 'framer-motion';
import { BUDGET_STOPS } from '../moods';
import type { PriorityMode } from '../types';

interface BudgetRulerProps {
  budget: number | null;
  onChangeBudget: (value: number | null) => void;
  priority: PriorityMode;
  onChangePriority: (priority: PriorityMode) => void;
  listedOnly: boolean;
  onToggleListedOnly: () => void;
  accentColor: string;
}

const PRIORITIES: { id: PriorityMode; label: string }[] = [
  { id: 'artwork', label: 'Artwork' },
  { id: 'collectibility', label: 'Collectibility' },
  { id: 'value', label: 'Value' },
];

export function BudgetRuler({
  budget,
  onChangeBudget,
  priority,
  onChangePriority,
  listedOnly,
  onToggleListedOnly,
  accentColor,
}: BudgetRulerProps) {
  const activeIndex = BUDGET_STOPS.findIndex((s) => s.value === budget);
  const currentIdx = activeIndex >= 0 ? activeIndex : BUDGET_STOPS.length - 1;

  return (
    <div className="rounded-3xl border border-white/[0.08] bg-[#16171B] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Priority Pills with Framer Motion layoutId */}
        <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0D0E10] p-1">
          {PRIORITIES.map((item) => {
            const active = priority === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangePriority(item.id)}
                className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? 'text-[#0D0E10]' : 'text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="priority-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Listed Only Hardware Switch */}
        <button
          type="button"
          onClick={onToggleListedOnly}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition ${
            listedOnly
              ? 'border-[#45C486]/40 bg-[#45C486]/14 text-[#86E6B7]'
              : 'border-white/10 bg-[#0D0E10] text-white/60 hover:text-white'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              listedOnly ? 'bg-[#45C486]' : 'bg-white/25'
            }`}
          />
          {listedOnly ? 'Buy Now Only' : 'All Vaulted'}
        </button>
      </div>

      {/* Horizontal Hardware Tick-Mark Budget Ruler */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
          <span className="uppercase tracking-wider text-white/45">
            Budget Ceiling
          </span>
          <span style={{ color: accentColor }} className="font-semibold">
            {budget === null ? 'Any Price' : `Up to $${budget}`}
          </span>
        </div>

        <div className="relative rounded-2xl border border-white/[0.06] bg-[#0D0E10] px-3 py-3">
          {/* Decorative vertical hardware tick ruler */}
          <div className="mb-2 flex items-end justify-between px-2" aria-hidden="true">
            {Array.from({ length: 31 }).map((_, idx) => {
              const isStop = idx % 6 === 0;
              return (
                <span
                  key={idx}
                  className={`w-px rounded-full ${
                    isStop ? 'h-3 bg-white/35' : 'h-1.5 bg-white/15'
                  }`}
                />
              );
            })}
          </div>

          {/* Clickable snap stops */}
          <div className="grid grid-cols-6 gap-1">
            {BUDGET_STOPS.map((stop, idx) => {
              const isSelected = idx === currentIdx;
              return (
                <button
                  key={stop.label}
                  type="button"
                  onClick={() => onChangeBudget(stop.value)}
                  className={`relative cursor-pointer rounded-xl py-1.5 text-center font-mono text-[11px] transition ${
                    isSelected
                      ? 'font-semibold text-[#0D0E10]'
                      : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="budget-stop-thumb"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-xl"
                      style={{ backgroundColor: accentColor }}
                    />
                  )}
                  <span className="relative z-10">{stop.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
