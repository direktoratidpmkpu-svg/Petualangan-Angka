import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildLalaGuideSteps,
  type LalaGuideProblem,
  type LalaGuideVisual,
} from '../lib/lalaStepGuide';
import { audioManager } from '../utils/audioManager';
import { LalaMiniBadgeSvg } from './LalaMascot';

interface LalaCornerGuideProps {
  /** Unique question ID — resets guide state whenever the question changes */
  questionId: string;
  /** Structured math problem used to generate operation-specific visual steps */
  problem: LalaGuideProblem;
  /** Number of wrong attempts on the current question; >= 1 auto-opens the guide */
  wrongCount: number;
  /** Hides the guide cleanly once the question is solved or session finishes */
  answered: boolean;
  /** Seconds of inactivity before gently offering the corner guide (default: 12s) */
  idleDelaySeconds?: number;
}

function StepVisualDiagram({ visual }: { visual: LalaGuideVisual }) {
  if (visual.type === 'number-hops') {
    const isUp = visual.direction === 'up';
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {visual.stones.map((stone, idx) => {
            const isStart = idx === 0;
            const isUnknown = stone === '?';
            return (
              <React.Fragment key={`${stone}-${idx}`}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className={`text-xs font-black ${isUp ? 'text-[#3B66F5]' : 'text-[#C2410C]'}`}
                  >
                    {isUp ? '+1→' : '−1→'}
                  </span>
                )}
                <span
                  className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-xl border-2 px-2 font-display text-sm font-black tabular-nums ${
                    isUnknown
                      ? 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]'
                      : isStart
                        ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                        : 'border-[#C9D8F6] bg-white text-[#1E2B48]'
                  }`}
                >
                  {stone}
                </span>
              </React.Fragment>
            );
          })}
        </div>
        {visual.hopsCount > 0 && (
          <p className="text-[11px] font-extrabold text-[#5B6B84] tabular-nums">
            {isUp
              ? `Lompat maju ${visual.hopsCount} langkah`
              : `Lompat mundur ${visual.hopsCount} langkah`}
          </p>
        )}
      </div>
    );
  }

  if (visual.type === 'object-groups') {
    if (visual.mode === 'combine') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
          <div className="flex flex-col items-center rounded-xl border border-[#C9D8F6] bg-[#EFF6FF] px-2.5 py-2">
            <div className="flex max-w-[116px] flex-wrap justify-center gap-1 text-base">
              {Array.from({ length: visual.leftCount }).map((_, i) => (
                <span key={`l-${i}`} className="leading-none">
                  {visual.emoji}
                </span>
              ))}
            </div>
            <span className="mt-1 text-[10px] font-black text-[#2563EB] tabular-nums">
              {visual.leftCount}
            </span>
          </div>

          <span className="font-display text-lg font-black text-[#3B66F5]" aria-hidden="true">
            +
          </span>

          <div
            className={`flex flex-col items-center rounded-xl border px-2.5 py-2 transition-opacity ${
              visual.highlightRight
                ? 'border-[#BBE7CE] bg-[#EFFAF3] opacity-100'
                : 'border-[#DCE6FA] bg-white opacity-70'
            }`}
          >
            <div className="flex max-w-[116px] flex-wrap justify-center gap-1 text-base">
              {Array.from({ length: visual.rightCount }).map((_, i) => (
                <span key={`r-${i}`} className="leading-none">
                  {visual.emoji}
                </span>
              ))}
            </div>
            <span className="mt-1 text-[10px] font-black text-[#15803D] tabular-nums">
              +{visual.rightCount}
            </span>
          </div>
        </div>
      );
    }

    // Take-away subtraction visual
    const keepCount = Math.max(0, visual.leftCount - visual.rightCount);
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
        <div className="flex max-w-[260px] flex-wrap justify-center gap-1 text-lg">
          {Array.from({ length: visual.leftCount }).map((_, i) => {
            const isCrossed = visual.highlightRight && i >= keepCount;
            return (
              <span
                key={`t-${i}`}
                className={`relative inline-flex items-center justify-center rounded-md px-0.5 leading-none ${
                  isCrossed ? 'bg-[#FFF3E6] opacity-35' : 'bg-[#EFF6FF] opacity-100'
                }`}
              >
                <span>{visual.emoji}</span>
                {isCrossed && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -rotate-12 bg-[#C2410C]"
                  />
                )}
              </span>
            );
          })}
        </div>
        <p className="text-[11px] font-extrabold text-[#5B6B84] tabular-nums">
          {visual.highlightRight
            ? `Awal ${visual.leftCount} · Dicoret ${visual.rightCount} · Hitung yang terang!`
            : `Total mula-mula: ${visual.leftCount}`}
        </p>
      </div>
    );
  }

  if (visual.type === 'equal-groups') {
    const drawDots = visual.perGroup <= 6;
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
        {Array.from({ length: visual.groups }).map((_, gIdx) => (
          <div
            key={`grp-${gIdx}`}
            className="flex flex-col items-center rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-2 py-1.5"
          >
            {drawDots ? (
              <div className="flex max-w-[54px] flex-wrap justify-center gap-0.5 text-sm">
                {Array.from({ length: visual.perGroup }).map((__, i) => (
                  <span key={i} className="leading-none">
                    {visual.emoji}
                  </span>
                ))}
              </div>
            ) : (
              <span className="font-display text-sm font-black text-[#8A5E14] tabular-nums">
                {visual.perGroup} {visual.emoji}
              </span>
            )}

            {visual.showRunningTotals && (
              <span className="mt-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-black text-[#1E2B48] tabular-nums">
                {visual.runningTotals[gIdx]}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (visual.type === 'fair-share') {
    if (visual.stage === 'all') {
      const displayCount = Math.min(18, visual.total);
      return (
        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
          <div className="flex max-w-[240px] flex-wrap justify-center gap-1 text-base">
            {Array.from({ length: displayCount }).map((_, i) => (
              <span key={i} className="leading-none">
                {visual.emoji}
              </span>
            ))}
            {visual.total > displayCount && (
              <span className="text-xs font-black text-[#5B6B84]">
                +{visual.total - displayCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-extrabold text-[#5B6B84] tabular-nums">
            {visual.total} benda → dibagi ke {visual.baskets} wadah
          </span>
        </div>
      );
    }

    const drawDots = visual.perBasket <= 8;
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
        {Array.from({ length: visual.baskets }).map((_, bIdx) => {
          const isFocused = visual.stage === 'focus-one' && bIdx === 0;
          return (
            <div
              key={`b-${bIdx}`}
              className={`flex flex-col items-center rounded-xl border-2 px-2 py-1.5 transition-all ${
                isFocused
                  ? 'scale-105 border-[#16A34A] bg-[#EFFAF3]'
                  : 'border-[#DCE6FA] bg-white opacity-75'
              }`}
            >
              {drawDots ? (
                <div className="flex max-w-[60px] flex-wrap justify-center gap-0.5 text-sm">
                  {Array.from({ length: visual.perBasket }).map((__, i) => (
                    <span key={i} className="leading-none">
                      {visual.emoji}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs font-black text-[#1E2B48]">Isi sama</span>
              )}
              <span className="mt-1 text-[10px] font-extrabold text-[#5B6B84]">
                Wadah {bIdx + 1}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // Place value diagram
  return (
    <div className="flex flex-wrap items-end justify-center gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-3">
      {visual.hundreds > 0 && (
        <div
          className={`flex flex-col items-center rounded-xl border-2 px-2 py-1.5 ${
            visual.highlight === 'hundreds' || visual.highlight === 'all'
              ? 'border-[#C4B5FD] bg-[#F5F3FF]'
              : 'border-[#DCE6FA] bg-white opacity-55'
          }`}
        >
          <span className="font-display text-sm font-black text-[#6D28D9] tabular-nums">
            {visual.hundreds} × 100
          </span>
          <span className="text-[10px] font-extrabold text-[#6D28D9]">Ratusan</span>
        </div>
      )}

      {visual.tens > 0 && (
        <div
          className={`flex flex-col items-center rounded-xl border-2 px-2 py-1.5 ${
            visual.highlight === 'tens' || visual.highlight === 'all'
              ? 'border-[#93C5FD] bg-[#EFF6FF]'
              : 'border-[#DCE6FA] bg-white opacity-55'
          }`}
        >
          <div className="flex gap-1">
            {Array.from({ length: Math.min(5, visual.tens) }).map((_, i) => (
              <span
                key={i}
                className="flex h-6 w-5 items-center justify-center rounded-md bg-[#3B66F5] text-[10px] font-black text-white"
              >
                10
              </span>
            ))}
            {visual.tens > 5 && (
              <span className="text-xs font-black text-[#2563EB]">+{visual.tens - 5}</span>
            )}
          </div>
          <span className="mt-1 text-[10px] font-extrabold text-[#2563EB] tabular-nums">
            {visual.tens} Puluhan
          </span>
        </div>
      )}

      <div
        className={`flex flex-col items-center rounded-xl border-2 px-2 py-1.5 ${
          visual.highlight === 'ones' || visual.highlight === 'all'
            ? 'border-[#FDBA74] bg-[#FFF3E6]'
            : 'border-[#DCE6FA] bg-white opacity-55'
        }`}
      >
        <div className="flex max-w-[90px] flex-wrap justify-center gap-1">
          {visual.ones > 0 ? (
            Array.from({ length: visual.ones }).map((_, i) => (
              <span
                key={i}
                className="flex h-4 w-4 items-center justify-center rounded bg-[#F97316] text-[9px] font-black text-white"
              >
                1
              </span>
            ))
          ) : (
            <span className="text-xs font-black text-[#C2410C]">0</span>
          )}
        </div>
        <span className="mt-1 text-[10px] font-extrabold text-[#C2410C] tabular-nums">
          {visual.ones} Satuan
        </span>
      </div>
    </div>
  );
}

export function LalaCornerGuide({
  questionId,
  problem,
  wrongCount,
  answered,
  idleDelaySeconds = 12,
}: LalaCornerGuideProps) {
  const steps = useMemo(() => buildLalaGuideSteps(problem), [problem]);

  const [isOpen, setIsOpen] = useState(false);
  const [dismissedForQuestion, setDismissedForQuestion] = useState(false);
  const [idleTriggered, setIdleTriggered] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  // Reset completely on each new question
  useEffect(() => {
    setIsOpen(false);
    setDismissedForQuestion(false);
    setIdleTriggered(false);
    setStepIndex(0);
  }, [questionId]);

  // Auto-open gently when child gets a wrong answer (unless they explicitly minimized it)
  useEffect(() => {
    if (answered) {
      setIsOpen(false);
      return;
    }
    if (wrongCount >= 1 && !dismissedForQuestion) {
      setIsOpen(true);
    }
  }, [wrongCount, answered, dismissedForQuestion]);

  // Gentle inactivity timer: if child pauses for idleDelaySeconds on a question, offer Panduan Lala
  useEffect(() => {
    if (answered || isOpen || dismissedForQuestion) return;
    const timer = window.setTimeout(() => {
      setIdleTriggered(true);
      setIsOpen(true);
    }, idleDelaySeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [questionId, answered, isOpen, dismissedForQuestion, idleDelaySeconds]);

  if (answered || steps.length === 0) return null;

  const hasStruggleSignal = wrongCount >= 1 || idleTriggered;

  // When not open: show a compact corner trigger pill once struggle signal occurs (or minimized)
  if (!isOpen) {
    if (!hasStruggleSignal) return null;
    return (
      <div className="fixed right-4 bottom-4 z-40">
        <button
          type="button"
          onClick={() => {
            audioManager.playItemClick(1);
            setIsOpen(true);
            setDismissedForQuestion(false);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#E6CE82] bg-[#FEF6DC] px-4 py-2 text-xs font-black text-[#8A5E14] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
        >
          <Lightbulb className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          <span>Buka Panduan Lala</span>
        </button>
      </div>
    );
  }

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= steps.length - 1;

  const handleClose = () => {
    audioManager.stopVoicePlayback();
    setIsOpen(false);
    setDismissedForQuestion(true);
  };

  const handleReadStep = () => {
    void audioManager.speakLalaQuestion(currentStep.spokenText);
  };

  return (
    <aside
      role="region"
      aria-label="Panduan Lala langkah demi langkah"
      className="fixed right-3 bottom-3 z-40 w-[min(350px,calc(100vw-1.5rem))] rounded-3xl border-2 border-[#93C5FD] bg-white p-4 shadow-[0_14px_36px_-10px_rgba(30,43,72,0.32)] sm:right-5 sm:bottom-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF]">
            <LalaMiniBadgeSvg size={32} ariaLabel="Panduan Lala" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-sm font-black text-[#1E2B48]">Panduan Lala</h2>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-2 py-0.5 text-[10px] font-extrabold text-[#8A5E14]">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                {wrongCount >= 1 ? 'Yuk cek pelan' : 'Butuh bantuan?'}
              </span>
            </div>
            <p className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
              Langkah {stepIndex + 1} dari {steps.length}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup Panduan Lala"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] text-[#5B6B84] transition-colors hover:border-[#93C5FD] hover:text-[#1E2B48] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step Progress Bar */}
      <div className="mt-2.5 flex items-center gap-1.5" aria-hidden="true">
        {steps.map((_, idx) => (
          <button
            key={idx}
            type="button"
            tabIndex={-1}
            onClick={() => setStepIndex(idx)}
            className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
              idx <= stepIndex ? 'bg-[#3B66F5]' : 'bg-[#DCE6FA]'
            }`}
          />
        ))}
      </div>

      {/* Current Step Title & Visual Diagram */}
      <div className="mt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-black text-[#2563EB]">{currentStep.title}</p>
          <button
            type="button"
            onClick={handleReadStep}
            aria-label="Bacakan panduan langkah ini"
            className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[#C9D8F6] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-extrabold text-[#2563EB] transition-colors hover:bg-[#DBEAFE] cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="h-3 w-3" aria-hidden="true" />
            <span>Bacakan</span>
          </button>
        </div>

        <div className="mt-2">
          <StepVisualDiagram visual={currentStep.visual} />
        </div>

        <p className="mt-2.5 text-xs font-bold leading-relaxed text-[#475569]">
          {currentStep.instruction}
        </p>
      </div>

      {/* Step Controls */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#DCE6FA] pt-2.5">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => {
            audioManager.playItemClick(0);
            setStepIndex((i) => Math.max(0, i - 1));
          }}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] px-3 py-1.5 text-xs font-extrabold text-[#475569] transition-colors hover:border-[#93C5FD] hover:text-[#1E2B48] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#15803D] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#166534] cursor-pointer"
          >
            <span>Oke, Aku Coba!</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              audioManager.playItemClick(2);
              setStepIndex((i) => Math.min(steps.length - 1, i + 1));
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#3B66F5] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] cursor-pointer"
          >
            <span>Langkah Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}
