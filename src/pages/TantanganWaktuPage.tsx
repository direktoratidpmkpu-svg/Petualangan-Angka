import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { AmbientSoundPill } from '../components/AmbientSoundPill';
import { AnswerStarBurst } from '../components/AnswerStarBurst';
import { AvatarSelector } from '../components/AvatarSelector';
import { ColorThemePill } from '../components/ColorThemePill';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { LalaBerbicaraBar } from '../components/LalaBerbicaraBar';
import { LalaExplanationCard } from '../components/LalaExplanationCard';
import { LalaMascot } from '../components/LalaMascot';
import { LalaSoundtrackPill } from '../components/LalaSoundtrackPill';
import { NewIslandUnlockBanner } from '../components/NewIslandUnlockBanner';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import {
  getTimeChallengeLevelOption,
  getTimeChallengeModeOption,
  LALA_TIME_CHALLENGE_CHEERS,
  TIME_CHALLENGE_DURATION_OPTIONS,
  TIME_CHALLENGE_LEVEL_OPTIONS,
  TIME_CHALLENGE_MODE_OPTIONS,
} from '../constants/timeChallenge';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import { generateNextTimeChallengeQuestion } from '../lib/timeChallengeGenerator';
import { audioManager } from '../utils/audioManager';
import type {
  LalaExpression,
  SessionXpGainResult,
  TimeChallengeDuration,
  TimeChallengeLevel,
  TimeChallengeMode,
  TimeChallengeQuestion,
} from '../types/app';

type ChallengePhase = 'setup' | 'playing' | 'finished';

const CHOICE_PALETTES = [
  'border-2 border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_4px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  'border-2 border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412] shadow-[0_4px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  'border-2 border-[#86EFAC] bg-[#ECFDF5] text-[#14532D] shadow-[0_4px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
] as const;

function formatTimerClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function TantanganWaktuPage() {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    updateCompanionSettings,
    recordOperationResult,
    recordLearningLog,
    recordTimeChallengeResult,
  } = useProgress();

  const { companionSettings } = activeProfile;
  const stats = activeProfile.timeChallengeStats ?? {
    totalRuns: 0,
    totalSolved: 0,
    bestStreak: 0,
    bestScoreByDuration: { 30: 0, 45: 0, 60: 0 },
  };

  const [duration, setDuration] = useState<TimeChallengeDuration>(45);
  const [mode, setMode] = useState<TimeChallengeMode>('tambah-kurang');
  const [level, setLevel] = useState<TimeChallengeLevel>('santai');
  const [phase, setPhase] = useState<ChallengePhase>('setup');

  useSoundtrackIntensity(level);

  const [remainingMs, setRemainingMs] = useState<number>(45 * 1000);
  const [isPaused, setIsPaused] = useState(false);

  const [currentQuestion, setCurrentQuestion] = useState<TimeChallengeQuestion | null>(null);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [justAnsweredCorrect, setJustAnsweredCorrect] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const [lalaExpression, setLalaExpression] = useState<LalaExpression>('idle');
  const [lalaBubble, setLalaBubble] = useState(
    'Pilih durasi singkat dan jenis hitunganmu. Kita jawab soal beruntun dengan santai ya!'
  );

  // Summary state
  const [starsEarned, setStarsEarned] = useState(0);
  const [xpGain, setXpGain] = useState<SessionXpGainResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [starBurstKey, setStarBurstKey] = useState(0);

  // Mutable refs for accurate timer & zero-drift pause/finish
  const timerIntervalRef = useRef<number | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const endTimestampRef = useRef<number>(0);
  const remainingMsRef = useRef<number>(45 * 1000);
  const sequenceIndexRef = useRef<number>(0);
  const recentKeysRef = useRef<string[]>([]);
  const solvedCountRef = useRef<number>(0);
  const currentStreakRef = useRef<number>(0);
  const bestStreakRef = useRef<number>(0);
  const finishedGuardRef = useRef<boolean>(false);
  const hadMistakeInRunRef = useRef<boolean>(false);

  const clearTimers = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      audioManager.stopAll();
    };
  }, [clearTimers]);

  // Reset cleanly if child switches avatar
  useEffect(() => {
    clearTimers();
    audioManager.stopVoicePlayback();
    setPhase('setup');
    setIsPaused(false);
    setJustAnsweredCorrect(false);
    setLalaExpression('idle');
    setLalaBubble(
      `Hai ${activeAvatarMeta.name}! Pilih durasi singkat lalu jawab soal beruntun bareng Lala dengan santai!`
    );
  }, [activeAvatarId, activeAvatarMeta.name, clearTimers]);

  const activeModeOption = getTimeChallengeModeOption(mode);
  const activeLevelOption = getTimeChallengeLevelOption(level);

  const finishChallenge = useCallback(() => {
    if (finishedGuardRef.current) return;
    finishedGuardRef.current = true;
    clearTimers();
    setIsPaused(false);
    setRemainingMs(0);
    remainingMsRef.current = 0;
    setPhase('finished');

    const finalSolved = solvedCountRef.current;
    const finalBestStreak = bestStreakRef.current;

    const result = recordTimeChallengeResult({
      duration,
      solvedCount: finalSolved,
      bestStreak: finalBestStreak,
      isPerfectSession: !hadMistakeInRunRef.current && finalSolved >= 3,
    });

    setStarsEarned(result.starsEarned);
    setXpGain(result.xpGain);
    setIsNewBest(result.isNewBest);

    if (finalSolved > 0) {
      setConfettiKey((k) => k + 1);
    }

    if (result.isNewBest) {
      setLalaExpression('celebrate');
      setLalaBubble(
        `Wah, rekor baru ${finalSolved} soal dalam ${duration} detik! Hebat sekali ${activeAvatarMeta.name}!`
      );
      audioManager.playSessionCompleteFanfare();
    } else if (finalSolved >= 5) {
      setLalaExpression('celebrate');
      setLalaBubble(
        `Keren! Kamu menyelesaikan ${finalSolved} soal dengan tenang dan lancar!`
      );
      audioManager.playSessionCompleteFanfare();
    } else if (finalSolved >= 1) {
      setLalaExpression('celebrate');
      setLalaBubble(
        `Bagus sekali, ${finalSolved} soal berhasil dijawab! Latihan singkat seperti ini bikin makin mahir.`
      );
      audioManager.playCorrectChime();
    } else {
      setLalaExpression('encourage');
      setLalaBubble(
        'Tidak apa-apa! Pemanasan selesai dengan santai. Mau coba lagi perlahan bersama Lala?'
      );
      audioManager.playCorrectChime();
    }
  }, [activeAvatarMeta.name, clearTimers, duration, recordTimeChallengeResult]);

  // Countdown tick loop when playing and not paused
  useEffect(() => {
    if (phase !== 'playing' || isPaused) {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      return;
    }

    endTimestampRef.current = Date.now() + remainingMsRef.current;

    timerIntervalRef.current = window.setInterval(() => {
      const nextRemaining = Math.max(0, endTimestampRef.current - Date.now());
      remainingMsRef.current = nextRemaining;
      setRemainingMs(nextRemaining);
      if (nextRemaining <= 0) {
        finishChallenge();
      }
    }, 80);

    return () => {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [phase, isPaused, finishChallenge]);

  const spawnNextQuestion = useCallback(
    (nextMode: TimeChallengeMode, nextLevel: TimeChallengeLevel) => {
      const nextIdx = sequenceIndexRef.current;
      sequenceIndexRef.current += 1;
      const q = generateNextTimeChallengeQuestion(
        nextMode,
        nextLevel,
        nextIdx,
        recentKeysRef.current
      );
      recentKeysRef.current = [
        ...recentKeysRef.current.slice(-5),
        `${q.left}${q.operatorSymbol}${q.right}`,
      ];
      setCurrentQuestion(q);
      setWrongChoices([]);
      setJustAnsweredCorrect(false);
    },
    []
  );

  const handleStartChallenge = useCallback(() => {
    clearTimers();
    audioManager.stopVoicePlayback();
    finishedGuardRef.current = false;
    hadMistakeInRunRef.current = false;
    sequenceIndexRef.current = 0;
    recentKeysRef.current = [];
    solvedCountRef.current = 0;
    currentStreakRef.current = 0;
    bestStreakRef.current = 0;

    const initialMs = duration * 1000;
    remainingMsRef.current = initialMs;
    setRemainingMs(initialMs);
    setIsPaused(false);
    setSolvedCount(0);
    setCurrentStreak(0);
    setBestStreak(0);
    setStarsEarned(0);
    setXpGain(null);
    setIsNewBest(false);
    setLalaExpression('idle');
    setLalaBubble(`Mulai santai ya, ${activeAvatarMeta.name}! Lala siap menemani soal demi soal.`);

    spawnNextQuestion(mode, level);
    setPhase('playing');
    audioManager.playItemClick(2);
  }, [activeAvatarMeta.name, clearTimers, duration, level, mode, spawnNextQuestion]);

  const handleSelectChoice = useCallback(
    (choice: number, choiceIndex = 0) => {
      if (
        phase !== 'playing' ||
        isPaused ||
        !currentQuestion ||
        justAnsweredCorrect ||
        finishedGuardRef.current
      ) {
        return;
      }
      if (wrongChoices.includes(choice)) return;

      audioManager.playAnswerPop(choiceIndex, { fromClickFallback: true });

      const equationLabel = `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ?`;

      if (choice === currentQuestion.answer) {
        setJustAnsweredCorrect(true);
        const firstTry = wrongChoices.length === 0;
        recordOperationResult(currentQuestion.operation, firstTry);
        if (firstTry) {
          recordLearningLog({
            equation: equationLabel,
            operation: currentQuestion.operation,
            mode: 'tantangan-waktu',
            selectedAnswer: choice,
            correctAnswer: currentQuestion.answer,
            isCorrect: true,
          });
        }

        const nextSolved = solvedCountRef.current + 1;
        solvedCountRef.current = nextSolved;
        setSolvedCount(nextSolved);

        const nextStreak = firstTry ? currentStreakRef.current + 1 : 1;
        currentStreakRef.current = nextStreak;
        setCurrentStreak(nextStreak);

        if (nextStreak > bestStreakRef.current) {
          bestStreakRef.current = nextStreak;
          setBestStreak(nextStreak);
        }

        setStarBurstKey((k) => k + 1);
        setLalaExpression('celebrate');
        if (nextStreak >= 3) {
          setLalaBubble(`Asyik, ${nextStreak} soal beruntun! Tetap tenang dan santai ya!`);
        } else {
          setLalaBubble(
            LALA_TIME_CHALLENGE_CHEERS[(nextSolved - 1) % LALA_TIME_CHALLENGE_CHEERS.length]
          );
        }

        audioManager.playCorrectChime();

        if (advanceTimeoutRef.current !== null) {
          window.clearTimeout(advanceTimeoutRef.current);
        }
        advanceTimeoutRef.current = window.setTimeout(() => {
          advanceTimeoutRef.current = null;
          if (!finishedGuardRef.current) {
            spawnNextQuestion(mode, level);
            setLalaExpression('idle');
          }
        }, 420);
      } else {
        hadMistakeInRunRef.current = true;
        if (wrongChoices.length === 0) {
          recordLearningLog({
            equation: equationLabel,
            operation: currentQuestion.operation,
            mode: 'tantangan-waktu',
            selectedAnswer: choice,
            correctAnswer: currentQuestion.answer,
            isCorrect: false,
          });
        }
        setWrongChoices((prev) => [...prev, choice]);
        currentStreakRef.current = 0;
        setCurrentStreak(0);
        setLalaExpression('encourage');
        setLalaBubble('Tidak apa-apa! Coba pilih angka lainnya pelan-pelan ya.');
        audioManager.playGentleNudge();
      }
    },
    [
      currentQuestion,
      isPaused,
      justAnsweredCorrect,
      level,
      mode,
      phase,
      recordLearningLog,
      recordOperationResult,
      spawnNextQuestion,
      wrongChoices,
    ]
  );

  const handleSkipQuestion = useCallback(() => {
    if (phase !== 'playing' || isPaused || justAnsweredCorrect || finishedGuardRef.current) {
      return;
    }
    currentStreakRef.current = 0;
    setCurrentStreak(0);
    setLalaExpression('encourage');
    setLalaBubble('Boleh banget dilewati! Yuk lanjut santai ke soal berikutnya.');
    audioManager.playItemClick(0);
    spawnNextQuestion(mode, level);
  }, [isPaused, justAnsweredCorrect, level, mode, phase, spawnNextQuestion]);

  const handleTogglePause = useCallback(() => {
    if (phase !== 'playing' || finishedGuardRef.current) return;
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        const snapshot = Math.max(0, endTimestampRef.current - Date.now());
        remainingMsRef.current = snapshot;
        setRemainingMs(snapshot);
        setLalaExpression('idle');
        setLalaBubble('Tarik napas dulu ya! Kapan saja siap, tekan Lanjutkan.');
      } else {
        setLalaBubble('Yuk lanjutkan dengan tenang!');
      }
      return next;
    });
    audioManager.playItemClick(1);
  }, [phase]);

  // Optional keyboard support (1/2/3 to answer, Escape to pause) for smooth desktop play
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        handleTogglePause();
        return;
      }
      if (isPaused || !currentQuestion || justAnsweredCorrect) return;
      if (event.key === '1' || event.key === '2' || event.key === '3') {
        const idx = Number(event.key) - 1;
        const choice = currentQuestion.choices[idx];
        if (choice !== undefined) {
          event.preventDefault();
          handleSelectChoice(choice, idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, handleSelectChoice, handleTogglePause, isPaused, justAnsweredCorrect, phase]);

  const totalDurationMs = duration * 1000;
  const remainingRatio = totalDurationMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalDurationMs)) : 0;
  const remainingPct = Math.round(remainingRatio * 100);

  const timerTone =
    remainingRatio > 0.35
      ? {
          barClass: 'bg-[#3B66F5]',
          textClass: 'text-[#3B66F5]',
          statusLabel: 'Santai & fokus',
        }
      : remainingRatio > 0.16
        ? {
            barClass: 'bg-[#F59E0B]',
            textClass: 'text-[#9A6316]',
            statusLabel: 'Sebentar lagi selesai',
          }
        : {
            barClass: 'bg-[#EA580C]',
            textClass: 'text-[#B45309]',
            statusLabel: 'Detik terakhir, tetap santai!',
          };

  const averageSecondsPerQuestion =
    solvedCount > 0 ? (duration / solvedCount).toFixed(1).replace('.', ',') : null;

  return (
    <div className="flex min-h-screen flex-col">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Top Navigation Bar consistent with TambahKurangPage, KaliBagiPage, and DuelLalaPage */}
      <header className="w-full pt-4 pb-2">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <AppLink
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-2xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 -rotate-6 items-center justify-center rounded-[12px] bg-[#3B66F5] text-white shadow-sm transition-transform duration-150 group-hover:rotate-0 group-hover:scale-105 sm:h-10 sm:w-10"
              >
                <Timer className="h-4.5 w-4.5" />
              </span>
              <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap sm:text-lg">
                <span className="text-[#1E2B48]">Tantangan</span>{' '}
                <span className="text-[#3B66F5]">Waktu</span>
              </span>
            </AppLink>

            <AppLink
              to="/"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] shadow-2xs transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap sm:text-sm"
            >
              ← Beranda
            </AppLink>
          </div>

          <div className="flex items-center gap-2">
            <div
              aria-label={`Total bintang ${activeAvatarMeta.name}: ${activeProfile.totalStars} bintang`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-1.5 text-xs font-extrabold text-[#8A5E14] shadow-2xs tabular-nums whitespace-nowrap sm:text-sm"
            >
              <span aria-hidden="true" className="text-[#B88218]">
                ★
              </span>
              <span>{activeProfile.totalStars}</span>
            </div>

            <button
              type="button"
              onClick={() =>
                updateCompanionSettings({ soundEnabled: !companionSettings.soundEnabled })
              }
              aria-pressed={companionSettings.soundEnabled}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
                companionSettings.soundEnabled
                  ? 'border-[#C9D8F6] bg-[#EFF6FF] text-[#3B66F5] hover:bg-[#DBEAFE]'
                  : 'border-[#D7E2F0] bg-white text-[#5B6B84] hover:border-[#93B4F7]'
              }`}
            >
              <span aria-hidden="true">{companionSettings.soundEnabled ? '🎵' : '🔇'}</span>
              <span className="hidden sm:inline">
                {companionSettings.soundEnabled ? 'Bunyi aktif' : 'Bunyi mati'}
              </span>
            </button>

            <ColorThemePill compact />
            <LalaSoundtrackPill compact />
            <AmbientSoundPill compact />
            <FullscreenTogglePill compact />
            <ThemeTogglePill compact />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-5 px-4 pt-3 pb-12 sm:gap-6 sm:px-6">
        {/* Compact Avatar Switcher */}
        <AvatarSelector compact showCaption={false} />

        {/* 2-Column Split: Challenge Arena (Left) + Lala Mascot & Calm Record (Right) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-8">
            <div className="flex flex-col gap-5 rounded-[28px] border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-7">
              {phase === 'setup' && (
                <section aria-labelledby="tc-setup-heading" className="flex flex-col gap-5">
                  <div>
                    <p className="text-xs font-extrabold text-[#3B66F5]">
                      Soal Beruntun · Durasi Singkat & Santai
                    </p>
                    <h1
                      id="tc-setup-heading"
                      className="mt-1 text-2xl font-black tracking-tight text-[#1E2B48] sm:text-[1.75rem]"
                    >
                      Tantangan Waktu bersama Lala
                    </h1>
                    <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#5B6B84]">
                      Jawab soal beruntun dalam waktu singkat untuk melatih kelincahan berpikir.
                      Salah menjawab tidak mengurangi waktu—tetap santai dan boleh dijeda kapan saja!
                    </p>
                  </div>

                  {/* Step 1: Pilih Durasi Singkat */}
                  <div>
                    <h2 className="text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                      1. Pilih durasi singkat
                    </h2>
                    <div
                      role="group"
                      aria-label="Pilih durasi Tantangan Waktu"
                      className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                    >
                      {TIME_CHALLENGE_DURATION_OPTIONS.map((opt) => {
                        const selected = duration === opt.seconds;
                        const bestForDur = stats.bestScoreByDuration[opt.seconds] ?? 0;
                        return (
                          <button
                            key={opt.seconds}
                            type="button"
                            onClick={() => {
                              setDuration(opt.seconds);
                              audioManager.playItemClick(0);
                            }}
                            aria-pressed={selected}
                            className={`flex min-h-[88px] flex-col items-start justify-center rounded-2xl border-2 px-4 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                              selected
                                ? 'border-[#3B66F5] bg-[#EFF6FF] shadow-xs'
                                : 'border-[#D7E2F0] bg-[#F8FBFF] hover:border-[#93B4F7]'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#1E2B48] tabular-nums">
                                <span aria-hidden="true">{opt.emoji}</span>
                                <span>{opt.label}</span>
                              </span>
                              {bestForDur > 0 && (
                                <span className="text-[11px] font-extrabold text-[#3B66F5] tabular-nums">
                                  Rekor {bestForDur}
                                </span>
                              )}
                            </div>
                            <span className="mt-1 text-xs font-semibold text-[#5B6B84]">
                              {opt.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Pilih Jenis Hitungan */}
                  <div>
                    <h2 className="text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                      2. Pilih jenis hitungan
                    </h2>
                    <div
                      role="group"
                      aria-label="Pilih jenis operasi Tantangan Waktu"
                      className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                    >
                      {TIME_CHALLENGE_MODE_OPTIONS.map((opt) => {
                        const selected = mode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setMode(opt.id);
                              audioManager.playItemClick(1);
                            }}
                            aria-pressed={selected}
                            className={`flex min-h-[94px] flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                              selected
                                ? 'border-[#3B66F5] bg-[#EFF6FF] shadow-xs'
                                : 'border-[#D7E2F0] bg-[#F8FBFF] hover:border-[#93B4F7]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-10 min-w-[44px] items-center justify-center rounded-xl px-2 text-base font-black ${opt.accentBg} ${opt.accentText}`}
                            >
                              {opt.symbol}
                            </span>
                            <span className="mt-2 text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                              {opt.label}
                            </span>
                            <span className="mt-0.5 text-[11px] font-semibold text-[#5B6B84] leading-snug">
                              {opt.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Pilih Level Angka */}
                  <div>
                    <h2 className="text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                      3. Pilih tingkat angka
                    </h2>
                    <div
                      role="group"
                      aria-label="Pilih tingkat angka Tantangan Waktu"
                      className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                    >
                      {TIME_CHALLENGE_LEVEL_OPTIONS.map((lvl) => {
                        const selected = level === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() => {
                              setLevel(lvl.id);
                              audioManager.playItemClick(2);
                            }}
                            aria-pressed={selected}
                            className={`flex min-h-[72px] flex-col items-start justify-center rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                              selected
                                ? 'border-[#3B66F5] bg-[#EFF6FF] shadow-xs'
                                : 'border-[#D7E2F0] bg-[#F8FBFF] hover:border-[#93B4F7]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E2B48]">
                              <span aria-hidden="true">{lvl.emoji}</span>
                              <span>{lvl.label}</span>
                            </span>
                            <span className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                              {lvl.rangeHint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Start CTA Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EEF8] pt-4">
                    <p className="text-xs font-bold text-[#5B6B84] tabular-nums">
                      <span>{duration} detik</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{activeModeOption.label}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>Level {activeLevelOption.label}</span>
                    </p>

                    <button
                      type="button"
                      onClick={handleStartChallenge}
                      className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-7 py-3 text-base font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
                      <span>Mulai Tantangan →</span>
                    </button>
                  </div>
                </section>
              )}

              {phase === 'playing' && currentQuestion && (
                <section aria-label="Arena Tantangan Waktu" className="flex flex-col gap-5">
                  {/* Top Controls & Unboxed Live Score */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[#5B6B84] tabular-nums sm:text-sm">
                      <span className="text-[#15803D]">Benar: {solvedCount}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3B66F5]">Beruntun: {currentStreak}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeModeOption.label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        aria-pressed={isPaused}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3 py-1 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                      >
                        {isPaused ? (
                          <>
                            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            <span>Lanjut</span>
                          </>
                        ) : (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Jeda</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          clearTimers();
                          setIsPaused(false);
                          setPhase('setup');
                          setLalaExpression('idle');
                          setLalaBubble(
                            'Istirahat dulu ya! Kamu bisa ganti durasi atau operasi kapan saja.'
                          );
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-1 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#3B66F5] hover:text-[#1E2B48] cursor-pointer whitespace-nowrap"
                      >
                        Ganti mode
                      </button>
                    </div>
                  </div>

                  {/* Calm Soft Timer Bar (never harsh red, dual-coded with text label + clock) */}
                  <div className="rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-3.5 sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Clock className={`h-4 w-4 shrink-0 ${timerTone.textClass}`} aria-hidden="true" />
                        <span className={`text-xs font-extrabold sm:text-sm ${timerTone.textClass}`}>
                          {isPaused ? 'Sedang dijeda · santai sejenak' : timerTone.statusLabel}
                        </span>
                      </div>

                      <span
                        aria-live="off"
                        aria-label={`Sisa waktu ${Math.ceil(remainingMs / 1000)} detik`}
                        className={`text-lg font-black tabular-nums sm:text-xl ${timerTone.textClass}`}
                      >
                        {formatTimerClock(remainingMs)}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Sisa waktu tantangan"
                      aria-valuemin={0}
                      aria-valuemax={duration}
                      aria-valuenow={Math.ceil(remainingMs / 1000)}
                      className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]"
                    >
                      <div
                        className={`h-full rounded-full transition-[width,background-color] duration-150 ease-linear ${timerTone.barClass}`}
                        style={{ width: `${remainingPct}%` }}
                      />
                    </div>
                  </div>

                  {isPaused ? (
                    <div className="flex flex-col items-center justify-center rounded-3xl border border-[#DCE6FA] bg-[#F8FBFF] px-5 py-10 text-center">
                      <span aria-hidden="true" className="text-4xl">
                        🌿
                      </span>
                      <h2 className="mt-3 text-xl font-black text-[#1E2B48]">
                        Istirahat Sebentar
                      </h2>
                      <p className="mt-1.5 max-w-sm text-sm font-semibold text-[#5B6B84]">
                        Waktu berhenti sejenak di {formatTimerClock(remainingMs)}. Tarik napas
                        pelan-pelan, lalu lanjutkan saat kamu siap!
                      </p>
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-7 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap sm:text-base"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        <span>Lanjutkan →</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Big Readable Equation Stage */}
                      <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E5EEFC] bg-[#F8FBFF] px-4 py-6 text-center sm:py-8">
                        <div className="flex flex-wrap items-center justify-center gap-3 text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:gap-4 sm:text-5xl">
                          <span>{currentQuestion.left}</span>
                          <span className="text-[#3B66F5]">{currentQuestion.operatorSymbol}</span>
                          <span>{currentQuestion.right}</span>
                          <span className="text-[#64748B]">=</span>
                          <span
                            className={`inline-flex min-w-[66px] items-center justify-center rounded-2xl border-2 px-3 py-1 transition-all sm:min-w-[78px] ${
                              justAnsweredCorrect
                                ? 'border-[#15803D] bg-[#DCFCE7] text-[#15803D]'
                                : 'border-dashed border-[#93B4F7] bg-white text-[#3B66F5]'
                            }`}
                          >
                            {justAnsweredCorrect ? currentQuestion.answer : '?'}
                          </span>
                        </div>

                        <LalaBerbicaraBar
                          questionId={currentQuestion.id}
                          accent="blue"
                          canAutoRead={!isPaused && !justAnsweredCorrect}
                          spokenText={`${currentQuestion.left} ${
                            currentQuestion.operation === 'tambah'
                              ? 'tambah'
                              : currentQuestion.operation === 'kurang'
                                ? 'kurang'
                                : currentQuestion.operation === 'kali'
                                  ? 'dikali'
                                  : 'dibagi'
                          } ${currentQuestion.right} sama dengan berapa?`}
                          directMath={{
                            left: currentQuestion.left,
                            operator:
                              currentQuestion.operation === 'tambah'
                                ? '+'
                                : currentQuestion.operation === 'kurang'
                                  ? '-'
                                  : currentQuestion.operation === 'kali'
                                    ? '×'
                                    : '÷',
                            right: currentQuestion.right,
                            endingPhrase: 'sama-dengan-berapa',
                            fallbackText: `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} sama dengan berapa?`,
                          }}
                          extraControl={
                            <button
                              type="button"
                              onClick={handleSkipQuestion}
                              disabled={justAnsweredCorrect}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3.5 py-2 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#9A6316] hover:text-[#9A6316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Lewati soal</span>
                            </button>
                          }
                        />
                      </div>

                      {/* 3 Big Answer Buttons with Pop Audio & Star-Burst Particles */}
                      <div
                        role="group"
                        aria-label="Pilihan jawaban Tantangan Waktu"
                        className="grid grid-cols-3 gap-3 sm:gap-4"
                      >
                        {currentQuestion.choices.map((choice, idx) => {
                          const isCorrectChoice = choice === currentQuestion.answer;
                          const isWrongPicked = wrongChoices.includes(choice);
                          const isLocked = justAnsweredCorrect || isWrongPicked;
                          const showStars = justAnsweredCorrect && isCorrectChoice;

                          let btnStyle: string = CHOICE_PALETTES[idx % CHOICE_PALETTES.length];
                          if (justAnsweredCorrect && isCorrectChoice) {
                            btnStyle =
                              'animate-answer-correct-pop border-2 border-[#15803D] bg-[#15803D] text-white shadow-[0_4px_0_0_#14532D] scale-[1.03]';
                          } else if (isWrongPicked) {
                            btnStyle =
                              'border-2 border-[#F59E0B] bg-[#FEF9C3]/80 text-[#92400E] opacity-55 shadow-none cursor-not-allowed';
                          } else if (justAnsweredCorrect) {
                            btnStyle =
                              'border-2 border-slate-200 bg-slate-50 text-slate-400 opacity-55 shadow-none cursor-default';
                          }

                          return (
                            <div key={`${currentQuestion.id}-${choice}`} className="relative">
                              <AnswerStarBurst active={showStars} burstKey={starBurstKey} />
                              <button
                                type="button"
                                disabled={isLocked}
                                onPointerDown={() => {
                                  if (!isLocked) {
                                    audioManager.playAnswerPop(idx);
                                  }
                                }}
                                onClick={() => handleSelectChoice(choice, idx)}
                                className={`flex min-h-[70px] w-full items-center justify-center rounded-2xl text-2xl font-black tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 sm:min-h-[78px] sm:text-3xl ${btnStyle} ${
                                  !isLocked
                                    ? 'cursor-pointer active:translate-y-0.5 active:shadow-none'
                                    : ''
                                }`}
                              >
                                {choice}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Tips Singkat & Penjelasan Konsep Lala saat Salah */}
                      {!justAnsweredCorrect && wrongChoices.length > 0 && (
                        <LalaExplanationCard
                          compact
                          mistakeKey={`${currentQuestion.id}-w${wrongChoices.length}`}
                          context={{
                            operation: currentQuestion.operation,
                            left: currentQuestion.left,
                            right: currentQuestion.right,
                            result: currentQuestion.answer,
                            correctAnswer: currentQuestion.answer,
                            chosenAnswer: wrongChoices[wrongChoices.length - 1],
                            attemptCount: wrongChoices.length,
                          }}
                        />
                      )}
                    </>
                  )}
                </section>
              )}

              {phase === 'finished' && (
                <section
                  aria-labelledby="tc-finished-heading"
                  className="flex flex-col items-center py-2 text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FEF6DC] text-3xl shadow-xs">
                    <span aria-hidden="true">
                      {isNewBest ? '🏆' : solvedCount >= 5 ? '🌟' : '🌤️'}
                    </span>
                  </div>

                  <h1
                    id="tc-finished-heading"
                    className="mt-3 text-2xl font-black text-[#1E2B48] sm:text-[1.75rem]"
                  >
                    {isNewBest
                      ? `Rekor Baru untuk ${activeAvatarMeta.name}!`
                      : solvedCount >= 5
                        ? 'Hebat! Pikiranmu Makin Lincah!'
                        : 'Waktu Habis dengan Santai!'}
                  </h1>

                  <p className="mt-1 text-xs font-bold text-[#5B6B84] tabular-nums sm:text-sm">
                    {duration} detik · {activeModeOption.label} · Level {activeLevelOption.label}
                  </p>

                  {/* 3 Clean Tabular Summary Metrics */}
                  <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-4 tabular-nums">
                    <div>
                      <p className="text-[11px] font-extrabold text-[#5B6B84]">Soal Benar</p>
                      <p className="mt-0.5 text-2xl font-black text-[#3B66F5] sm:text-3xl">
                        {solvedCount}
                      </p>
                    </div>
                    <div className="border-x border-[#DCE6FA] px-2">
                      <p className="text-[11px] font-extrabold text-[#5B6B84]">Beruntun</p>
                      <p className="mt-0.5 text-2xl font-black text-[#15803D] sm:text-3xl">
                        {bestStreak}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold text-[#5B6B84]">Rata-rata</p>
                      <p className="mt-0.5 text-lg font-black text-[#9A6316] sm:text-xl leading-8 sm:leading-9">
                        {averageSecondsPerQuestion ? `${averageSecondsPerQuestion} dtk` : '—'}
                      </p>
                    </div>
                  </div>

                  {isNewBest && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] sm:text-sm">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>Catatan terbaik baru untuk durasi {duration} detik!</span>
                    </p>
                  )}

                  <p className="mt-3 text-xs font-extrabold text-[#15803D] tabular-nums sm:text-sm">
                    +★ {starsEarned} bintang
                    {xpGain ? ` · +${xpGain.xpEarned} XP untuk Lala` : ''} ditambahkan ke profil{' '}
                    {activeAvatarMeta.name}
                  </p>

                  {xpGain?.leveledUp && (
                    <div className="mt-3.5 flex w-full max-w-md flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-4 py-3 text-left">
                      <p className="text-xs font-extrabold text-[#1E3A8A] sm:text-sm">
                        🎆 Hore! Lala naik ke Level {xpGain.newLevel}!
                      </p>
                      <AppLink
                        to="/"
                        onClick={() => {
                          try {
                            window.sessionStorage.setItem('scroll-to-lala-xp', '1');
                          } catch {
                            // Ignore storage errors
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center rounded-xl bg-[#3B66F5] px-3 py-1 text-xs font-extrabold text-white transition-colors hover:bg-[#2B54DC] whitespace-nowrap"
                      >
                        Lihat kembang api →
                      </AppLink>
                    </div>
                  )}

                  <NewIslandUnlockBanner
                    completedSessionsCount={activeProfile.completedSessionsCount}
                  />

                  {/* Finish Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartChallenge}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap sm:text-base"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Main Lagi →</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPhase('setup');
                        setLalaExpression('idle');
                        setLalaBubble('Yuk pilih durasi atau jenis hitungan lainnya!');
                      }}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#D7E2F0] bg-white px-5 py-3 text-sm font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] cursor-pointer whitespace-nowrap"
                    >
                      Ubah durasi
                    </button>

                    <AppLink
                      to="/"
                      className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#D7E2F0] bg-white px-5 py-3 text-sm font-extrabold text-[#5B6B84] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
                    >
                      ← Beranda
                    </AppLink>
                  </div>
                </section>
              )}
            </div>

            {/* Rekor Terbaik per Durasi */}
            <section
              aria-labelledby="tc-records-heading"
              className="rounded-3xl border border-[#C9D8F6] bg-[#F3F7FF] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4.5 w-4.5 text-[#3B66F5]" aria-hidden="true" />
                  <h2
                    id="tc-records-heading"
                    className="text-sm font-extrabold text-[#1E2B48] sm:text-base"
                  >
                    Rekor Santai · {activeAvatarMeta.name}
                  </h2>
                </div>
                <span className="text-xs font-extrabold text-[#3B66F5] tabular-nums">
                  {stats.totalRuns} sesi selesai · {stats.totalSolved} soal terjawab
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-3 tabular-nums">
                {TIME_CHALLENGE_DURATION_OPTIONS.map((opt) => {
                  const best = stats.bestScoreByDuration[opt.seconds] ?? 0;
                  return (
                    <div
                      key={opt.seconds}
                      className="flex flex-col items-center rounded-2xl border border-[#DCE6FA] bg-white p-3.5 text-center shadow-2xs"
                    >
                      <span className="text-xs font-extrabold text-[#5B6B84]">
                        {opt.emoji} {opt.label}
                      </span>
                      <p className="mt-1.5 text-2xl font-black text-[#1E2B48]">{best}</p>
                      <span className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                        {best > 0 ? 'soal terbaik' : 'belum dicoba'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Lala Mascot & Calm Encouragement */}
          <aside className="flex flex-col items-center gap-3.5 lg:col-span-4 lg:sticky lg:top-6">
            <div className="w-full rounded-2xl border border-[#D7E2F0] bg-white px-4 py-3.5 text-center shadow-xs">
              <p className="text-xs font-bold leading-relaxed text-[#1E2B48] sm:text-sm">
                “{lalaBubble}”
              </p>
            </div>

            <div className="py-1">
              <LalaMascot expression={lalaExpression} celebrateKey={starBurstKey} size={184} />
            </div>

            <div className="w-full rounded-2xl border border-[#C9D8F6] bg-[#F3F7FF] px-4 py-3 text-center">
              <p className="text-xs font-extrabold text-[#1E2B48]">
                Beruntun Terpanjang · {activeAvatarMeta.name}
              </p>
              <p className="mt-1 text-lg font-black text-[#3B66F5] tabular-nums">
                {stats.bestStreak} soal berturut-turut
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#5B6B84]">
                Salah pilih tidak mengurangi waktu. Tetap nikmati prosesnya!
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
