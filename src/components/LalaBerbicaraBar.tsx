import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import {
  audioManager,
  isSpeechSynthesisSupported,
  type DirectMathSpeechRequest,
  type LalaSpeechPace,
} from '../utils/audioManager';

export type LalaBerbicaraAccent = 'blue' | 'ochre' | 'mint';

interface LalaBerbicaraBarProps {
  /** Unique ID of the active question; changing it triggers auto-read when enabled */
  questionId: string;
  /** Natural child-friendly Indonesian text read by Lala */
  spokenText: string;
  /** Optional direct equation data so static MP3 clips can play at normal pace if installed */
  directMath?: DirectMathSpeechRequest;
  /** Set false while paused, solved, or finished to prevent auto-reading */
  canAutoRead?: boolean;
  /** Matches the host quiz page's color palette across Day/Night and 4 themes */
  accent?: LalaBerbicaraAccent;
  /** Optional extra control placed cleanly alongside Lala Berbicara (e.g., Bantu hitung or Lewati soal) */
  extraControl?: React.ReactNode;
}

const ACCENT_STYLES: Record<
  LalaBerbicaraAccent,
  {
    primaryIdle: string;
    primaryActive: string;
    autoOn: string;
    ring: string;
  }
> = {
  blue: {
    primaryIdle:
      'border-[#3B66F5] bg-[#3B66F5] text-white hover:bg-[#2B54DC] shadow-xs',
    primaryActive:
      'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534] shadow-xs',
    autoOn: 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A]',
    ring: 'focus-visible:ring-[#3B66F5]',
  },
  ochre: {
    primaryIdle:
      'border-[#9A6316] bg-[#9A6316] text-white hover:bg-[#825210] shadow-xs',
    primaryActive:
      'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534] shadow-xs',
    autoOn: 'border-[#EDD8AD] bg-[#FEF6DC] text-[#7A4D0E]',
    ring: 'focus-visible:ring-[#9A6316]',
  },
  mint: {
    primaryIdle:
      'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534] shadow-xs',
    primaryActive:
      'border-[#3B66F5] bg-[#3B66F5] text-white hover:bg-[#2B54DC] shadow-xs',
    autoOn: 'border-[#86EFAC] bg-[#EFFAF3] text-[#14532D]',
    ring: 'focus-visible:ring-[#15803D]',
  },
};

