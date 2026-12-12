import React, { useEffect, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { MathOperator } from '../types/app';

interface AnimatedStoryStageProps {
  /** Unique key per question so animation resets automatically */
  questionId: string;
  operator: MathOperator;
  left: number;
  right: number;
  emoji: string;
  itemName: string;
  /** When true, show the revealed final answer count */
  answered?: boolean;
  result?: number;
}

const STEP_DURATION_MS = 1250;

export function AnimatedStoryStage({
  questionId,
  operator,
  left,
  right,
  emoji,
  itemName,
  answered = false,
  result,
}: AnimatedStoryStageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [replaySeed, setReplaySeed] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setStep(3);
      return;
    }

    setStep(1);
    const t1 = window.setTimeout(() => setStep(2), STEP_DURATION_MS);
    const t2 = window.setTimeout(() => setStep(3), STEP_DURATION_MS * 2);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [questionId, replaySeed]);

  const isAdd = operator === '+';
  const remainingCount = Math.max(0, left - right);

  const stepCaption = isAdd
    ? step === 1
      ? `Langkah 1: Mula-mula ada ${left} ${itemName}.`
      : step === 2
        ? `Langkah 2: Datang lagi ${right} ${itemName} baru!`
        : answered && typeof result === 'number'
          ? `Langkah 3: Digabung semua jadi ${result} ${itemName}!`
          : `Langkah 3: Kalau digabung semua, ada berapa ${itemName}?`
    : step === 1
      ? `Langkah 1: Mula-mula ada ${left} ${itemName}.`
      : step === 2
        ? `Langkah 2: Diambil / diberikan ${right} ${itemName}.`
        : answered && typeof result === 'number'
          ? `Langkah 3: Yang masih tersisa ada ${result} ${itemName}!`
          : `Langkah 3: Berapa ${itemName} yang masih tersisa?`;

  return (
    <div className="mt-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-3.5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C9D8F6] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B66F5]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Animasi Cerita
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {([1, 2, 3] as const).map((s) => (
              <span
                key={s}
                className={`h-2 rounded-full transition-all ${
                  step >= s ? 'w-4 bg-[#3B66F5]' : 'w-2 bg-[#C9D8F6]'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReplaySeed((n) => n + 1)}
          className="inline-flex min-h-[30px] items-center gap-1 rounded-xl border border-[#C9D8F6] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:bg-[#EFF6FF] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3 w-3 text-[#3B66F5]" aria-hidden="true" />
          <span>Putar Ulang</span>
        </button>
      </div>

      {/* Stage Canvas */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#DCE6FA] bg-white px-3 py-3.5">
        {isAdd ? (
          <>
            {/* Group 1: Initial items */}
            <div className="flex flex-col items-center rounded-xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-2">
              <div className="flex max-w-[180px] flex-wrap justify-center gap-1 text-xl sm:text-2xl">
                {Array.from({ length: left }).map((_, i) => (
                  <span key={`a-${i}`} className="leading-none">
                    {emoji}
                  </span>
                ))}
              </div>
              <span className="mt-1.5 text-[11px] font-black text-[#2563EB] tabular-nums">
                {left} {itemName}
              </span>
            </div>

            {/* Operator Plus appears on step 2+ */}
            <span
              className={`font-display text-2xl font-black text-[#3B66F5] transition-all duration-300 ${
                step >= 2 ? 'scale-100 opacity-100' : 'scale-75 opacity-25'
              }`}
              aria-hidden="true"
            >
              +
            </span>

            {/* Group 2: Added items animate in on step 2+ */}
            <div
              className={`flex flex-col items-center rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-2 transition-all duration-500 ${
                step >= 2
                  ? 'translate-y-0 scale-100 opacity-100'
                  : 'translate-y-2 scale-90 opacity-20'
              }`}
            >
              <div className="flex max-w-[180px] flex-wrap justify-center gap-1 text-xl sm:text-2xl">
                {Array.from({ length: right }).map((_, i) => (
                  <span key={`b-${i}`} className="leading-none">
                    {emoji}
                  </span>
                ))}
              </div>
              <span className="mt-1.5 text-[11px] font-black text-[#15803D] tabular-nums">
                +{right} lagi
              </span>
            </div>

            {/* Result badge appears on step 3 */}
            <span
              className={`font-display text-2xl font-black text-[#5B6B84] transition-all duration-300 ${
                step >= 3 ? 'scale-100 opacity-100' : 'scale-75 opacity-20'
              }`}
              aria-hidden="true"
            >
              =
            </span>
            <div
              className={`flex min-w-[54px] items-center justify-center rounded-xl border-2 px-3 py-2 font-display text-xl font-black tabular-nums transition-all duration-500 ${
                step >= 3 ? 'scale-100 opacity-100' : 'scale-90 opacity-20'
              } ${
                answered && typeof result === 'number'
                  ? 'border-[#16A34A] bg-[#EFFAF3] text-[#15803D]'
                  : 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]'
              }`}
            >
              {answered && typeof result === 'number' ? result : '?'}
            </div>
          </>
        ) : (
          /* Subtraction Story Stage: show initial left items, then fade/cross out right items */
          <div className="flex flex-col items-center gap-2">
            <div className="flex max-w-[320px] flex-wrap justify-center gap-1.5 text-2xl">
              {Array.from({ length: left }).map((_, i) => {
                const isTaken = i >= remainingCount;
                const showTaken = isTaken && step >= 2;
                return (
                  <span
                    key={`sub-${i}`}
                    className={`relative inline-flex items-center justify-center rounded-lg px-1 py-0.5 leading-none transition-all duration-500 ${
                      showTaken
                        ? 'scale-90 bg-[#FFF3E6] opacity-35'
                        : 'bg-[#EFF6FF] opacity-100'
                    }`}
                  >
                    <span>{emoji}</span>
                    {showTaken && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0.5 top-1/2 h-0.5 -rotate-12 rounded-full bg-[#C2410C]"
                      />
                    )}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-extrabold tabular-nums">
              <span className="rounded-lg border border-[#C9D8F6] bg-[#EFF6FF] px-2 py-0.5 text-[#2563EB]">
                Awal: {left}
              </span>
              <span
                className={`rounded-lg border border-[#FDBA74] bg-[#FFF3E6] px-2 py-0.5 text-[#C2410C] transition-opacity duration-300 ${
                  step >= 2 ? 'opacity-100' : 'opacity-30'
                }`}
              >
                Diambil: {right}
              </span>
              <span
                className={`rounded-lg border px-2 py-0.5 transition-opacity duration-300 ${
                  step >= 3 ? 'opacity-100' : 'opacity-30'
                } ${
                  answered && typeof result === 'number'
                    ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D]'
                    : 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]'
                }`}
              >
                Sisa: {answered && typeof result === 'number' ? result : '?'}
              </span>
            </div>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-center text-xs font-bold text-[#475569]">{stepCaption}</p>
    </div>
  );
}
