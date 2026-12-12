import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AmbientSoundPill } from '../components/AmbientSoundPill';
import { AnswerStarBurst } from '../components/AnswerStarBurst';
import { AvatarPortrait } from '../components/AvatarPortrait';
import { ColorThemePill } from '../components/ColorThemePill';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { LalaBerbicaraBar } from '../components/LalaBerbicaraBar';
import { LalaExplanationCard } from '../components/LalaExplanationCard';
import { LalaMascot } from '../components/LalaMascot';
import { LalaSoundtrackPill } from '../components/LalaSoundtrackPill';
import { NewHighScoreBanner } from '../components/NewHighScoreBanner';
import { NewIslandUnlockBanner } from '../components/NewIslandUnlockBanner';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import {
  calculateKilatQuestionPoints,
  calculateKilatTimeBonus,
  getKilatTargetOption,
  KILAT_OPERATION_META,
  KILAT_TARGET_OPTIONS,
  KILAT_TOTAL_QUESTIONS,
  LALA_KILAT_CHEERS,
} from '../constants/kilat';
import { useProgress } from '../context/ProgressContext';
import { AppLink, useRouter } from '../context/RouterContext';
import { generateKilatDeck } from '../lib/kilatGenerator';
import { audioManager } from '../utils/audioManager';
import type {
  KilatQuestion,
  KilatTargetSeconds,
  LalaExpression,
  OperationCategory,
  OperationTimeRecordResult,
  SessionXpGainResult,
} from '../types/app';

type KilatPhase = 'setup' | 'playing' | 'finished';

const CHOICE_PALETTES = [
  'border-2 border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_5px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  'border-2 border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412] shadow-[0_5px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  'border-2 border-[#86EFAC] bg-[#ECFDF5] text-[#14532D] shadow-[0_5px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
] as const;

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function buildSpokenText(question: KilatQuestion): string {
  const opWord =
    question.operation === 'tambah'
      ? 'tambah'
      : question.operation === 'kurang'
        ? 'kurang'
        : question.operation === 'kali'
          ? 'dikali'
          : 'dibagi';
  return `${question.left} ${opWord} ${question.right} sama dengan berapa?`;
}

