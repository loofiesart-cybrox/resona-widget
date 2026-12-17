import { useEffect, useRef, useState } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { Alignment, Fit, Layout, useRive, useStateMachineInput } from '@rive-app/react-webgl2';
import { MOODS, MOOD_MAP } from '../moods';
import type { MoodId } from '../types';

interface MoodFolderDialProps {
  activeMood: MoodId;
  onSelectMood: (mood: MoodId) => void;
  isLoading: boolean;
  pullSignal: number;
  tastePulseSignal: number;
}

interface RiveDialProps extends MoodFolderDialProps {
  src: string;
}

function RiveDialCanvas({
  src,
  activeMood,
  isLoading,
  pullSignal,
  tastePulseSignal,
}: RiveDialProps) {
  const moodIndexValue = MOODS.findIndex((m) => m.id === activeMood);

  const { rive, RiveComponent } = useRive({
    src,
    artboard: 'MoodDial',
    stateMachines: 'MoodDialMachine',
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  const moodIndexInput = useStateMachineInput(rive, 'MoodDialMachine', 'moodIndex', moodIndexValue);
  const pullTriggerInput = useStateMachineInput(rive, 'MoodDialMachine', 'pullTrigger');
  const tastePulseInput = useStateMachineInput(rive, 'MoodDialMachine', 'tastePulse');
  const isLoadingInput = useStateMachineInput(rive, 'MoodDialMachine', 'isLoading', isLoading);

  useEffect(() => {
    if (moodIndexInput && moodIndexValue >= 0) {
      moodIndexInput.value = moodIndexValue;
    }
  }, [moodIndexInput, moodIndexValue]);

  useEffect(() => {
    if (isLoadingInput) {
      isLoadingInput.value = isLoading;
    }
  }, [isLoadingInput, isLoading]);

  useEffect(() => {
    if (pullSignal > 0 && pullTriggerInput) {
      pullTriggerInput.fire();
    }
  }, [pullSignal, pullTriggerInput]);

  useEffect(() => {
    if (tastePulseSignal > 0 && tastePulseInput) {
      tastePulseInput.fire();
    }
  }, [tastePulseSignal, tastePulseInput]);

  return (
    <div className="h-[240px] w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#16171B]">
      <RiveComponent className="h-full w-full" />
    </div>
  );
}

export function MoodFolderDial(props: MoodFolderDialProps) {
  const { activeMood, onSelectMood, isLoading, tastePulseSignal } = props;
  const [riveAvailable, setRiveAvailable] = useState(false);
  const dragAccumRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/rive/resona-dial.riv', { method: 'HEAD' })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!cancelled && res.ok && !contentType.includes('text/html')) {
          setRiveAvailable(true);
        }
      })
      .catch(() => {
        // Fallback SVG dial stays active whenever .riv asset is absent
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeIdx = MOODS.findIndex((m) => m.id === activeMood);
  const activeSpec = MOOD_MAP[activeMood];

  const stepMood = (delta: number) => {
    const nextIdx = (activeIdx + delta + MOODS.length) % MOODS.length;
    onSelectMood(MOODS[nextIdx].id);
  };

  const handlePan = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    dragAccumRef.current += info.delta.x;
    if (dragAccumRef.current > 42) {
      dragAccumRef.current = 0;
      stepMood(-1);
    } else if (dragAccumRef.current < -42) {
      dragAccumRef.current = 0;
      stepMood(1);
    }
  };

  if (riveAvailable) {
    return (
      <div className="space-y-3">
        <RiveDialCanvas {...props} src="/rive/resona-dial.riv" />
        <div className="flex flex-wrap justify-center gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMood(m.id)}
              className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs transition ${
                m.id === activeMood
                  ? 'font-semibold text-[#0D0E10]'
                  : 'border border-white/10 bg-[#16171B] text-white/65 hover:text-white'
              }`}
              style={m.id === activeMood ? { backgroundColor: m.accent } : undefined}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Interactive Framer Motion SVG Curved Mood Folder Dial Fallback
  const totalTicks = 48;

  return (
    <motion.div
      onPan={handlePan}
      onPanEnd={() => {
        dragAccumRef.current = 0;
      }}
      className="relative select-none overflow-hidden rounded-3xl border border-white/[0.08] bg-[#16171B] px-3 pb-4 pt-5 sm:px-6"
      style={{ touchAction: 'pan-y' }}
    >
      {/* Subtle radial glow tinted to the active pastel mood */}
      <motion.div
        key={activeMood}
        initial={{ opacity: 0.25 }}
        animate={{ opacity: 0.6 }}
        transition={{ duration: 0.45 }}
        className="pointer-events-none absolute left-1/2 top-4 h-44 w-72 -translate-x-1/2 rounded-full blur-3xl"
        style={{ backgroundColor: `${activeSpec.accent}22` }}
      />

      {/* Precision Semicircular Tick-Mark SVG Arc */}
      <div className="relative mx-auto h-[175px] w-full max-w-[560px] sm:h-[195px]">
        <svg
          viewBox="0 0 560 210"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Outer hairline arc */}
          <path
            d="M 46 196 A 234 234 0 0 1 514 196"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.25"
          />

          {/* 48 Hardware Tick Marks */}
          {Array.from({ length: totalTicks + 1 }).map((_, idx) => {
            const t = idx / totalTicks;
            const angle = Math.PI + t * Math.PI; // 180deg -> 360deg
            const rOuter = 234;
            const isMajor = idx % 6 === 0;
            const rInner = isMajor ? 220 : 226;
            const cx = 280;
            const cy = 196;
            const x1 = cx + Math.cos(angle) * rInner;
            const y1 = cy + Math.sin(angle) * rInner;
            const x2 = cx + Math.cos(angle) * rOuter;
            const y2 = cy + Math.sin(angle) * rOuter;

            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.12)'}
                strokeWidth={isMajor ? 1.5 : 1}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* 8 Pastel-Pop Collector Folders arranged on the curved arc */}
        <div className="pointer-events-none absolute inset-0">
          {MOODS.map((mood, idx) => {
            // Circular offset in [-3, +4] so active mood always sits centered at the apex
            let offset = idx - activeIdx;
            if (offset > MOODS.length / 2) offset -= MOODS.length;
            if (offset < -MOODS.length / 2) offset += MOODS.length;

            const isActive = offset === 0;
            const clampedOffset = Math.max(-3.5, Math.min(3.5, offset));
            const angleDeg = clampedOffset * 22; // -77deg to +77deg from top center
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            const radiusX = 205;
            const radiusY = 128;
            const xPct = 50 + (Math.cos(rad) * radiusX) / 5.6;
            const yPct = 92 + (Math.sin(rad) * radiusY) / 2.0;

            return (
              <motion.button
                key={mood.id}
                type="button"
                onClick={() => onSelectMood(mood.id)}
                animate={{
                  left: `${xPct}%`,
                  top: `${yPct}%`,
                  rotate: angleDeg * 0.48,
                  scale: isActive ? 1.14 : Math.max(0.76, 1 - Math.abs(offset) * 0.08),
                  opacity: Math.abs(offset) > 3 ? 0.35 : isActive ? 1 : 0.78,
                  zIndex: isActive ? 30 : 20 - Math.abs(offset),
                }}
                whileHover={{ scale: isActive ? 1.18 : 0.96, y: -4 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                aria-label={`Select ${mood.label} mood`}
              >
                <div className="relative">
                  {/* Mystery card silhouettes peeking out of the active folder */}
                  {isActive && (
                    <>
                      <motion.div
                        initial={{ y: 8, opacity: 0, rotate: -7 }}
                        animate={{ y: -9, opacity: 1, rotate: -7 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                        className="absolute -top-2 left-1.5 h-8 w-6 rounded-md border border-white/25 bg-[#0D0E10] shadow-md"
                      />
                      <motion.div
                        initial={{ y: 8, opacity: 0, rotate: 6 }}
                        animate={{ y: -11, opacity: 1, rotate: 6 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.04 }}
                        className="absolute -top-2.5 right-1.5 h-8 w-6 rounded-md border border-white/25 bg-[#1E2026] shadow-md"
                      />
                    </>
                  )}

                  {/* Folder Tab + Body */}
                  <div
                    className="relative flex h-12 w-16 flex-col justify-between rounded-2xl border p-1.5 shadow-lg sm:h-14 sm:w-[74px]"
                    style={{
                      backgroundColor: mood.accent,
                      color: mood.inkOnAccent,
                      borderColor: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
                      boxShadow: isActive
                        ? `0 12px 28px ${mood.accent}44`
                        : '0 6px 14px rgba(0,0,0,0.45)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] font-semibold opacity-75">
                        {mood.folderCode}
                      </span>
                      {isActive && (
                        <motion.span
                          key={tastePulseSignal}
                          initial={{ scale: 1.8, opacity: 1 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="h-1.5 w-1.5 rounded-full bg-current"
                        />
                      )}
                    </div>
                    <span className="truncate font-display text-xs font-bold leading-none">
                      {mood.label}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Center Active Mood Readout inside Arc */}
        <div className="pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeSpec.accent }}
            />
            <span className="font-display text-2xl font-bold tracking-tight text-[#F5F4F0] sm:text-3xl">
              {activeSpec.label}
            </span>
          </div>
          <p className="mt-0.5 font-sans text-xs text-white/60">
            {isLoading ? 'Tuning cards to this feeling…' : activeSpec.subtitle}
          </p>
        </div>
      </div>

      {/* Quick tactile drag hint */}
      <div className="mt-1 flex items-center justify-between px-2 font-mono text-[10px] text-white/35">
        <button
          type="button"
          onClick={() => stepMood(-1)}
          className="cursor-pointer hover:text-white/75"
        >
          ← PREV
        </button>
        <span>DRAG OR TAP ANY FOLDER</span>
        <button
          type="button"
          onClick={() => stepMood(1)}
          className="cursor-pointer hover:text-white/75"
        >
          NEXT →
        </button>
      </div>
    </motion.div>
  );
}