export function LalaBerbicaraBar({
  questionId,
  spokenText,
  directMath,
  canAutoRead = true,
  accent = 'blue',
  extraControl,
}: LalaBerbicaraBarProps) {
  const { activeProfile, updateCompanionSettings } = useProgress();
  const { soundEnabled, autoReadQuestion } = activeProfile.companionSettings;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pace, setPace] = useState<LalaSpeechPace>(() => audioManager.getSpeechPace());
  const [unsupportedNotice, setUnsupportedNotice] = useState(false);

  const autoReadTimerRef = useRef<number | null>(null);
  const lastAutoReadQuestionRef = useRef<string | null>(null);
  const palette = ACCENT_STYLES[accent];

  const clearAutoReadTimer = useCallback(() => {
    if (autoReadTimerRef.current !== null) {
      window.clearTimeout(autoReadTimerRef.current);
      autoReadTimerRef.current = null;
    }
  }, []);

  const speakNow = useCallback(
    async (paceOverride?: LalaSpeechPace) => {
      setUnsupportedNotice(false);
      const effectivePace = paceOverride ?? pace;
      const result = await audioManager.speakLalaQuestion(spokenText, {
        directMath,
        pace: effectivePace,
        callbacks: {
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
        },
      });
      if (!result.started && result.reason === 'unsupported') {
        setIsSpeaking(false);
        setUnsupportedNotice(true);
      }
    },
    [directMath, pace, spokenText]
  );

  // Stop voice and clear timer on unmount
  useEffect(() => {
    return () => {
      clearAutoReadTimer();
      audioManager.stopVoicePlayback();
    };
  }, [clearAutoReadTimer]);

  // Clear speaking badge immediately if user mutes global sound or pauses
  useEffect(() => {
    if (!soundEnabled || !canAutoRead) {
      clearAutoReadTimer();
      if (!soundEnabled) {
        setIsSpeaking(false);
      }
    }
  }, [canAutoRead, clearAutoReadTimer, soundEnabled]);

  // Auto-read every new question when "Baca otomatis" is active
  useEffect(() => {
    clearAutoReadTimer();
    setUnsupportedNotice(false);

    if (!autoReadQuestion || !soundEnabled || !canAutoRead || !questionId) {
      return;
    }
    if (lastAutoReadQuestionRef.current === questionId) {
      return;
    }

    autoReadTimerRef.current = window.setTimeout(() => {
      autoReadTimerRef.current = null;
      lastAutoReadQuestionRef.current = questionId;
      void speakNow();
    }, 240);

    return () => {
      clearAutoReadTimer();
    };
  }, [autoReadQuestion, canAutoRead, clearAutoReadTimer, questionId, soundEnabled, speakNow]);

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      return;
    }

    if (!soundEnabled) {
      audioManager.setEnabled(true);
      updateCompanionSettings({ soundEnabled: true });
    }

    void speakNow();
  };

  const handleToggleAutoRead = () => {
    const nextAuto = !autoReadQuestion;
    if (nextAuto && !soundEnabled) {
      audioManager.setEnabled(true);
      updateCompanionSettings({ soundEnabled: true, autoReadQuestion: true });
    } else {
      updateCompanionSettings({ autoReadQuestion: nextAuto });
    }

    // Immediately speak the current question when turning auto-read ON so the child gets instant confirmation
    if (nextAuto && canAutoRead) {
      lastAutoReadQuestionRef.current = questionId;
      void speakNow();
    }
  };

  const handleCyclePace = () => {
    const nextPace: LalaSpeechPace = pace === 'normal' ? 'slow' : 'normal';
    audioManager.setSpeechPace(nextPace);
    setPace(nextPace);
    if (isSpeaking) {
      void speakNow(nextPace);
    }
  };

  const speechAvailable = isSpeechSynthesisSupported() || audioManager.getAudioPackStatus().hasStaticMp3Pack;

  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      <div
        role="group"
        aria-label="Kontrol suara Lala Berbicara"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {/* Main child-friendly Lala Berbicara button */}
        <button
          type="button"
          onClick={handleToggleSpeak}
          aria-pressed={isSpeaking}
          aria-label={
            isSpeaking
              ? 'Hentikan suara Lala Berbicara'
              : 'Lala Berbicara: bacakan soal matematika ini'
          }
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap sm:text-[13px] ${
            isSpeaking ? palette.primaryActive : palette.primaryIdle
          } ${palette.ring}`}
        >
          {isSpeaking ? (
            <>
              <span
                aria-hidden="true"
                className="inline-flex h-3.5 items-end gap-[2px]"
              >
                <span className="lala-wave-bar h-3.5 w-[3px] rounded-full bg-white" />
                <span className="lala-wave-bar h-3.5 w-[3px] rounded-full bg-white" />
                <span className="lala-wave-bar h-3.5 w-[3px] rounded-full bg-white" />
              </span>
              <span>Lala membacakan...</span>
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Lala Berbicara</span>
            </>
          )}
        </button>

        {/* Instant Auto-Read toggle */}
        <button
          type="button"
          onClick={handleToggleAutoRead}
          aria-pressed={autoReadQuestion}
          title="Aktifkan agar Lala otomatis membacakan setiap soal baru"
          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer whitespace-nowrap ${
            autoReadQuestion
              ? palette.autoOn
              : 'border-[#D7E2F0] bg-white text-[#5B6B84] hover:border-[#93C5FD] hover:text-[#1E2B48]'
          } ${palette.ring}`}
        >
          <span>Baca otomatis: {autoReadQuestion ? 'Aktif' : 'Mati'}</span>
        </button>

        {/* Child-friendly Pace selector (Normal / Pelan) */}
        <button
          type="button"
          onClick={handleCyclePace}
          title="Ubah kecepatan suara Lala antara Normal dan Pelan"
          className={`inline-flex min-h-[42px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-2 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#93C5FD] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 cursor-pointer whitespace-nowrap ${palette.ring}`}
        >
          <span>Suara: {pace === 'slow' ? 'Pelan' : 'Normal'}</span>
        </button>

        {extraControl}
      </div>

      {(unsupportedNotice || !speechAvailable) && (
        <p className="text-[11px] font-semibold text-[#64748B]">
          Sintesis suara belum didukung di browser ini. Yuk baca soalnya pelan-pelan bersama
          pendamping.
        </p>
      )}
    </div>
  );
}
