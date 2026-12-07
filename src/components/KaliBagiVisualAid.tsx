import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  audioManager,
  COMPANION_READ_NOTE,
} from '../utils/audioManager';
import type { KaliBagiQuestion } from '../types/app';

interface KaliBagiVisualAidProps {
  question: KaliBagiQuestion;
  soundEnabled: boolean;
  autoReadQuestion?: boolean;
  encourageAid?: boolean;
}

function buildSpokenText(question: KaliBagiQuestion): string {
  return question.storyText;
}

export function KaliBagiVisualAid({
  question,
  soundEnabled,
  autoReadQuestion = false,
  encourageAid = false,
}: KaliBagiVisualAidProps) {
  const isMultiply = question.operator === '×';

  // For × (Kali): number of groups highlighted/counted so far (0..question.groups)
  const [countedGroups, setCountedGroups] = useState(0);
  // For ÷ (Bagi): number of fair-sharing rounds completed so far (0..question.perGroup)
  const [sharedRounds, setSharedRounds] = useState(0);

  const [isAutoCounting, setIsAutoCounting] = useState(false);
  const [autoHint, setAutoHint] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [dismissedEncouragePrompt, setDismissedEncouragePrompt] = useState(false);

  const autoTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const speechNoticeTimerRef = useRef<number | null>(null);
  const autoReadTimerRef = useRef<number | null>(null);
  const ownsSpeechRef = useRef(false);
  const speechAttemptIdRef = useRef(0);
  const prevQuestionIdRef = useRef(question.id);

  const clearAutoReadTimer = useCallback(() => {
    if (autoReadTimerRef.current !== null) {
      window.clearTimeout(autoReadTimerRef.current);
      autoReadTimerRef.current = null;
    }
  }, []);

  const stopAutoCount = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    setIsAutoCounting(false);
    setAutoHint(null);
  }, []);

  // Automatically reset visual aid cleanly on each new question
  useEffect(() => {
    stopAutoCount();
    clearAutoReadTimer();
    speechAttemptIdRef.current += 1;
    if (prevQuestionIdRef.current !== question.id) {
      prevQuestionIdRef.current = question.id;
      audioManager.stopAll();
    }
    ownsSpeechRef.current = false;
    setIsSpeaking(false);
    setSpeechNotice(null);
    setCountedGroups(0);
    setSharedRounds(0);
    setDismissedEncouragePrompt(false);
  }, [question.id, stopAutoCount, clearAutoReadTimer]);

  // Reset dismissed flag whenever encourageAid turns off
  useEffect(() => {
    if (!encourageAid) {
      setDismissedEncouragePrompt(false);
    }
  }, [encourageAid]);

  // Clear speaking badge immediately if user mutes sound
  useEffect(() => {
    if (!soundEnabled) {
      clearAutoReadTimer();
      speechAttemptIdRef.current += 1;
      ownsSpeechRef.current = false;
      setIsSpeaking(false);
      setSpeechNotice(null);
    }
  }, [soundEnabled, clearAutoReadTimer]);

  // Cleanup on unmount without interrupting session celebration fanfare
  useEffect(() => {
    return () => {
      if (autoTimerRef.current !== null) {
        window.clearInterval(autoTimerRef.current);
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
      if (speechNoticeTimerRef.current !== null) {
        window.clearTimeout(speechNoticeTimerRef.current);
      }
      if (autoReadTimerRef.current !== null) {
        window.clearTimeout(autoReadTimerRef.current);
      }
      if (ownsSpeechRef.current) {
        ownsSpeechRef.current = false;
        audioManager.stopVoicePlayback();
      }
    };
  }, []);

  // --- KALI (×) HANDLERS ---
  const handleCountNextGroup = () => {
    stopAutoCount();
    if (countedGroups >= question.groups) return;
    const next = countedGroups + 1;
    setCountedGroups(next);
    audioManager.playItemClick(next);
  };

  const resetKali = () => {
    stopAutoCount();
    setCountedGroups(0);
  };

  // --- BAGI (÷) HANDLERS ---
  const remainingUnshared = Math.max(0, question.total - sharedRounds * question.groups);

  const handleShareOneRound = () => {
    stopAutoCount();
    if (sharedRounds >= question.perGroup) return;
    const next = sharedRounds + 1;
    setSharedRounds(next);
    audioManager.playItemClick(next);
  };

  const resetBagi = () => {
    stopAutoCount();
    setSharedRounds(0);
  };

  // --- HITUNG BERSAMA (AUTO STEP-BY-STEP) ---
  const handleHitungBersama = () => {
    setDismissedEncouragePrompt(true);
    if (isAutoCounting) {
      stopAutoCount();
      return;
    }

    setIsAutoCounting(true);

    if (isMultiply) {
      setCountedGroups(0);
      let step = 0;
      setAutoHint(`Yuk, hitung ${question.groups} kelompok bersama Lala...`);

      autoTimerRef.current = window.setInterval(() => {
        step += 1;
        setCountedGroups(step);
        audioManager.playItemClick(step);
        const subtotal = step * question.perGroup;
        setAutoHint(
          `Kelompok ${step} dihitung → jumlah sementara ${subtotal} ${question.itemName}!`
        );

        if (step >= question.groups) {
          if (autoTimerRef.current !== null) {
            window.clearInterval(autoTimerRef.current);
            autoTimerRef.current = null;
          }
          finishTimerRef.current = window.setTimeout(() => {
            finishTimerRef.current = null;
            setIsAutoCounting(false);
            void audioManager.playPhraseClipIfAvailable('berapa-semuanya');
          }, 620);
        }
      }, 760);
      return;
    }

    // Bagi (÷) automatic fair sharing round-by-round
    setSharedRounds(0);
    let round = 0;
    setAutoHint(`Yuk, bagikan ${question.total} ${question.itemName} sama rata...`);

    autoTimerRef.current = window.setInterval(() => {
      round += 1;
      setSharedRounds(round);
      audioManager.playItemClick(round);
      const left = Math.max(0, question.total - round * question.groups);
      setAutoHint(
        left === 0
          ? `Semua terbagi rata! Tiap kelompok mendapat ${round} ${question.itemName}.`
          : `Putaran ${round}: tiap kelompok dapat ${round} ${question.itemName} (sisa ${left}).`
      );

      if (round >= question.perGroup) {
        if (autoTimerRef.current !== null) {
          window.clearInterval(autoTimerRef.current);
          autoTimerRef.current = null;
        }
        finishTimerRef.current = window.setTimeout(() => {
          finishTimerRef.current = null;
          setIsAutoCounting(false);
        }, 950);
      }
    }, 780);
  };

  const isStoryQuestion = question.style === 'cerita';

  const startSpeakingQuestion = useCallback(
    async (silentErrors = false) => {
      clearAutoReadTimer();
      if (speechNoticeTimerRef.current !== null) {
        window.clearTimeout(speechNoticeTimerRef.current);
        speechNoticeTimerRef.current = null;
      }

      if (!soundEnabled) {
        if (!silentErrors) {
          setSpeechNotice('Bunyi sedang mati. Aktifkan "🎵 Bunyi aktif" di atas ya.');
          speechNoticeTimerRef.current = window.setTimeout(() => setSpeechNotice(null), 2800);
        }
        return;
      }

      // Synchronously cancel any prior audio queue (MP3 or Web Speech API) so rapid taps never overlap
      audioManager.stopVoicePlayback();
      const attemptId = ++speechAttemptIdRef.current;
      ownsSpeechRef.current = true;

      const callbacks = {
        onStart: () => {
          if (attemptId !== speechAttemptIdRef.current) return;
          setIsSpeaking(true);
          setSpeechNotice('Membacakan soal...');
        },
        onEnd: () => {
          if (attemptId !== speechAttemptIdRef.current) return;
          ownsSpeechRef.current = false;
          setIsSpeaking(false);
          setSpeechNotice(null);
        },
      };

      const result = isStoryQuestion
        ? await audioManager.speakStoryOrMissingQuestion(buildSpokenText(question), callbacks)
        : await audioManager.speakDirectMathQuestion(
            {
              left: question.left,
              operator: question.operator,
              right: question.right,
              endingPhrase: 'sama-dengan-berapa',
              fallbackText: buildSpokenText(question),
            },
            callbacks
          );

      if (attemptId !== speechAttemptIdRef.current) return;

      if (!result.started && result.reason !== 'cancelled') {
        ownsSpeechRef.current = false;
        setIsSpeaking(false);
        if (!silentErrors) {
          const msg =
            result.reason === 'muted'
              ? 'Bunyi sedang mati. Aktifkan "🎵 Bunyi aktif" di atas ya.'
              : result.reason === 'unsupported'
                ? 'Browser ini belum mendukung fitur baca soal otomatis.'
                : 'Suara bacaan belum bisa diputar saat ini.';
          setSpeechNotice(msg);
          speechNoticeTimerRef.current = window.setTimeout(() => setSpeechNotice(null), 2800);
        }
      }
    },
    [clearAutoReadTimer, isStoryQuestion, question, soundEnabled]
  );

  // Auto-read question whenever entering a new question if enabled in companion settings
  useEffect(() => {
    if (!autoReadQuestion || !soundEnabled) {
      clearAutoReadTimer();
      return;
    }

    autoReadTimerRef.current = window.setTimeout(() => {
      autoReadTimerRef.current = null;
      void startSpeakingQuestion(true);
    }, 300);

    return () => {
      clearAutoReadTimer();
    };
  }, [question.id, autoReadQuestion, soundEnabled, startSpeakingQuestion, clearAutoReadTimer]);

  // --- DENGAR SOAL ---
  const handleDengarSoal = () => {
    clearAutoReadTimer();
    if (isSpeaking) {
      speechAttemptIdRef.current += 1;
      ownsSpeechRef.current = false;
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      setSpeechNotice(null);
      return;
    }

    void startSpeakingQuestion(false);
  };

  const runningTotal = countedGroups * question.perGroup;

  const groupGridCols =
    question.groups === 2
      ? 'grid-cols-2'
      : question.groups === 3
        ? 'grid-cols-2 sm:grid-cols-3'
        : question.groups === 4
          ? 'grid-cols-2 sm:grid-cols-4'
          : 'grid-cols-2 sm:grid-cols-3';

  return (
    <section
      aria-label="Alat bantu visual Kali dan Bagi"
      className="rounded-3xl border border-[#EDD8AD] bg-[#FFFBF2] p-4 sm:p-5"
    >
      {/* Top Bar: Concept Label + Supporting Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E] sm:text-sm">
          <span aria-hidden="true">{question.itemEmoji}</span>
          <span>{isMultiply ? 'Alat bantu kelompok' : 'Alat bantu berbagi rata'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleHitungBersama}
            aria-pressed={isAutoCounting}
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              isAutoCounting
                ? 'border-[#9A6316] bg-[#9A6316] text-white shadow-xs'
                : encourageAid && !dismissedEncouragePrompt
                  ? 'animate-soft-aid-pulse border-[#F59E0B] bg-[#FFFBEB] text-[#92400E] ring-2 ring-[#FDE68A]'
                  : 'border-[#E6CE82] bg-white text-[#1E2B48] hover:border-[#9A6316] hover:text-[#9A6316]'
            }`}
          >
            <span aria-hidden="true">{isAutoCounting ? '⏹' : '☝️'}</span>
            <span>{isAutoCounting ? 'Hentikan' : 'Hitung bersama'}</span>
          </button>

          <button
            type="button"
            onClick={handleDengarSoal}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              isSpeaking
                ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#E6CE82] bg-white text-[#1E2B48] hover:border-[#9A6316] hover:text-[#9A6316]'
            }`}
          >
            <span aria-hidden="true">{isSpeaking ? '⏹' : '🔊'}</span>
            <span>{isSpeaking ? 'Hentikan suara' : 'Dengar soal'}</span>
          </button>
        </div>
      </div>

      {/* Sorotan lembut saat salah percobaan pertama */}
      {encourageAid && !dismissedEncouragePrompt && !isAutoCounting && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#92400E]"
        >
          <span aria-hidden="true">💡</span>
          <span>Coba tekan Hitung bersama untuk memeriksa!</span>
        </p>
      )}

      {/* Live Auto-count / Speech Hint */}
      {(autoHint || speechNotice) && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 rounded-xl bg-[#FEF3C7]/80 px-3 py-1.5 text-xs font-bold text-[#92400E] tabular-nums"
        >
          {autoHint ?? speechNotice}
        </p>
      )}

      {/* Catatan ramah untuk soal cerita */}
      {isStoryQuestion && (
        <p className="mt-2 text-xs font-semibold text-[#7A5620]">
          {COMPANION_READ_NOTE}
        </p>
      )}

      {/* KALI (×): Kotak-kotak Kelompok */}
      {isMultiply ? (
        <div className="mt-4 flex flex-col gap-3.5">
          <div className={`grid gap-3 ${groupGridCols}`}>
            {Array.from({ length: question.groups }, (_, idx) => {
              const groupNum = idx + 1;
              const isCounted = groupNum <= countedGroups;
              const isLatest = groupNum === countedGroups;

              return (
                <div
                  key={groupNum}
                  className={`flex min-h-[104px] flex-col rounded-2xl border-2 p-3 transition-all duration-200 ${
                    isLatest
                      ? 'border-[#15803D] bg-[#EFFAF3] shadow-sm scale-[1.02]'
                      : isCounted
                        ? 'border-[#86EFAC] bg-[#EFFAF3]/85'
                        : 'border-[#E9DCB9] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-extrabold ${
                        isCounted ? 'text-[#14532D]' : 'text-[#5C3D0E]'
                      }`}
                    >
                      Kelompok {groupNum}
                    </span>
                    {isCounted && (
                      <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                        +{question.perGroup}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-1 flex-wrap content-start gap-1.5">
                    {Array.from({ length: question.perGroup }, (_, itemIdx) => (
                      <span
                        key={itemIdx}
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xl leading-none ${
                          isLatest ? 'animate-item-pop bg-white shadow-2xs' : 'bg-[#FFF9EB]'
                        }`}
                      >
                        {question.itemEmoji}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls + Jumlah sementara */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={countedGroups >= question.groups}
                onClick={handleCountNextGroup}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#9A6316] px-4 py-2 text-center text-xs font-extrabold text-white shadow-xs transition-all hover:bg-[#825210] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation cursor-pointer sm:whitespace-nowrap sm:text-sm"
              >
                Hitung kelompok berikutnya
              </button>

              <p
                aria-live="polite"
                className="text-xs font-extrabold text-[#1E2B48] tabular-nums sm:text-sm"
              >
                Jumlah sementara:{' '}
                <span className="text-[#15803D]">
                  {runningTotal} {question.itemName}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={resetKali}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-white px-3.5 py-2 text-xs font-bold text-[#64748B] transition-colors hover:border-[#9A6316] hover:text-[#1E2B48] touch-manipulation cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ulangi</span>
            </button>
          </div>
        </div>
      ) : (
        /* BAGI (÷): Area Benda yang belum dibagikan + Kelompok Tujuan */
        <div className="mt-4 flex flex-col gap-3.5">
          {/* Benda yang belum dibagikan */}
          <div className="rounded-2xl border border-[#EDD8AD] bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-extrabold text-[#5C3D0E]">
                Benda yang belum dibagikan
              </span>
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
                {remainingUnshared} {question.itemName} tersisa
              </span>
            </div>

            <div className="mt-2.5 flex min-h-[40px] flex-wrap items-center gap-1.5">
              {remainingUnshared > 0 ? (
                Array.from({ length: remainingUnshared }, (_, idx) => (
                  <span
                    key={idx}
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF9EB] text-xl leading-none"
                  >
                    {question.itemEmoji}
                  </span>
                ))
              ) : (
                <p className="text-xs font-extrabold text-[#15803D]">
                  ✓ Semua {question.itemName} sudah habis dibagikan sama rata!
                </p>
              )}
            </div>
          </div>

          {/* Kotak-kotak Kelompok Tujuan */}
          <div className={`grid gap-3 ${groupGridCols}`}>
            {Array.from({ length: question.groups }, (_, idx) => {
              const groupNum = idx + 1;
              return (
                <div
                  key={groupNum}
                  className={`flex min-h-[96px] flex-col rounded-2xl border-2 border-dashed p-3 transition-colors ${
                    sharedRounds > 0
                      ? 'border-[#86EFAC] bg-[#EFFAF3]'
                      : 'border-[#D7E2F0] bg-white/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-[#14532D]">
                      Kelompok {groupNum}
                    </span>
                    <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                      {sharedRounds}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-1 flex-wrap content-start gap-1.5">
                    {sharedRounds > 0 ? (
                      Array.from({ length: sharedRounds }, (_, itemIdx) => (
                        <span
                          key={`${groupNum}-${itemIdx}`}
                          aria-hidden="true"
                          className="animate-item-pop inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-xl leading-none shadow-2xs"
                        >
                          {question.itemEmoji}
                        </span>
                      ))
                    ) : (
                      <p className="self-center text-[11px] font-semibold text-[#94A3B8]">
                        Belum ada isi
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls + Status Berbagi */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={remainingUnshared <= 0}
                onClick={handleShareOneRound}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#9A6316] px-4 py-2 text-center text-xs font-extrabold text-white shadow-xs transition-all hover:bg-[#825210] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation cursor-pointer sm:whitespace-nowrap sm:text-sm"
              >
                Bagikan satu ke setiap kelompok
              </button>

              <p
                aria-live="polite"
                className="text-xs font-extrabold text-[#1E2B48] tabular-nums sm:text-sm"
              >
                Tiap kelompok:{' '}
                <span className="text-[#15803D]">
                  {sharedRounds} {question.itemName}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={resetBagi}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-white px-3.5 py-2 text-xs font-bold text-[#64748B] transition-colors hover:border-[#9A6316] hover:text-[#1E2B48] touch-manipulation cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ulangi</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
