import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { AmbientSoundPill } from '../components/AmbientSoundPill';
import { AnswerStarBurst } from '../components/AnswerStarBurst';
import { AvatarPortrait } from '../components/AvatarPortrait';
import { AvatarSelector } from '../components/AvatarSelector';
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
  DUEL_BADGE_BY_ID,
  DUEL_BADGES,
  DUEL_DIFFICULTY_OPTIONS,
  DUEL_OPERATION_OPTIONS,
  DUEL_TOTAL_QUESTIONS,
  getDuelDifficultyConfig,
} from '../constants/duel';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import { generateDuelSession, rollLalaAiTurn } from '../lib/duelGenerator';
import { audioManager } from '../utils/audioManager';
import type {
  DuelDifficulty,
  DuelOperation,
  DuelQuestion,
  LalaExpression,
  OperationTimeRecordResult,
  SessionXpGainResult,
} from '../types/app';

type DuelPhase = 'setup' | 'playing' | 'finished';
type RoundOutcome = 'pending' | 'player' | 'lala';

const CHOICE_PALETTES = [
  'border-2 border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_4px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  'border-2 border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412] shadow-[0_4px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  'border-2 border-[#86EFAC] bg-[#ECFDF5] text-[#14532D] shadow-[0_4px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
] as const;

