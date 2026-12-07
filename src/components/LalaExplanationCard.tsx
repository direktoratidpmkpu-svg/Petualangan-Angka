import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Square, Volume2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import {
  buildLalaMathExplanation,
  type LalaWrongAnswerContext,
} from '../lib/lalaExplanation';
import { audioManager, isSpeechSynthesisSupported } from '../utils/audioManager';

interface LalaExplanationCardProps {
  /** Unique key per mistake (e.g. `${questionId}-${wrongChoices.length}`) */
  mistakeKey: string;
  /** Question & wrong-answer details used to craft a concept-specific tip */
  context: LalaWrongAnswerContext;
  /** Compact layout for timed/race modes (Duel Lala, Tantangan Waktu, Mode Kilat) */
  compact?: boolean;
  /**
   * When true, automatically narrates Lala's tip via Web Speech if global sound
   * and "Baca otomatis" are enabled (best for calm learning modes).
   */
  autoNarrateWhenAutoRead?: boolean;
}

export function LalaExplanationCard({
  mistakeKey,
  context,
  compact = false,
  autoNarrateWhenAutoRead = false,
}: LalaExplanationCardProps) {
  const { activeProfile, updateCompanionSettings } = useProgress();
  const { soundEnabled, autoReadQuestion } = activeProfile.companionSettings;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const lastAutoSpokenKeyRef = useRef<string | null>(null);

  const explanation = useMemo(
    () => buildLalaMathExplanation(context),
    [
      context.attemptCount,
      context.chosenAnswer,
      context.correctAnswer,
      context.isVisualPictureChoice,
      context.itemEmoji,
      context.itemName,
      context.left,
      context.operation,
      context.result,
      context.revealAnswer,
      context.right,
      context.unknownSlot,
    ]
  );

  const speakTipNow = useCallback(async () => {
    const result = await audioManager.speakLalaQuestion(explanation.spokenNarration, {
      callbacks: {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      },
    });
    if (!result.started) {
      setIsSpeaking(false);
    }
  }, [explanation.spokenNarration]);

  // Stop narration state when mistakeKey changes or unmounts
  useEffect(() => {
    setIsSpeaking(false);
  }, [mistakeKey]);

  // Gently narrate the explanation automatically on calm modes when "Baca otomatis" is ON
  useEffect(() => {
    if (!autoNarrateWhenAutoRead || !autoReadQuestion || !soundEnabled) {
      return;
    }
    if (!isSpeechSynthesisSupported()) {
      return;
    }
    if (lastAutoSpokenKeyRef.current === mistakeKey) {
      return;
    }

    lastAutoSpokenKeyRef.current = mistakeKey;
    const timer = window.setTimeout(() => {
      void speakTipNow();
    }, 340);

    return () => {
      window.clearTimeout(timer);
    };
  }, [autoNarrateWhenAutoRead, autoReadQuestion, mistakeKey, soundEnabled, speakTipNow]);

  const handleToggleNarrate = () => {
    if (isSpeaking) {
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      return;
    }
    if (!soundEnabled) {
      audioManager.setEnabled(true);
      updateCompanionSettings({ soundEnabled: true });
    }
    void speakTipNow();
  };

  const canSpeak = isSpeechSynthesisSupported();

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label={`Penjelasan Lala: ${explanation.conceptLabel}`}
      className={`w-full rounded-2xl border border-[#E6CE82] bg-[#FEFCE8] text-left transition-all ${
        compact ? 'px-3.5 py-3 sm:px-4' : 'px-4 py-4 sm:px-5'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Friendly Lala mini portrait */}
        <div
          className={`shrink-0 overflow-hidden rounded-full border border-[#E6CE82] bg-[#FFFBF2] ${
            compact ? 'h-10 w-10' : 'h-12 w-12'
          }`}
        >
          <img
            src="/images/lala.png?v=2"
            alt="Lala menjelaskan"
            className="h-full w-full object-contain p-0.5"
          />
        </div>

        {/* Pedagogical Tip Body */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#9A6316]">
              <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#B88218]" aria-hidden="true" />
              <span>Tips Lala</span>
              <span aria-hidden="true">·</span>
              <span>{explanation.conceptLabel}</span>
            </div>

            {canSpeak && (
              <button
                type="button"
                onClick={handleToggleNarrate}
                aria-pressed={isSpeaking}
                aria-label={
                  isSpeaking
                    ? 'Hentikan narasi penjelasan Lala'
                    : 'Dengarkan narasi penjelasan Lala'
                }
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap ${
                  isSpeaking
                    ? 'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]'
                    : 'border-[#E6CE82] bg-white text-[#7A4D0E] hover:bg-[#FEF6DC]'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Berhenti</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Dengar Lala</span>
                  </>
                )}
              </button>
            )}
          </div>

          <p
            className={`mt-1.5 font-extrabold leading-snug text-[#1E2B48] ${
              compact ? 'text-xs sm:text-[13px]' : 'text-sm sm:text-[15px]'
            }`}
          >
            {explanation.explanation}
          </p>

          {/* Compact Visual Step Strip */}
          {explanation.visualSteps && explanation.visualSteps.length > 0 && (
            <div
              aria-label="Langkah hitung singkat"
              className="mt-2 flex flex-wrap items-center gap-1.5 font-extrabold text-[#7A4D0E] tabular-nums"
            >
              {explanation.visualSteps.map((step, index) => (
                <span
                  key={`${mistakeKey}-step-${index}`}
                  className={`rounded-lg border border-[#EDD8AD] bg-[#FFFBF2] px-2.5 py-0.5 ${
                    compact ? 'text-xs' : 'text-xs sm:text-sm'
                  }`}
                >
                  {step}
                </span>
              ))}
            </div>
          )}

          {/* Directional Gentle Comparison */}
          <p
            className={`mt-2 font-bold text-[#92400E] ${
              compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-[13px]'
            }`}
          >
            {explanation.quickTip}
          </p>
        </div>
      </div>
    </aside>
  );
}
