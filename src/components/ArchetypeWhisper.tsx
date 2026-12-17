import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { MOOD_MAP } from '../moods';
import type { CollectorRead } from '../types';

interface ArchetypeWhisperProps {
  collectorRead: CollectorRead | null;
  dismissed: boolean;
  onDismiss: () => void;
}

export function ArchetypeWhisper({
  collectorRead,
  dismissed,
  onDismiss,
}: ArchetypeWhisperProps) {
  const visible = Boolean(collectorRead) && !dismissed;
  const accent =
    collectorRead && MOOD_MAP[collectorRead.dominantMood]
      ? MOOD_MAP[collectorRead.dominantMood].accent
      : '#D6A8DE';

  return (
    <AnimatePresence>
      {visible && collectorRead && (
        <motion.aside
          key={`${collectorRead.archetype}-${collectorRead.grade}`}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24 }}
          aria-live="polite"
          className="fixed bottom-4 right-4 z-30 w-[calc(100vw-2rem)] max-w-xs rounded-2xl border border-white/10 bg-[#1E2026]/95 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.6)] backdrop-blur-md sm:bottom-6 sm:right-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span className="font-mono text-[11px] font-semibold tracking-tight text-[#F5F4F0]">
                {collectorRead.archetype} · Grade {collectorRead.grade}
              </span>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/45 transition hover:bg-white/[0.06] hover:text-white"
              aria-label="Dismiss collector read"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-white/75">
            {collectorRead.oneLiner}
          </p>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