export function DuelLalaPage() {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    updateCompanionSettings,
    recordOperationResult,
    recordOperationTimeRecord,
    recordLearningLog,
    recordDuelResult,
  } = useProgress();

  const { companionSettings } = activeProfile;

  const [operation, setOperation] = useState<DuelOperation>(() => {
    try {
      const preset = window.sessionStorage.getItem('preset-duel-op');
      if (
        preset === 'tambah' ||
        preset === 'kurang' ||
        preset === 'kali' ||
        preset === 'bagi'
      ) {
        window.sessionStorage.removeItem('preset-duel-op');
        return preset;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'tambah';
  });
  const [difficulty, setDifficulty] = useState<DuelDifficulty>('santai');
  const [phase, setPhase] = useState<DuelPhase>('setup');

  useSoundtrackIntensity(difficulty);

  const [questions, setQuestions] = useState<DuelQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [lalaScore, setLalaScore] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [roundOutcome, setRoundOutcome] = useState<RoundOutcome>('pending');
  const [lalaBubble, setLalaBubble] = useState(
    'Siap beradu cepat 10 soal bersama Lala? Pilih operasinya lalu tekan Mulai Duel!'
  );
  const [lalaExpression, setLalaExpression] = useState<LalaExpression>('idle');

  // Lala AI thinking progress bar (0..100)
  const [lalaThinkPct, setLalaThinkPct] = useState(0);
  const [lalaFumbledThisRound, setLalaFumbledThisRound] = useState(false);

  // Summary state after finishing 10 rounds
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<string[]>([]);
  const [starsEarned, setStarsEarned] = useState(0);
  const [xpGain, setXpGain] = useState<SessionXpGainResult | null>(null);
  const [timeRecordResult, setTimeRecordResult] =
    useState<OperationTimeRecordResult | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [starBurstKey, setStarBurstKey] = useState(0);

  const lalaTimerRef = useRef<number | null>(null);
  const lalaTickRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const playerScoreRef = useRef(0);
  const lalaScoreRef = useRef(0);
  const roundResolvedRef = useRef(false);
  const roundLoggedRef = useRef(false);
  const hadMistakeInDuelRef = useRef(false);
  const duelStartMsRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (lalaTimerRef.current !== null) {
      window.clearTimeout(lalaTimerRef.current);
      lalaTimerRef.current = null;
    }
    if (lalaTickRef.current !== null) {
      window.clearInterval(lalaTickRef.current);
      lalaTickRef.current = null;
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      audioManager.stopAll();
    };
  }, [clearAllTimers]);

  // Reset to setup cleanly if child switches avatar mid-page
  useEffect(() => {
    clearAllTimers();
    audioManager.stopVoicePlayback();
    setPhase('setup');
    setLalaExpression('idle');
    setLalaBubble(
      `Hai ${activeAvatarMeta.name}! Pilih operasi dan kecepatan Lala, lalu ayo adu cepat 10 soal!`
    );
  }, [activeAvatarId, activeAvatarMeta.name, clearAllTimers]);

  const currentQuestion = questions[currentIndex] ?? null;
  const activeOpConfig =
    DUEL_OPERATION_OPTIONS.find((item) => item.id === operation) ?? DUEL_OPERATION_OPTIONS[0];
  const activeDiffConfig = getDuelDifficultyConfig(difficulty);

  const earnedBadgesSet = useMemo(
    () => new Set(activeProfile.duelBadges ?? []),
    [activeProfile.duelBadges]
  );

  const finishMatch = useCallback(
    (finalPlayer: number, finalLala: number) => {
      clearAllTimers();
      setPhase('finished');

      const result = recordDuelResult({
        operation,
        difficulty,
        playerScore: finalPlayer,
        lalaScore: finalLala,
        isPerfectSession: !hadMistakeInDuelRef.current && finalPlayer === DUEL_TOTAL_QUESTIONS,
      });

      setNewlyUnlockedBadges(result.newlyUnlockedBadges);
      setStarsEarned(result.starsEarned);
      setXpGain(result.xpGain);

      if (finalPlayer >= 5 && duelStartMsRef.current !== null) {
        const elapsedSeconds = Math.max(1, (Date.now() - duelStartMsRef.current) / 1000);
        const recordRes = recordOperationTimeRecord({
          operation,
          elapsedSeconds,
          questionCount: DUEL_TOTAL_QUESTIONS,
          mode: 'duel-lala',
        });
        setTimeRecordResult(recordRes);
      } else {
        setTimeRecordResult(null);
      }
      duelStartMsRef.current = null;

      if (finalPlayer > finalLala) {
        setConfettiKey((k) => k + 1);
        setLalaExpression('celebrate');
        setLalaBubble(
          `Wih, hebat sekali ${activeAvatarMeta.name}! Kamu menang ${finalPlayer} lawan ${finalLala}!`
        );
        audioManager.playSessionCompleteFanfare();
      } else if (finalPlayer === finalLala) {
        setConfettiKey((k) => k + 1);
        setLalaExpression('celebrate');
        setLalaBubble(
          `Seri ${finalPlayer} sama! Kecepatanmu seimbang dengan Lala, seru sekali!`
        );
        audioManager.playSessionCompleteFanfare();
      } else {
        setLalaExpression('encourage');
        setLalaBubble(
          `Kali ini Lala unggul tipis (${finalLala}–${finalPlayer}), tapi kamu keren sudah menyelesaikan semua 10 soal!`
        );
        audioManager.playCorrectChime();
      }
    },
    [
      activeAvatarMeta.name,
      clearAllTimers,
      difficulty,
      operation,
      recordDuelResult,
      recordOperationTimeRecord,
    ]
  );

  const scheduleNextRound = useCallback(
    (nextIdx: number, nextPlayerScore: number, nextLalaScore: number, delayMs: number) => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (nextIdx >= DUEL_TOTAL_QUESTIONS) {
          finishMatch(nextPlayerScore, nextLalaScore);
        } else {
          setCurrentIndex(nextIdx);
        }
      }, delayMs);
    },
    [finishMatch]
  );

  // Start Lala's AI thinking timer whenever a new question becomes active during 'playing'
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;

    clearAllTimers();
    roundResolvedRef.current = false;
    roundLoggedRef.current = false;
    setWrongChoices([]);
    setRoundOutcome('pending');
    setLalaThinkPct(0);
    setLalaFumbledThisRound(false);
    setLalaExpression('idle');
    setLalaBubble(
      `Soal ${currentIndex + 1} dari ${DUEL_TOTAL_QUESTIONS}! Ayo lebih cepat dari Lala!`
    );

    const { delayMs, willAnswerCorrectly } = rollLalaAiTurn(difficulty);
    const startTs = Date.now();

    const startThinkPhase = (phaseDelayMs: number, willScore: boolean, isRetryAfterFumble: boolean) => {
      const phaseStart = Date.now();

      lalaTickRef.current = window.setInterval(() => {
        const elapsed = Date.now() - phaseStart;
        const pct = Math.min(100, Math.round((elapsed / phaseDelayMs) * 100));
        setLalaThinkPct(pct);
      }, 60);

      lalaTimerRef.current = window.setTimeout(() => {
        if (lalaTickRef.current !== null) {
          window.clearInterval(lalaTickRef.current);
          lalaTickRef.current = null;
        }
        lalaTimerRef.current = null;

        if (roundResolvedRef.current) return;

        if (!willScore && !isRetryAfterFumble) {
          // Cute Lala hesitation: gives the child an extra 2.6s window!
          setLalaFumbledThisRound(true);
          setLalaThinkPct(18);
          setLalaExpression('encourage');
          setLalaBubble('Hihi, Lala masih menghitung ulang! Kesempatanmu menjawab duluan!');
          startThinkPhase(2600, true, true);
          return;
        }

        // Lala finishes answering first!
        roundResolvedRef.current = true;
        setLalaThinkPct(100);
        setRoundOutcome('lala');
        const updatedLala = lalaScoreRef.current + 1;
        lalaScoreRef.current = updatedLala;
        setLalaScore(updatedLala);
        setLalaExpression('encourage');
        setLalaBubble(
          `Hehe, kali ini Lala duluan! Jawabannya ${currentQuestion.answer}. Yuk siap soal berikutnya!`
        );
        audioManager.playGentleNudge();
        hadMistakeInDuelRef.current = true;
        recordOperationResult(currentQuestion.operation, false, false);
        if (!roundLoggedRef.current) {
          roundLoggedRef.current = true;
          recordLearningLog({
            equation: `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ?`,
            operation: currentQuestion.operation,
            mode: 'duel-lala',
            selectedAnswer: null,
            correctAnswer: currentQuestion.answer,
            isCorrect: false,
          });
        }

        scheduleNextRound(currentIndex + 1, playerScoreRef.current, updatedLala, 1450);
      }, phaseDelayMs);
    };

    // Tiny 80ms frame breathing room before starting Lala's clock
    const initialRemaining = Math.max(1200, delayMs - (Date.now() - startTs));
    startThinkPhase(initialRemaining, willAnswerCorrectly, false);

    return () => {
      clearAllTimers();
    };
  }, [
    phase,
    currentIndex,
    currentQuestion,
    difficulty,
    clearAllTimers,
    recordOperationResult,
    recordLearningLog,
    scheduleNextRound,
  ]);

  const handleStartDuel = () => {
    clearAllTimers();
    audioManager.stopVoicePlayback();
    const generated = generateDuelSession(operation, difficulty, DUEL_TOTAL_QUESTIONS);
    playerScoreRef.current = 0;
    lalaScoreRef.current = 0;
    hadMistakeInDuelRef.current = false;
    duelStartMsRef.current = Date.now();
    setQuestions(generated);
    setCurrentIndex(0);
    setPlayerScore(0);
    setLalaScore(0);
    setWrongChoices([]);
    setRoundOutcome('pending');
    setNewlyUnlockedBadges([]);
    setStarsEarned(0);
    setXpGain(null);
    setTimeRecordResult(null);
    setPhase('playing');
    audioManager.playItemClick(2);
  };

  const handleSelectChoice = (choice: number, choiceIndex = 0) => {
    if (phase !== 'playing' || !currentQuestion || roundResolvedRef.current) return;
    if (wrongChoices.includes(choice)) return;
    audioManager.playAnswerPop(choiceIndex, { fromClickFallback: true });

    const equationLabel = `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ?`;

    if (choice === currentQuestion.answer) {
      roundResolvedRef.current = true;
      clearAllTimers();
      setRoundOutcome('player');

      const updatedPlayer = playerScoreRef.current + 1;
      playerScoreRef.current = updatedPlayer;
      setPlayerScore(updatedPlayer);
      setStarBurstKey((k) => k + 1);
      setLalaExpression('celebrate');

      const fastCheers = [
        `Wuuush! ${activeAvatarMeta.name} lebih cepat dari Lala!`,
        `Keren! Jawaban ${choice} tepat dan kilat!`,
        `Hore! Satu langkah maju untuk ${activeAvatarMeta.name}!`,
      ];
      setLalaBubble(fastCheers[currentIndex % fastCheers.length]);
      audioManager.playCorrectChime();
      recordOperationResult(currentQuestion.operation, wrongChoices.length === 0);
      if (!roundLoggedRef.current) {
        roundLoggedRef.current = true;
        recordLearningLog({
          equation: equationLabel,
          operation: currentQuestion.operation,
          mode: 'duel-lala',
          selectedAnswer: choice,
          correctAnswer: currentQuestion.answer,
          isCorrect: true,
        });
      }

      scheduleNextRound(currentIndex + 1, updatedPlayer, lalaScoreRef.current, 1050);
    } else {
      hadMistakeInDuelRef.current = true;
      if (!roundLoggedRef.current) {
        roundLoggedRef.current = true;
        recordLearningLog({
          equation: equationLabel,
          operation: currentQuestion.operation,
          mode: 'duel-lala',
          selectedAnswer: choice,
          correctAnswer: currentQuestion.answer,
          isCorrect: false,
        });
      }
      setWrongChoices((prev) => [...prev, choice]);
      setLalaExpression('encourage');
      setLalaBubble('Hampir tepat! Coba pilih angka lainnya sebelum Lala selesai!');
      audioManager.playGentleNudge();
    }
  };

  const playerTrackPct = Math.min(100, (playerScore / DUEL_TOTAL_QUESTIONS) * 100);
  const lalaTrackPct = Math.min(100, (lalaScore / DUEL_TOTAL_QUESTIONS) * 100);

  return (
    <div className="flex min-h-screen flex-col">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Top Navigation Bar matching TambahKurangPage & KaliBagiPage */}
      <header className="w-full pt-4 pb-2">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <AppLink
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-2xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 -rotate-6 items-center justify-center rounded-[12px] bg-[#15803D] text-white shadow-sm transition-transform duration-150 group-hover:rotate-0 group-hover:scale-105 sm:h-10 sm:w-10"
              >
                <Swords className="h-4.5 w-4.5" />
              </span>
              <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap sm:text-lg">
                <span className="text-[#1E2B48]">Duel</span>{' '}
                <span className="text-[#15803D]">Lala</span>
              </span>
            </AppLink>

            <AppLink
              to="/"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] shadow-2xs transition-colors hover:border-[#15803D] hover:text-[#15803D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] whitespace-nowrap sm:text-sm"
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
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
                companionSettings.soundEnabled
                  ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D] hover:bg-[#DCFCE7]'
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

        {/* Main 2-Column Split: Duel Arena (Left) + Lala Mascot & Status (Right) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Arena Card */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            <div className="flex flex-col gap-5 rounded-[28px] border border-[#CBEED9] bg-white p-5 shadow-[0_6px_0_0_#D1FAE5] sm:p-7">
              {phase === 'setup' && (
                <section aria-labelledby="duel-setup-heading" className="flex flex-col gap-5">
                  <div>
                    <p className="text-xs font-extrabold text-[#15803D]">
                      Adu Cepat 10 Soal Acak
                    </p>
                    <h1
                      id="duel-setup-heading"
                      className="mt-1 text-2xl font-black tracking-tight text-[#1E2B48] sm:text-[1.75rem]"
                    >
                      Siap Duel Melawan Lala?
                    </h1>
                    <p className="mt-1.5 text-sm font-semibold text-[#5B6B84]">
                      Pilih jenis hitungan dan kecepatan Lala. Jawab lebih cepat dari Lala di 10
                      soal untuk menang dan membuka lencana unik!
                    </p>
                  </div>

                  {/* Step 1: Pilih Operasi (Tambah / Kurang / Kali / Bagi) */}
                  <div>
                    <h2 className="text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                      1. Pilih operasi berhitung
                    </h2>
                    <div
                      role="group"
                      aria-label="Pilih operasi Duel Lala"
                      className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                    >
                      {DUEL_OPERATION_OPTIONS.map((opt) => {
                        const selected = operation === opt.id;
                        const badgeEarned = earnedBadgesSet.has(`duel-${opt.id}`);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setOperation(opt.id);
                              audioManager.playItemClick(0);
                            }}
                            aria-pressed={selected}
                            className={`flex min-h-[94px] flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer ${
                              selected
                                ? 'border-[#15803D] bg-[#EFFAF3] shadow-xs'
                                : 'border-[#D7E2F0] bg-[#F8FBFF] hover:border-[#86EFAC]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl font-black ${opt.accentBg} ${opt.accentText}`}
                            >
                              {opt.symbol}
                            </span>
                            <span className="mt-2 text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                              {opt.label}
                            </span>
                            <span className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
                              {badgeEarned ? '✓ Lencana terbuka' : opt.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Pilih Tingkat Kesulitan / Kecepatan AI Lala */}
                  <div>
                    <h2 className="text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                      2. Pilih kecepatan Lala (tingkat kesulitan)
                    </h2>
                    <div
                      role="group"
                      aria-label="Pilih tingkat kesulitan Lala"
                      className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                    >
                      {DUEL_DIFFICULTY_OPTIONS.map((lvl) => {
                        const selected = difficulty === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() => {
                              setDifficulty(lvl.id);
                              audioManager.playItemClick(1);
                            }}
                            aria-pressed={selected}
                            className={`flex min-h-[84px] flex-col items-start justify-center rounded-2xl border-2 px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer ${
                              selected
                                ? 'border-[#15803D] bg-[#EFFAF3] shadow-xs'
                                : 'border-[#D7E2F0] bg-[#F8FBFF] hover:border-[#86EFAC]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span aria-hidden="true" className="text-lg leading-none">
                                {lvl.emoji}
                              </span>
                              <span className="text-sm font-extrabold text-[#1E2B48]">
                                {lvl.label}
                              </span>
                            </div>
                            <span className="mt-1 text-xs font-bold text-[#15803D]">
                              {lvl.speedHint}
                            </span>
                            <span className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
                              {lvl.rangeHint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Start Duel CTA */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EEF8] pt-4">
                    <p className="text-xs font-bold text-[#5B6B84] tabular-nums">
                      <span>{activeOpConfig.label} ({activeOpConfig.symbol})</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{activeDiffConfig.label}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>10 soal acak</span>
                    </p>

                    <button
                      type="button"
                      onClick={handleStartDuel}
                      className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-7 py-3 text-base font-extrabold text-white shadow-[0_4px_0_0_#14532D] transition-all hover:bg-[#166534] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
                      <span>Mulai Duel 10 Soal →</span>
                    </button>
                  </div>
                </section>
              )}

              {phase === 'playing' && currentQuestion && (
                <section aria-label="Arena Duel Lala" className="flex flex-col gap-5">
                  {/* Top Match Meta & Exit Button */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#5B6B84] tabular-nums sm:text-sm">
                      <span className="text-[#15803D]">
                        Soal {currentIndex + 1} / {DUEL_TOTAL_QUESTIONS}
                      </span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{activeOpConfig.label}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{activeDiffConfig.label}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        clearAllTimers();
                        setPhase('setup');
                        setLalaExpression('idle');
                        setLalaBubble('Istirahat sebentar ya! Kapan saja siap, ayo mulai lagi.');
                      }}
                      className="inline-flex min-h-[36px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-1 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#15803D] hover:text-[#1E2B48] cursor-pointer whitespace-nowrap"
                    >
                      Ganti mode
                    </button>
                  </div>

                  {/* 2-Lane Visual Race Track: Child vs Lala */}
                  <div className="rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-3.5 sm:p-4">
                    {/* Lane 1: Child */}
                    <div className="flex items-center gap-3">
                      <div className="flex w-26 shrink-0 items-center gap-1.5 text-xs font-extrabold text-[#1E2B48] sm:w-30">
                        <AvatarPortrait
                          avatarId={activeAvatarId}
                          equipped={activeProfile.avatarWardrobe?.equipped}
                          size="xs"
                        />
                        <span className="truncate">{activeAvatarMeta.name}</span>
                      </div>
                      <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-[#DCE6FA]">
                        <div
                          className="h-full rounded-full bg-[#3B66F5] transition-all duration-300 ease-out"
                          style={{ width: `${Math.max(4, playerTrackPct)}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-sm font-black text-[#3B66F5] tabular-nums">
                        {playerScore}
                      </span>
                    </div>

                    {/* Lane 2: Lala AI */}
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex w-24 shrink-0 items-center gap-1.5 text-xs font-extrabold text-[#1E2B48] sm:w-28">
                        <img
                          src="/images/lala.png?v=2"
                          alt=""
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                        <span>Lala</span>
                      </div>
                      <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-[#F3E2BE]">
                        <div
                          className="h-full rounded-full bg-[#F59E0B] transition-all duration-300 ease-out"
                          style={{ width: `${Math.max(4, lalaTrackPct)}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-sm font-black text-[#9A6316] tabular-nums">
                        {lalaScore}
                      </span>
                    </div>

                    {/* Lala's Live Thinking Indicator for Current Question */}
                    <div className="mt-3 flex items-center gap-2.5 border-t border-[#E5EEFC] pt-2.5">
                      <span className="text-[11px] font-extrabold text-[#5B6B84] whitespace-nowrap">
                        {roundOutcome === 'player'
                          ? 'Kamu lebih cepat!'
                          : roundOutcome === 'lala'
                            ? 'Lala menjawab duluan'
                            : lalaFumbledThisRound
                              ? 'Lala ragu-ragu…'
                              : 'Lala sedang berpikir…'}
                      </span>
                      <div
                        aria-label="Kecepatan berpikir Lala untuk soal ini"
                        className="h-2 flex-1 overflow-hidden rounded-full bg-[#E2ECFC]"
                      >
                        <div
                          className={`h-full rounded-full transition-[width] duration-75 ${
                            roundOutcome === 'player'
                              ? 'bg-[#15803D]'
                              : roundOutcome === 'lala'
                                ? 'bg-[#EA580C]'
                                : 'bg-[#F59E0B]'
                          }`}
                          style={{ width: `${lalaThinkPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Big Readable Equation Stage */}
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E5EEFC] bg-[#F8FBFF] px-4 py-6 text-center sm:py-8">
                    <div className="flex flex-wrap items-center justify-center gap-3 text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:gap-4 sm:text-5xl">
                      <span>{currentQuestion.left}</span>
                      <span className={activeOpConfig.accentText}>
                        {currentQuestion.operatorSymbol}
                      </span>
                      <span>{currentQuestion.right}</span>
                      <span className="text-[#64748B]">=</span>
                      <span
                        className={`inline-flex min-w-[66px] items-center justify-center rounded-2xl border-2 px-3 py-1 transition-all sm:min-w-[78px] ${
                          roundOutcome === 'player'
                            ? 'border-[#15803D] bg-[#DCFCE7] text-[#15803D]'
                            : roundOutcome === 'lala'
                              ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                              : 'border-dashed border-[#93B4F7] bg-white text-[#3B66F5]'
                        }`}
                      >
                        {roundOutcome === 'pending' ? '?' : currentQuestion.answer}
                      </span>
                    </div>

                    <LalaBerbicaraBar
                      questionId={currentQuestion.id}
                      accent="mint"
                      canAutoRead={roundOutcome === 'pending'}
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
                    />
                  </div>

                  {/* 3 Big Answer Buttons */}
                  <div
                    role="group"
                    aria-label="Pilihan jawaban Duel Lala"
                    className="grid grid-cols-3 gap-3 sm:gap-4"
                  >
                    {currentQuestion.choices.map((choice, idx) => {
                      const isCorrectChoice = choice === currentQuestion.answer;
                      const isWrongPicked = wrongChoices.includes(choice);
                      const isLocked = roundOutcome !== 'pending' || isWrongPicked;

                      const isPlayerCorrect = roundOutcome === 'player' && isCorrectChoice;

                      let btnStyle: string = CHOICE_PALETTES[idx % CHOICE_PALETTES.length];
                      if (roundOutcome !== 'pending' && isCorrectChoice) {
                        btnStyle =
                          roundOutcome === 'player'
                            ? 'animate-answer-correct-pop border-2 border-[#15803D] bg-[#15803D] text-white shadow-[0_4px_0_0_#14532D] scale-[1.03]'
                            : 'border-2 border-[#F59E0B] bg-[#FEF3C7] text-[#92400E] shadow-none';
                      } else if (isWrongPicked) {
                        btnStyle =
                          'border-2 border-[#F59E0B] bg-[#FEF9C3]/80 text-[#92400E] opacity-55 shadow-none cursor-not-allowed';
                      } else if (roundOutcome !== 'pending') {
                        btnStyle =
                          'border-2 border-slate-200 bg-slate-50 text-slate-400 opacity-55 shadow-none cursor-default';
                      }

                      return (
                        <div key={`${currentQuestion.id}-${choice}`} className="relative">
                          <AnswerStarBurst active={isPlayerCorrect} burstKey={starBurstKey} />
                          <button
                            type="button"
                            disabled={isLocked}
                            onPointerDown={() => {
                              if (!isLocked) {
                                audioManager.playAnswerPop(idx);
                              }
                            }}
                            onClick={() => handleSelectChoice(choice, idx)}
                            className={`flex min-h-[70px] w-full items-center justify-center rounded-2xl text-2xl font-black tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 sm:min-h-[78px] sm:text-3xl ${btnStyle} ${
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

                  {/* Tips Singkat & Penjelasan Konsep Lala */}
                  {((roundOutcome === 'pending' && wrongChoices.length > 0) ||
                    roundOutcome === 'lala') && (
                    <LalaExplanationCard
                      compact
                      mistakeKey={`${currentQuestion.id}-w${wrongChoices.length}-${roundOutcome}`}
                      context={{
                        operation: currentQuestion.operation,
                        left: currentQuestion.left,
                        right: currentQuestion.right,
                        result: currentQuestion.answer,
                        correctAnswer: currentQuestion.answer,
                        chosenAnswer:
                          wrongChoices.length > 0
                            ? wrongChoices[wrongChoices.length - 1]
                            : currentQuestion.answer,
                        attemptCount: Math.max(1, wrongChoices.length),
                        revealAnswer: roundOutcome === 'lala',
                      }}
                    />
                  )}
                </section>
              )}

              {phase === 'finished' && (
                <section
                  aria-labelledby="duel-finished-heading"
                  className="flex flex-col items-center py-2 text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FEF6DC] text-3xl shadow-xs">
                    <span aria-hidden="true">
                      {playerScore > lalaScore ? '🏆' : playerScore === lalaScore ? '🤝' : '🌟'}
                    </span>
                  </div>

                  <h1
                    id="duel-finished-heading"
                    className="mt-3 text-2xl font-black text-[#1E2B48] sm:text-[1.75rem]"
                  >
                    {playerScore > lalaScore
                      ? `Hore! ${activeAvatarMeta.name} Menang Duel!`
                      : playerScore === lalaScore
                        ? 'Seri Seru Bersama Lala!'
                        : 'Duel Selesai! Kamu Hebat!'}
                  </h1>

                  {/* Final Score Comparison */}
                  <div className="mt-4 flex items-center justify-center gap-5 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-6 py-4 tabular-nums">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5B6B84]">
                        <AvatarPortrait
                          avatarId={activeAvatarId}
                          equipped={activeProfile.avatarWardrobe?.equipped}
                          size="xs"
                        />
                        <span>{activeAvatarMeta.name}</span>
                      </div>
                      <p className="mt-1 text-3xl font-black text-[#3B66F5]">{playerScore}</p>
                    </div>
                    <span className="text-xl font-black text-[#94A3B8]">—</span>
                    <div className="text-center">
                      <p className="text-xs font-extrabold text-[#5B6B84]">🐰 Lala</p>
                      <p className="mt-0.5 text-3xl font-black text-[#9A6316]">{lalaScore}</p>
                    </div>
                  </div>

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

                  <NewHighScoreBanner result={timeRecordResult} />

                  <NewIslandUnlockBanner
                    completedSessionsCount={activeProfile.completedSessionsCount}
                  />

                  {/* Newly Unlocked Unique Duel Badge Callout */}
                  {newlyUnlockedBadges.length > 0 && (
                    <div className="mt-4 w-full max-w-md rounded-2xl border-2 border-[#86EFAC] bg-[#EFFAF3] p-4">
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] sm:text-sm">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span>Lencana Unik Baru Terbuka!</span>
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                        {newlyUnlockedBadges.map((badgeId) => {
                          const badge = DUEL_BADGE_BY_ID[badgeId];
                          if (!badge) return null;
                          return (
                            <div
                              key={badge.id}
                              className="animate-sticker-pop-joy flex items-center gap-2 rounded-2xl border border-[#86EFAC] bg-white px-3.5 py-2 shadow-2xs"
                            >
                              <span aria-hidden="true" className="text-2xl">
                                {badge.emoji}
                              </span>
                              <div className="text-left">
                                <p className="text-xs font-extrabold text-[#1E2B48]">
                                  {badge.name}
                                </p>
                                <p className="text-[11px] font-semibold text-[#5B6B84]">
                                  {badge.requirementLabel}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Finish Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartDuel}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_0_#14532D] transition-all hover:bg-[#166534] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer whitespace-nowrap sm:text-base"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Duel Lagi →</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPhase('setup');
                        setLalaExpression('idle');
                        setLalaBubble('Yuk pilih operasi atau kecepatan Lala lainnya!');
                      }}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#D7E2F0] bg-white px-5 py-3 text-sm font-extrabold text-[#1E2B48] transition-colors hover:border-[#15803D] hover:text-[#15803D] cursor-pointer whitespace-nowrap"
                    >
                      Ganti operasi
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

            {/* Koleksi Lencana Unik Duel Lala */}
            <section
              aria-labelledby="duel-badges-heading"
              className="rounded-3xl border border-[#CBEED9] bg-[#EFFAF3] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4.5 w-4.5 text-[#15803D]" aria-hidden="true" />
                  <h2
                    id="duel-badges-heading"
                    className="text-sm font-extrabold text-[#14532D] sm:text-base"
                  >
                    Koleksi Lencana Duel Lala · {activeAvatarMeta.name}
                  </h2>
                </div>
                <span className="text-xs font-extrabold text-[#15803D] tabular-nums">
                  {earnedBadgesSet.size}/{DUEL_BADGES.length} lencana ·{' '}
                  {activeProfile.duelStats?.wins ?? 0} menang
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {DUEL_BADGES.map((badge) => {
                  const unlocked = earnedBadgesSet.has(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`relative flex flex-col items-center rounded-2xl border p-3.5 text-center transition-colors ${
                        unlocked
                          ? `${badge.accentBorder} bg-white shadow-2xs`
                          : 'border-[#D1EFE0] bg-white/75'
                      }`}
                    >
                      <div
                        className={`relative flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${
                          unlocked ? badge.accentBg : 'bg-[#EFFAF3]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={unlocked ? '' : 'opacity-35 grayscale'}
                        >
                          {badge.emoji}
                        </span>
                        {unlocked ? (
                          <span
                            aria-hidden="true"
                            className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#15803D] text-white"
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#CBD5E1] text-[#475569]"
                          >
                            <Lock className="h-2.5 w-2.5 stroke-[2.8]" />
                          </span>
                        )}
                      </div>

                      <p
                        className={`mt-2 text-xs font-extrabold leading-snug ${
                          unlocked ? 'text-[#1E2B48]' : 'text-[#475569]'
                        }`}
                      >
                        {badge.name}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#64748B] leading-snug">
                        {unlocked ? badge.description : badge.requirementLabel}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Lala Mascot & Live Friendly Banter */}
          <aside className="flex flex-col items-center gap-3.5 lg:col-span-4 lg:sticky lg:top-6">
            <div className="w-full rounded-2xl border border-[#D7E2F0] bg-white px-4 py-3.5 text-center shadow-xs">
              <p className="text-xs font-bold leading-relaxed text-[#1E2B48] sm:text-sm">
                “{lalaBubble}”
              </p>
            </div>

            <div className="py-1">
              <LalaMascot expression={lalaExpression} celebrateKey={starBurstKey} size={184} />
            </div>

            <div className="w-full rounded-2xl border border-[#CBEED9] bg-[#EFFAF3] px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#14532D]">
                <Award className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>Catatan Duel {activeAvatarMeta.name}</span>
              </div>
              <p className="mt-1 text-xs font-bold text-[#166534] tabular-nums">
                {activeProfile.duelStats?.totalDuels ?? 0} kali duel ·{' '}
                {activeProfile.duelStats?.wins ?? 0} kali menang
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