export function ModeKilatPage() {
  const { navigate } = useRouter();
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    updateCompanionSettings,
    recordOperationResult,
    recordOperationTimeRecord,
    recordLearningLog,
    recordKilatResult,
  } = useProgress();

  const { companionSettings } = activeProfile;
  const kilatStats = activeProfile.kilatStats ?? {
    totalRuns: 0,
    bestScore: 0,
    fastestClearSeconds: null,
    targetClears: 0,
  };

  const [targetSeconds, setTargetSeconds] = useState<KilatTargetSeconds>(60);
  const [phase, setPhase] = useState<KilatPhase>('setup');

  useSoundtrackIntensity(
    targetSeconds === 45 ? 'tangkas' : targetSeconds === 60 ? 'seru' : 'santai'
  );
  const [deck, setDeck] = useState<KilatQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [justAnsweredCorrect, setJustAnsweredCorrect] = useState(false);

  const [remainingMs, setRemainingMs] = useState<number>(60 * 1000);
  const [isPaused, setIsPaused] = useState(false);

  const [questionPoints, setQuestionPoints] = useState(0);
  const [lastPointsGain, setLastPointsGain] = useState<number | null>(null);
  const [solvedCount, setSolvedCount] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  // Summary state
  const [finalScore, setFinalScore] = useState(0);
  const [finalTimeBonus, setFinalTimeBonus] = useState(0);
  const [finalElapsedSec, setFinalElapsedSec] = useState(0);
  const [beatTargetTime, setBeatTargetTime] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [xpGain, setXpGain] = useState<SessionXpGainResult | null>(null);
  const [isNewBestScore, setIsNewBestScore] = useState(false);
  const [isNewFastest, setIsNewFastest] = useState(false);
  const [timeRecordResult, setTimeRecordResult] =
    useState<OperationTimeRecordResult | null>(null);

  const [lalaExpression, setLalaExpression] = useState<LalaExpression>('idle');
  const [lalaBubble, setLalaBubble] = useState(
    'Siap menaklukkan 10 soal acak tambah, kurang, kali, dan bagi dalam target waktu?'
  );
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  // Accurate timer & race-free refs
  const timerIntervalRef = useRef<number | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const endTimestampRef = useRef<number>(0);
  const remainingMsRef = useRef<number>(60 * 1000);
  const questionStartRemainingMsRef = useRef<number>(60 * 1000);
  const opPaceRef = useRef<Record<OperationCategory, { totalSeconds: number; count: number }>>({
    tambah: { totalSeconds: 0, count: 0 },
    kurang: { totalSeconds: 0, count: 0 },
    kali: { totalSeconds: 0, count: 0 },
    bagi: { totalSeconds: 0, count: 0 },
  });
  const targetSecondsRef = useRef<KilatTargetSeconds>(60);
  const questionPointsRef = useRef<number>(0);
  const solvedCountRef = useRef<number>(0);
  const currentStreakRef = useRef<number>(0);
  const bestStreakRef = useRef<number>(0);
  const hadMistakeRef = useRef<boolean>(false);
  const loggedAttemptRef = useRef<boolean>(false);
  const finishedGuardRef = useRef<boolean>(false);

  const currentQuestion = deck[currentIndex] ?? null;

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

  // Reset cleanly on avatar switch
  const prevAvatarRef = useRef(activeAvatarId);
  useEffect(() => {
    if (prevAvatarRef.current !== activeAvatarId) {
      prevAvatarRef.current = activeAvatarId;
      clearTimers();
      audioManager.stopVoicePlayback();
      setPhase('setup');
      setIsPaused(false);
      setJustAnsweredCorrect(false);
      setLalaExpression('idle');
      setLalaBubble(
        `Hai ${activeAvatarMeta.name}! Pilih target waktu lalu selesaikan 10 soal acak untuk skor tertinggi!`
      );
    }
  }, [activeAvatarId, activeAvatarMeta.name, clearTimers]);

  const finishRun = useCallback(
    (completedAllTen: boolean, remainingAtFinishMs: number) => {
      if (finishedGuardRef.current) return;
      finishedGuardRef.current = true;
      clearTimers();
      audioManager.stopVoicePlayback();
      setIsPaused(false);

      const safeRemainingMs = Math.max(0, remainingAtFinishMs);
      const targetSec = targetSecondsRef.current;
      const elapsedSec =
        Math.round(((targetSec * 1000 - safeRemainingMs) / 1000) * 10) / 10;
      const clearedInTime = completedAllTen && safeRemainingMs > 0;
      const remainingWholeSec = Math.ceil(safeRemainingMs / 1000);
      const timeBonus = clearedInTime
        ? calculateKilatTimeBonus(remainingWholeSec, targetSec)
        : 0;
      const totalScore = questionPointsRef.current + timeBonus;
      const finalSolved = solvedCountRef.current;

      setRemainingMs(safeRemainingMs);
      remainingMsRef.current = safeRemainingMs;
      setFinalTimeBonus(timeBonus);
      setFinalScore(totalScore);
      setFinalElapsedSec(Math.max(1, elapsedSec));
      setBeatTargetTime(clearedInTime);
      setPhase('finished');

      const result = recordKilatResult({
        score: totalScore,
        correctCount: finalSolved,
        elapsedSeconds: Math.max(1, elapsedSec),
        beatTargetTime: clearedInTime,
        isPerfectSession: clearedInTime && !hadMistakeRef.current && finalSolved === KILAT_TOTAL_QUESTIONS,
      });

      setStarsEarned(result.starsEarned);
      setXpGain(result.xpGain);
      setIsNewBestScore(result.isNewBestScore);
      setIsNewFastest(result.isNewFastest);

      const categoryResults: OperationTimeRecordResult[] = [];
      for (const op of ['tambah', 'kurang', 'kali', 'bagi'] as const) {
        const bucket = opPaceRef.current[op];
        if (bucket.count >= 2 && bucket.totalSeconds > 0) {
          categoryResults.push(
            recordOperationTimeRecord({
              operation: op,
              elapsedSeconds: bucket.totalSeconds,
              questionCount: bucket.count,
              mode: 'mode-kilat',
            })
          );
        }
      }
      const newBestRecord = categoryResults.find((item) => item.isNewPersonalBest) ?? null;
      const featuredRecord =
        newBestRecord ??
        categoryResults.sort(
          (a, b) => a.record.avgSecondsPerQuestion - b.record.avgSecondsPerQuestion
        )[0] ??
        null;
      setTimeRecordResult(featuredRecord);

      if (clearedInTime || result.isNewBestScore || finalSolved >= 6) {
        setConfettiKey((k) => k + 1);
      }

      if (result.isNewBestScore) {
        setLalaExpression('celebrate');
        setLalaBubble(
          `Wuuush! Rekor skor tertinggi baru ${totalScore} poin! Luar biasa, ${activeAvatarMeta.name}!`
        );
        audioManager.playSessionCompleteFanfare();
      } else if (clearedInTime) {
        setLalaExpression('celebrate');
        setLalaBubble(
          `Target waktu tercapai! Semua 10 soal selesai dalam ${Math.max(1, elapsedSec)} detik dengan skor ${totalScore} poin!`
        );
        audioManager.playSessionCompleteFanfare();
      } else if (finalSolved >= 5) {
        setLalaExpression('celebrate');
        setLalaBubble(
          `Waktu target habis, tapi kamu sudah menjawab ${finalSolved} dari 10 soal dengan skor ${totalScore} poin! Yuk coba lagi!`
        );
        audioManager.playCorrectChime();
      } else {
        setLalaExpression('encourage');
        setLalaBubble(
          `Pemanasan yang seru! Kamu berhasil meraih ${totalScore} poin. Boleh pilih target waktu 90 detik supaya makin nyaman!`
        );
        audioManager.playCorrectChime();
      }
    },
    [activeAvatarMeta.name, clearTimers, recordKilatResult, recordOperationTimeRecord]
  );

  const startCountdownLoop = useCallback(
    (initialRemainingMs: number) => {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
      }
      endTimestampRef.current = Date.now() + initialRemainingMs;
      timerIntervalRef.current = window.setInterval(() => {
        const left = Math.max(0, endTimestampRef.current - Date.now());
        remainingMsRef.current = left;
        setRemainingMs(left);
        if (left <= 0) {
          finishRun(false, 0);
        }
      }, 100);
    },
    [finishRun]
  );

  const startKilatRun = useCallback(
    (selectedTarget: KilatTargetSeconds = targetSeconds) => {
      clearTimers();
      audioManager.stopVoicePlayback();

      const newDeck = generateKilatDeck(companionSettings.maxNumber);
      const initialMs = selectedTarget * 1000;

      targetSecondsRef.current = selectedTarget;
      remainingMsRef.current = initialMs;
      questionStartRemainingMsRef.current = initialMs;
      opPaceRef.current = {
        tambah: { totalSeconds: 0, count: 0 },
        kurang: { totalSeconds: 0, count: 0 },
        kali: { totalSeconds: 0, count: 0 },
        bagi: { totalSeconds: 0, count: 0 },
      };
      questionPointsRef.current = 0;
      solvedCountRef.current = 0;
      currentStreakRef.current = 0;
      bestStreakRef.current = 0;
      hadMistakeRef.current = false;
      loggedAttemptRef.current = false;
      finishedGuardRef.current = false;

      setTargetSeconds(selectedTarget);
      setDeck(newDeck);
      setCurrentIndex(0);
      setWrongChoices([]);
      setJustAnsweredCorrect(false);
      setRemainingMs(initialMs);
      setIsPaused(false);
      setQuestionPoints(0);
      setLastPointsGain(null);
      setSolvedCount(0);
      setCurrentStreak(0);
      setBestStreak(0);
      setFinalScore(0);
      setFinalTimeBonus(0);
      setFinalElapsedSec(0);
      setBeatTargetTime(false);
      setXpGain(null);
      setIsNewBestScore(false);
      setIsNewFastest(false);
      setTimeRecordResult(null);
      setStarBurstKey(0);
      setPhase('playing');
      setLalaExpression('idle');
      setLalaBubble(
        `Mulai! Selesaikan 10 soal acak (+ − × ÷) dalam ${selectedTarget} detik. Semangat ${activeAvatarMeta.name}!`
      );

      startCountdownLoop(initialMs);
    },
    [
      activeAvatarMeta.name,
      clearTimers,
      companionSettings.maxNumber,
      startCountdownLoop,
      targetSeconds,
    ]
  );

  const handleTogglePause = () => {
    if (phase !== 'playing') return;
    if (isPaused) {
      setIsPaused(false);
      startCountdownLoop(remainingMsRef.current);
      setLalaBubble('Lanjut lagi! Kamu pasti bisa!');
    } else {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      const left = Math.max(0, endTimestampRef.current - Date.now());
      remainingMsRef.current = left;
      setRemainingMs(left);
      setIsPaused(true);
      setLalaBubble('Waktu dijeda sebentar. Tarik napas dulu, lalu tekan Lanjut saat siap!');
    }
  };

  const handleSelectAnswer = useCallback(
    (choice: number, choiceIdx: number) => {
      if (
        phase !== 'playing' ||
        isPaused ||
        justAnsweredCorrect ||
        !currentQuestion ||
        finishedGuardRef.current
      ) {
        return;
      }
      if (wrongChoices.includes(choice)) return;

      audioManager.playAnswerPop(choiceIdx, { fromClickFallback: true });
      audioManager.stopVoicePlayback();

      const isCorrect = choice === currentQuestion.answer;
      const equationStr = `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ?`;

      if (isCorrect) {
        const firstTry = wrongChoices.length === 0;
        const nextStreak = firstTry ? currentStreakRef.current + 1 : 0;
        const nextBestStreak = Math.max(bestStreakRef.current, nextStreak);
        const earnedPts = calculateKilatQuestionPoints({ firstTry, nextStreak });
        const nextTotalPoints = questionPointsRef.current + earnedPts;
        const nextSolved = solvedCountRef.current + 1;

        currentStreakRef.current = nextStreak;
        bestStreakRef.current = nextBestStreak;
        questionPointsRef.current = nextTotalPoints;
        solvedCountRef.current = nextSolved;

        setCurrentStreak(nextStreak);
        setBestStreak(nextBestStreak);
        setQuestionPoints(nextTotalPoints);
        setLastPointsGain(earnedPts);
        setSolvedCount(nextSolved);
        setJustAnsweredCorrect(true);
        setStarBurstKey((k) => k + 1);

        const nowRemainingMs = Math.max(0, endTimestampRef.current - Date.now());
        const questionElapsedSec = Math.max(
          0.2,
          (questionStartRemainingMsRef.current - nowRemainingMs) / 1000
        );
        const opBucket = opPaceRef.current[currentQuestion.operation];
        opBucket.totalSeconds += questionElapsedSec;
        opBucket.count += 1;

        recordOperationResult(currentQuestion.operation, firstTry, true);
        if (!loggedAttemptRef.current) {
          loggedAttemptRef.current = true;
          recordLearningLog({
            equation: equationStr,
            operation: currentQuestion.operation,
            mode: 'mode-kilat',
            selectedAnswer: choice,
            correctAnswer: currentQuestion.answer,
            isCorrect: true,
          });
        }

        const cheer = LALA_KILAT_CHEERS[currentIndex % LALA_KILAT_CHEERS.length];
        setLalaExpression('celebrate');
        setLalaBubble(`${cheer} +${earnedPts} poin!`);
        audioManager.playCorrectChime();

        const isLastQuestion = currentIndex + 1 >= deck.length;
        if (isLastQuestion) {
          // Freeze remaining clock immediately on the 10th correct answer!
          const snapshotRemaining = nowRemainingMs;
          if (timerIntervalRef.current !== null) {
            window.clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
          remainingMsRef.current = snapshotRemaining;
          setRemainingMs(snapshotRemaining);

          advanceTimeoutRef.current = window.setTimeout(() => {
            finishRun(true, snapshotRemaining);
          }, 560);
        } else {
          advanceTimeoutRef.current = window.setTimeout(() => {
            if (finishedGuardRef.current) return;
            questionStartRemainingMsRef.current = remainingMsRef.current;
            setCurrentIndex((prev) => prev + 1);
            setWrongChoices([]);
            setJustAnsweredCorrect(false);
            setLastPointsGain(null);
            loggedAttemptRef.current = false;
            setLalaExpression('idle');
          }, 480);
        }
      } else {
        hadMistakeRef.current = true;
        currentStreakRef.current = 0;
        setCurrentStreak(0);
        setWrongChoices((prev) => [...prev, choice]);

        if (!loggedAttemptRef.current) {
          loggedAttemptRef.current = true;
          recordLearningLog({
            equation: equationStr,
            operation: currentQuestion.operation,
            mode: 'mode-kilat',
            selectedAnswer: choice,
            correctAnswer: currentQuestion.answer,
            isCorrect: false,
          });
        }

        setLalaExpression('encourage');
        setLalaBubble('Hampir! Ayo cepat pilih angka lainnya, kamu pasti bisa!');
        audioManager.playGentleNudge();
      }
    },
    [
      currentIndex,
      currentQuestion,
      deck.length,
      finishRun,
      isPaused,
      justAnsweredCorrect,
      phase,
      recordLearningLog,
      recordOperationResult,
      wrongChoices,
    ]
  );

  // Keyboard shortcuts 1/2/3 during active play
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (phase !== 'playing' || isPaused || justAnsweredCorrect || !currentQuestion) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const idx: 0 | 1 | 2 | null =
        event.key === '1' ? 0 : event.key === '2' ? 1 : event.key === '3' ? 2 : null;
      if (idx !== null) {
        event.preventDefault();
        audioManager.playAnswerPop(idx);
        handleSelectAnswer(currentQuestion.choices[idx], idx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, handleSelectAnswer, isPaused, justAnsweredCorrect, phase]);

  const handleOpenLalaProfile = () => {
    try {
      window.sessionStorage.setItem('scroll-to-lala-xp', '1');
    } catch {
      // Ignore storage access errors
    }
    navigate('/');
  };

  const activeTargetOption = getKilatTargetOption(targetSeconds);
  const timerPercent = Math.max(
    0,
    Math.min(100, Math.round((remainingMs / (targetSeconds * 1000)) * 100))
  );
  const isLowTime = remainingMs > 0 && remainingMs <= 10000;

  return (
    <div className="flex min-h-screen flex-col">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Top Navigation Bar */}
      <header className="w-full pt-4 pb-2">
        <div className="mx-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6">
          <AppLink
            to="/"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[14px] border border-[#DCE6FA] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E2B48] shadow-2xs transition-colors hover:bg-[#F3F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
            <span>Beranda</span>
          </AppLink>

          <div className="flex items-center gap-2">
            <ColorThemePill compact />
            <LalaSoundtrackPill compact />
            <AmbientSoundPill compact />
            <FullscreenTogglePill compact />
            <ThemeTogglePill compact />

            <button
              type="button"
              onClick={() =>
                updateCompanionSettings({ soundEnabled: !companionSettings.soundEnabled })
              }
              aria-label={
                companionSettings.soundEnabled ? 'Matikan efek suara' : 'Aktifkan efek suara'
              }
              title={companionSettings.soundEnabled ? 'Suara aktif' : 'Suara mati'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-[#DCE6FA] bg-white text-[#3B66F5] shadow-2xs transition-colors hover:bg-[#F3F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
            >
              {companionSettings.soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              )}
            </button>

            <div
              aria-label={`Total bintang ${activeAvatarMeta.name}: ${activeProfile.totalStars}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[14px] border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1.5 text-sm font-extrabold text-[#8A5E14] shadow-2xs tabular-nums whitespace-nowrap"
            >
              <span aria-hidden="true" className="text-[#B88218]">
                ★
              </span>
              <span>{activeProfile.totalStars}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[820px] flex-1 flex-col gap-5 px-4 pt-3 pb-10 sm:px-6 sm:pt-4">
        {/* Heading */}
        <section className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#15803D]">
              <span>10 SOAL ACAK SEMUA KATEGORI ·</span>
              <AvatarPortrait
                avatarId={activeAvatarId}
                equipped={activeProfile.avatarWardrobe?.equipped}
                size="xs"
              />
              <span>{activeAvatarMeta.name}</span>
            </div>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-[#1E2B48] sm:text-[1.85rem]">
              <Zap className="h-6 w-6 shrink-0 text-[#15803D]" aria-hidden="true" />
              <span>Mode Kilat</span>
            </h1>
          </div>

          {kilatStats.bestScore > 0 && (
            <p className="text-xs font-extrabold text-[#166534] tabular-nums">
              <span>Skor tertinggi: {kilatStats.bestScore} poin</span>
              {kilatStats.fastestClearSeconds !== null && (
                <>
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <span>Tercepat: {kilatStats.fastestClearSeconds} dtk</span>
                </>
              )}
            </p>
          )}
        </section>

        {/* Lala Companion Strip */}
        <section
          aria-live="polite"
          className="flex items-center gap-3.5 rounded-[22px] border border-[#DCE6FA] bg-white px-4 py-3 shadow-2xs sm:gap-4 sm:px-5 sm:py-3.5"
        >
          <div className="shrink-0">
            <LalaMascot expression={lalaExpression} celebrateKey={starBurstKey} size={74} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#15803D]">Lala · Pemandu Kilat</p>
            <p className="mt-0.5 text-sm font-bold leading-snug text-[#1E2B48] sm:text-[15px]">
              {lalaBubble}
            </p>
          </div>
        </section>

        {/* PHASE 1: SETUP */}
        {phase === 'setup' && (
          <section
            aria-labelledby="kilat-setup-heading"
            className="rounded-[26px] border border-[#BBE7CE] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-7"
          >
            <h2
              id="kilat-setup-heading"
              className="text-lg font-black text-[#1E2B48] sm:text-xl"
            >
              Pilih Target Waktu untuk 10 Soal Acak
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#5B6B84]">
              Setiap sesi berisi 10 soal acak dari keempat kategori: Tambah (+), Kurang (−), Kali
              (×), dan Bagi (÷). Semakin cepat selesai dalam target waktu, semakin besar bonus
              skormu!
            </p>

            {/* Target Time Selector */}
            <div
              role="radiogroup"
              aria-label="Pilih target waktu Mode Kilat"
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              {KILAT_TARGET_OPTIONS.map((opt) => {
                const selected = targetSeconds === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTargetSeconds(opt.seconds)}
                    className={`flex min-h-[96px] flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer ${
                      selected
                        ? 'border-[#15803D] bg-[#EFFAF3] shadow-[0_4px_0_0_#BBE7CE]'
                        : 'border-[#DCE6FA] bg-[#F8FBFF] hover:border-[#BBE7CE] hover:bg-[#EFFAF3]/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-base font-black text-[#1E2B48] tabular-nums">
                        <Clock className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                        <span>{opt.label}</span>
                      </span>
                      {selected && (
                        <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#5B6B84]">{opt.subtitle}</p>
                    <p className="mt-1.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                      Bonus sisa waktu: +{opt.timeBonusPerSec} poin/dtk
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Personal Best Summary Strip */}
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F3F7FF] p-3.5 text-center tabular-nums">
              <div>
                <p className="text-[11px] font-bold text-[#5B6B84]">Skor tertinggi</p>
                <p className="mt-0.5 text-lg font-black text-[#1E2B48]">
                  {kilatStats.bestScore}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#5B6B84]">Rekor tercepat</p>
                <p className="mt-0.5 text-lg font-black text-[#15803D]">
                  {kilatStats.fastestClearSeconds !== null
                    ? `${kilatStats.fastestClearSeconds} dtk`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#5B6B84]">Target tercapai</p>
                <p className="mt-0.5 text-lg font-black text-[#9A6316]">
                  {kilatStats.targetClears}×
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-xs font-semibold text-[#5B6B84]">
                Skor: +100 poin per soal tepat · bonus beruntun hingga +100 · bonus sisa waktu.
              </p>

              <button
                type="button"
                onClick={() => startKilatRun(targetSeconds)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-[16px] bg-[#15803D] px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_0_#14532D] transition-all hover:bg-[#166534] active:translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>Mulai 10 Soal Kilat →</span>
              </button>
            </div>
          </section>
        )}

        {/* PHASE 2: PLAYING */}
        {phase === 'playing' && currentQuestion && (
          <section
            aria-label={`Soal ${currentIndex + 1} dari ${KILAT_TOTAL_QUESTIONS}`}
            className="rounded-[26px] border border-[#DCE6FA] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-7"
          >
            {/* Top Live HUD: Question Progress, Countdown Timer, Live Score */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-extrabold text-[#1E2B48] tabular-nums sm:text-sm">
                <span>
                  Soal {currentIndex + 1}/{KILAT_TOTAL_QUESTIONS}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[#9A6316]">
                  <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{questionPoints} poin</span>
                </span>
                {currentStreak >= 2 && (
                  <>
                    <span aria-hidden="true" className="text-[#CBD5E1]">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#15803D]">
                      <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Beruntun {currentStreak}×</span>
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div
                  aria-label={`Sisa waktu target: ${formatClock(remainingMs)}`}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-black tabular-nums ${
                    isLowTime
                      ? 'border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412]'
                      : 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D]'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formatClock(remainingMs)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE6FA] bg-[#F8FBFF] px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EEF4FD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                      <span>Lanjut</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#5B6B84]" aria-hidden="true" />
                      <span>Jeda</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Target Time Progress Bar */}
            <div
              role="progressbar"
              aria-label="Sisa waktu target Mode Kilat"
              aria-valuenow={Math.ceil(remainingMs / 1000)}
              aria-valuemin={0}
              aria-valuemax={targetSeconds}
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF4FD]"
            >
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  isLowTime ? 'bg-[#EA580C]' : 'bg-[#15803D]'
                }`}
                style={{ width: `${timerPercent}%` }}
              />
            </div>

            {/* 10-Question Step Strip */}
            <div
              aria-label={`Progres ${solvedCount} dari ${KILAT_TOTAL_QUESTIONS} soal selesai`}
              className="mt-3 grid grid-cols-10 gap-1.5"
            >
              {deck.map((q, idx) => {
                const isDone = idx < currentIndex || (idx === currentIndex && justAnsweredCorrect);
                const isCurrent = idx === currentIndex && !justAnsweredCorrect;
                return (
                  <div
                    key={q.id}
                    className={`h-2 rounded-full transition-colors ${
                      isDone
                        ? 'bg-[#15803D]'
                        : isCurrent
                          ? 'bg-[#3B66F5]'
                          : 'bg-[#DCE6FA]'
                    }`}
                  />
                );
              })}
            </div>

            {isPaused ? (
              /* Calm Pause Overlay Card */
              <div className="mt-6 rounded-[22px] border border-[#DCE6FA] bg-[#F3F7FF] px-6 py-10 text-center">
                <p className="text-lg font-black text-[#1E2B48]">Waktu Dijeda Sebentar</p>
                <p className="mt-1.5 text-sm font-semibold text-[#5B6B84]">
                  Soal disimpan dengan aman. Tekan tombol Lanjut kapan pun kamu siap melanjutkan.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[14px] bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#166534] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Lanjutkan Mode Kilat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setIsPaused(false);
                      setPhase('setup');
                    }}
                    className="inline-flex min-h-[44px] items-center rounded-[14px] border border-[#DCE6FA] bg-white px-4 py-2.5 text-sm font-extrabold text-[#5B6B84] hover:text-[#1E2B48] cursor-pointer whitespace-nowrap"
                  >
                    Ganti Target Waktu
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Focal Equation Box */}
                <div className="mt-5 rounded-[22px] border border-[#BBE7CE] bg-[#EFFAF3] px-4 py-6 text-center sm:px-6 sm:py-8">
                  <p className="text-xs font-extrabold text-[#15803D] tabular-nums">
                    Kategori: {KILAT_OPERATION_META[currentQuestion.operation].label} (
                    {currentQuestion.operatorSymbol})
                    {lastPointsGain !== null && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">
                          ·
                        </span>
                        <span className="text-[#9A6316]">+{lastPointsGain} poin!</span>
                      </>
                    )}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:gap-4 sm:text-5xl">
                    <span>{currentQuestion.left}</span>
                    <span className="text-[#15803D]">{currentQuestion.operatorSymbol}</span>
                    <span>{currentQuestion.right}</span>
                    <span className="text-[#5B6B84]">=</span>
                    <span
                      className={`inline-flex min-w-[74px] items-center justify-center rounded-2xl border-2 px-3.5 py-1 transition-colors ${
                        justAnsweredCorrect
                          ? 'border-[#15803D] bg-white text-[#15803D]'
                          : 'border-[#BBE7CE] bg-white text-[#1E2B48]'
                      }`}
                    >
                      {justAnsweredCorrect ? currentQuestion.answer : '?'}
                    </span>
                  </div>

                  <LalaBerbicaraBar
                    questionId={currentQuestion.id}
                    accent="mint"
                    canAutoRead={!isPaused && !justAnsweredCorrect}
                    spokenText={buildSpokenText(currentQuestion)}
                    directMath={{
                      left: currentQuestion.left,
                      operator: currentQuestion.speechOperator,
                      right: currentQuestion.right,
                      endingPhrase: 'sama-dengan-berapa',
                      fallbackText: buildSpokenText(currentQuestion),
                    }}
                  />
                </div>

                {/* 3 Large Answer Choice Buttons */}
                <div
                  role="group"
                  aria-label="Pilihan jawaban Mode Kilat"
                  className="mt-5 grid grid-cols-3 gap-3 sm:gap-4"
                >
                  {currentQuestion.choices.map((choice, idx) => {
                    const isCorrectBtn =
                      justAnsweredCorrect && choice === currentQuestion.answer;
                    const isWrongBtn = wrongChoices.includes(choice);
                    const isDimmed = justAnsweredCorrect && !isCorrectBtn;

                    let btnClasses: string = CHOICE_PALETTES[idx % CHOICE_PALETTES.length];
                    if (isCorrectBtn) {
                      btnClasses =
                        'border-2 border-[#15803D] bg-[#EFFAF3] text-[#14532D] shadow-[0_5px_0_0_#BBE7CE] ring-2 ring-[#86EFAC]/70';
                    } else if (isWrongBtn) {
                      btnClasses =
                        'border-2 border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] opacity-55 shadow-none';
                    } else if (isDimmed) {
                      btnClasses =
                        'border-2 border-[#DCE6FA] bg-[#F8FBFF] text-[#64748B] opacity-50 shadow-none';
                    }

                    return (
                      <button
                        key={`${currentQuestion.id}-opt-${idx}`}
                        type="button"
                        disabled={justAnsweredCorrect || isWrongBtn}
                        onPointerDown={() => {
                          if (!justAnsweredCorrect && !isWrongBtn) {
                            audioManager.playAnswerPop(idx);
                          }
                        }}
                        onClick={() => handleSelectAnswer(choice, idx)}
                        className={`relative flex min-h-[82px] flex-col items-center justify-center rounded-[20px] px-3 py-4 text-3xl font-black tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 sm:min-h-[94px] sm:text-4xl ${
                          !justAnsweredCorrect && !isWrongBtn
                            ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 active:scale-[0.98]'
                            : 'cursor-default'
                        } ${btnClasses}`}
                      >
                        <AnswerStarBurst active={isCorrectBtn} burstKey={starBurstKey} />
                        <span>{choice}</span>
                        {isWrongBtn && (
                          <span className="mt-1 text-[10px] font-extrabold text-[#B45309]">
                            Coba lagi
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tips Singkat & Penjelasan Konsep Lala saat Salah */}
                {!justAnsweredCorrect && wrongChoices.length > 0 && (
                  <div className="mt-4">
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
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* PHASE 3: FINISHED SUMMARY */}
        {phase === 'finished' && (
          <section
            aria-labelledby="kilat-finish-heading"
            className="rounded-[26px] border border-[#BBE7CE] bg-white p-6 text-center shadow-[0_6px_0_0_#D8E4FA] sm:p-8"
          >
            <div className="mx-auto flex justify-center">
              <LalaMascot
                expression={beatTargetTime || solvedCount >= 5 ? 'celebrate' : 'encourage'}
                size={138}
              />
            </div>

            <p
              className={`mt-3 text-xs font-extrabold uppercase tracking-[0.12em] ${
                beatTargetTime ? 'text-[#15803D]' : 'text-[#9A6316]'
              }`}
            >
              {beatTargetTime
                ? `Target ${activeTargetOption.label} Tercapai!`
                : `Waktu ${activeTargetOption.label} Selesai`}
            </p>

            <h2
              id="kilat-finish-heading"
              className="mt-1 text-2xl font-black text-[#1E2B48] sm:text-3xl"
            >
              Skor Akhir: <span className="tabular-nums text-[#15803D]">{finalScore}</span> poin
            </h2>

            {(isNewBestScore || isNewFastest) && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#9A6316]">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isNewBestScore && isNewFastest
                    ? 'Rekor Skor Tertinggi & Waktu Tercepat Baru!'
                    : isNewBestScore
                      ? 'Rekor Skor Tertinggi Baru!'
                      : 'Rekor Waktu Tercepat Baru!'}
                </span>
              </p>
            )}

            <p className="mt-2 text-xs font-bold text-[#5B6B84] tabular-nums sm:text-sm">
              <span>Poin soal: {questionPoints}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>Bonus sisa waktu: +{finalTimeBonus}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>Waktu: {finalElapsedSec} dtk</span>
            </p>

            {/* Clean Numeric Summary Grid */}
            <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-3 tabular-nums sm:grid-cols-4">
              <div className="rounded-2xl border border-[#DCE6FA] bg-[#F3F7FF] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#5B6B84]">Soal selesai</p>
                <p className="mt-1 text-xl font-black text-[#1E2B48]">
                  {solvedCount}/{KILAT_TOTAL_QUESTIONS}
                </p>
              </div>
              <div className="rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#15803D]">Beruntun terbaik</p>
                <p className="mt-1 text-xl font-black text-[#15803D]">{bestStreak}×</p>
              </div>
              <div className="rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#8A5E14]">Bintang sesi</p>
                <p className="mt-1 text-xl font-black text-[#9A6316]">+{starsEarned} ★</p>
              </div>
              <div className="rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#3B66F5]">XP Lala</p>
                <p className="mt-1 text-xl font-black text-[#3B66F5]">
                  +{xpGain?.xpEarned ?? 0}
                </p>
              </div>
            </div>

            <div className="mx-auto flex flex-col items-center">
              <NewHighScoreBanner result={timeRecordResult} />
              <NewIslandUnlockBanner
                completedSessionsCount={activeProfile.completedSessionsCount}
              />
            </div>

            {xpGain?.leveledUp && (
              <div className="mx-auto mt-5 flex max-w-xl flex-col items-center justify-between gap-3 rounded-2xl border border-[#EDD8AD] bg-[#FCF4E3] px-4 py-3.5 sm:flex-row sm:text-left">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-5 w-5 shrink-0 text-[#9A6316]" aria-hidden="true" />
                  <p className="text-xs font-extrabold text-[#7A4D0E] sm:text-sm">
                    Hore! Lala naik ke Level {xpGain.newLevel}! Lihat perayaan kembang api di
                    profil.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenLalaProfile}
                  className="min-h-[40px] shrink-0 rounded-xl bg-[#9A6316] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#825210] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
                >
                  Lihat Profil Lala →
                </button>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startKilatRun(targetSeconds)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[16px] bg-[#15803D] px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Main Lagi ({targetSeconds} dtk)</span>
              </button>

              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex min-h-[46px] items-center justify-center rounded-[16px] border border-[#DCE6FA] bg-[#F3F7FF] px-5 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#DCE6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
              >
                Ubah Target Waktu
              </button>

              <AppLink
                to="/"
                className="inline-flex min-h-[46px] items-center justify-center rounded-[16px] border border-[#DCE6FA] bg-white px-5 py-2.5 text-sm font-extrabold text-[#5B6B84] transition-colors hover:bg-[#F8FBFF] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap"
              >
                Beranda
              </AppLink>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
