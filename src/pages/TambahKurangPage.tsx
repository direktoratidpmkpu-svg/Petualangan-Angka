import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Play, Settings2, Sparkles, Star } from 'lucide-react';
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
import { MiniMissionBanner } from '../components/MiniMissionBanner';
import { NewHighScoreBanner } from '../components/NewHighScoreBanner';
import { NewIslandUnlockBanner } from '../components/NewIslandUnlockBanner';
import { ParentGateCard } from '../components/ParentGateCard';
import { StarMapPanel } from '../components/StarMapPanel';
import { TambahKurangVisualAid } from '../components/TambahKurangVisualAid';
import { AnimatedStoryStage } from '../components/AnimatedStoryStage';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { LalaCornerGuide } from '../components/LalaCornerGuide';
import { MasteryStatusCard, type MasteryTopicEntry } from '../components/MasteryStatusCard';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import {
  DIFFICULTY_STEP_META,
  getDifficultyStepMaxNumber,
  STAR_MAP_MILESTONES,
} from '../constants/avatars';
import { getUnplacedStickerIds } from '../constants/stickers';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import {
  generateTambahKurangPairForStep,
  generateTambahKurangQuestionForStep,
  generateTambahKurangSession,
} from '../lib/mathGenerator';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import { getTambahKurangSignature } from '../lib/quizHelpers';
import { audioManager, type LalaVoiceKey } from '../utils/audioManager';
import type {
  DifficultyStep,
  LalaExpression,
  MathQuestion,
  OperationTimeRecordResult,
  PendingSession,
  SessionXpGainResult,
  TambahKurangSessionPayload,
  TambahKurangSubMode,
} from '../types/app';

interface SubModeConfig {
  id: TambahKurangSubMode;
  label: string;
  symbol: string;
  summaryText: string;
  nextSuggestionId: TambahKurangSubMode;
  nextSuggestionText: string;
}

const SUB_MODES: readonly SubModeConfig[] = [
  {
    id: 'campur',
    label: 'Campur',
    symbol: '+ −',
    summaryText: 'Soal beragam',
    nextSuggestionId: 'pasangan',
    nextSuggestionText: 'Coba mode ⇄ Pasangan untuk mengenal hubungan tambah dan kurang!',
  },
  {
    id: 'tambah',
    label: 'Tambah',
    symbol: '+',
    summaryText: 'Latihan penjumlahan',
    nextSuggestionId: 'kurang',
    nextSuggestionText: 'Sekarang coba mode − Kurang agar semakin lancar berhitung mundur!',
  },
  {
    id: 'kurang',
    label: 'Kurang',
    symbol: '−',
    summaryText: 'Latihan pengurangan',
    nextSuggestionId: 'pasangan',
    nextSuggestionText: 'Coba mode ⇄ Pasangan untuk melihat kebalikan tambah dan kurang!',
  },
  {
    id: 'pasangan',
    label: 'Pasangan',
    symbol: '⇄',
    summaryText: '2 pasang tambah & kurang',
    nextSuggestionId: 'campur',
    nextSuggestionText: 'Ayo coba mode + − Campur dengan cerita Lala dan angka hilang!',
  },
];

const PASTEL_CHOICE_STYLES = [
  {
    base: 'border-2 border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_4px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  },
  {
    base: 'border-2 border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412] shadow-[0_4px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  },
  {
    base: 'border-2 border-[#86EFAC] bg-[#ECFDF5] text-[#14532D] shadow-[0_4px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
  },
] as const;

type Phase = 'ready' | 'playing' | 'completed';

interface CompletedSummary {
  subMode: TambahKurangSubMode;
  totalQuestions: number;
  sessionStars: number;
  starsAtStart: number;
  starsAtEnd: number;
  newlyUnlockedIds: string[];
  xpGain: SessionXpGainResult;
  timeRecordResult?: OperationTimeRecordResult | null;
  masteryTopics: MasteryTopicEntry[];
}

function parseSavedPayload(pending: PendingSession | null): TambahKurangSessionPayload | null {
  if (!pending || !pending.payload) return null;
  const raw = pending.payload as Partial<TambahKurangSessionPayload>;
  if (
    !Array.isArray(raw.questions) ||
    raw.questions.length === 0 ||
    typeof raw.currentIndex !== 'number' ||
    raw.currentIndex < 0 ||
    raw.currentIndex >= raw.questions.length
  ) {
    return null;
  }

  const subMode: TambahKurangSubMode =
    raw.subMode === 'campur' ||
    raw.subMode === 'tambah' ||
    raw.subMode === 'kurang' ||
    raw.subMode === 'pasangan'
      ? raw.subMode
      : 'campur';

  const difficultyStep: DifficultyStep =
    raw.difficultyStep === 1 || raw.difficultyStep === 2 || raw.difficultyStep === 3
      ? raw.difficultyStep
      : 1;

  return {
    subMode,
    questions: raw.questions as MathQuestion[],
    currentIndex: raw.currentIndex,
    wrongChoices: Array.isArray(raw.wrongChoices) ? (raw.wrongChoices as number[]) : [],
    answeredCorrectly: Boolean(raw.answeredCorrectly),
    starsAtStart: typeof raw.starsAtStart === 'number' ? raw.starsAtStart : 0,
    sessionStars:
      typeof raw.sessionStars === 'number' ? raw.sessionStars : pending.correctCount ?? 0,
    difficultyStep,
    consecutiveCorrect:
      typeof raw.consecutiveCorrect === 'number' && raw.consecutiveCorrect >= 0
        ? Math.floor(raw.consecutiveCorrect)
        : 0,
    hadAnyMistakeInSession: Boolean(raw.hadAnyMistakeInSession),
  };
}

export function TambahKurangPage() {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    updateCompanionSettings,
    savePendingSession,
    clearPendingSession,
    addStars,
    recordOperationResult,
    recordOperationTimeRecord,
    recordLearningLog,
    enqueueReviewItem,
    resolveReviewItem,
    incrementCompletedSessions,
  } = useProgress();

  const { companionSettings } = activeProfile;
  const pendingFromStore = activeProfile.pendingSessions['tambah-kurang'];
  const savedPayload = useMemo(() => parseSavedPayload(pendingFromStore), [pendingFromStore]);

  const [subMode, setSubMode] = useState<TambahKurangSubMode>(() => {
    try {
      const preset = window.sessionStorage.getItem('preset-submode');
      if (preset === 'tambah' || preset === 'kurang') {
        window.sessionStorage.removeItem('preset-submode');
        return preset;
      }
    } catch {
      // Ignore storage access errors
    }
    return savedPayload?.subMode ?? 'campur';
  });
  const [phase, setPhase] = useState<Phase>('ready');
  const [session, setSession] = useState<TambahKurangSessionPayload | null>(null);
  const [completedSummary, setCompletedSummary] = useState<CompletedSummary | null>(null);
  const sessionMasteryRef = useRef<{
    tambah: { firstTry: number; total: number };
    kurang: { firstTry: number; total: number };
  }>({
    tambah: { firstTry: 0, total: 0 },
    kurang: { firstTry: 0, total: 0 },
  });
  const [confettiKey, setConfettiKey] = useState(0);
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [parentGateTrigger, setParentGateTrigger] = useState(0);

  useSoundtrackIntensity(
    phase === 'playing' && session
      ? session.difficultyStep === 3
        ? 'tangkas'
        : session.difficultyStep === 2
          ? 'seru'
          : 'santai'
      : 'santai'
  );

  const prevAvatarRef = useRef(activeAvatarId);
  const sessionStartMsRef = useRef<number | null>(null);

  // When switching avatar, smoothly sync to the new avatar's ready/pending state
  useEffect(() => {
    if (prevAvatarRef.current !== activeAvatarId) {
      prevAvatarRef.current = activeAvatarId;
      sessionStartMsRef.current = null;
      setPhase('ready');
      setSession(null);
      setCompletedSummary(null);
      if (savedPayload) {
        setSubMode(savedPayload.subMode);
      }
    }
  }, [activeAvatarId, savedPayload]);

  const activeSubModeConfig = useMemo(
    () => SUB_MODES.find((m) => m.id === subMode) ?? SUB_MODES[0],
    [subMode]
  );

  const persistSession = useCallback(
    (nextSession: TambahKurangSessionPayload) => {
      savePendingSession('tambah-kurang', {
        mode: 'tambah-kurang',
        currentQuestion: nextSession.currentIndex + 1,
        totalQuestions: nextSession.questions.length,
        correctCount: nextSession.sessionStars,
        updatedAt: new Date().toISOString(),
        payload: nextSession as unknown as Record<string, unknown>,
      });
    },
    [savePendingSession]
  );

  const startFreshSession = useCallback(
    (targetMode: TambahKurangSubMode = subMode) => {
      const stepOneMax = getDifficultyStepMaxNumber(1, companionSettings.maxNumber);
      const questions = generateTambahKurangSession(
        targetMode,
        companionSettings.questionsPerSession,
        stepOneMax,
        activeProfile.reviewQueue,
        companionSettings.maxNumber
      );

      const initialSession: TambahKurangSessionPayload = {
        subMode: targetMode,
        questions,
        currentIndex: 0,
        wrongChoices: [],
        answeredCorrectly: false,
        starsAtStart: activeProfile.totalStars,
        sessionStars: 0,
        difficultyStep: 1,
        consecutiveCorrect: 0,
        hadAnyMistakeInSession: false,
      };

      audioManager.stopAll();
      sessionStartMsRef.current = Date.now();
      sessionMasteryRef.current = {
        tambah: { firstTry: 0, total: 0 },
        kurang: { firstTry: 0, total: 0 },
      };
      setSubMode(targetMode);
      setSession(initialSession);
      setCompletedSummary(null);
      setPhase('playing');
      persistSession(initialSession);
      if (!companionSettings.autoReadQuestion) {
        void audioManager.playLalaVoice('lala-temani', {
          allowSpeechFallback: false,
          delayMs: 140,
        });
      }
    },
    [
      subMode,
      companionSettings.questionsPerSession,
      companionSettings.maxNumber,
      companionSettings.autoReadQuestion,
      activeProfile.totalStars,
      activeProfile.reviewQueue,
      persistSession,
    ]
  );

  const resumeSavedSession = useCallback(() => {
    if (!savedPayload) {
      startFreshSession(subMode);
      return;
    }
    audioManager.stopAll();
    sessionStartMsRef.current = savedPayload.currentIndex === 0 ? Date.now() : null;
    setSubMode(savedPayload.subMode);
    setSession(savedPayload);
    setCompletedSummary(null);
    setPhase('playing');
    if (!companionSettings.autoReadQuestion) {
      void audioManager.playLalaVoice('lala-temani', {
        allowSpeechFallback: false,
        delayMs: 140,
      });
    }
  }, [savedPayload, startFreshSession, subMode, companionSettings.autoReadQuestion]);

  const handleSelectModeTab = (nextMode: TambahKurangSubMode) => {
    audioManager.stopAll();
    setSubMode(nextMode);
    if (phase !== 'ready') {
      setPhase('ready');
      setSession(null);
      setCompletedSummary(null);
    }
  };

  const currentQuestion =
    phase === 'playing' && session ? session.questions[session.currentIndex] : null;

  const handleAnswerChoice = (choice: number, choiceIndex = 0) => {
    if (!session || !currentQuestion || session.answeredCorrectly) return;
    if (session.wrongChoices.includes(choice)) return;
    audioManager.playAnswerPop(choiceIndex, { fromClickFallback: true });

    const opCategory = currentQuestion.operator === '+' ? 'tambah' : 'kurang';
    const opSymbol = currentQuestion.operator === '+' ? '+' : '−';
    const leftText = currentQuestion.unknownSlot === 'left' ? '?' : String(currentQuestion.left);
    const rightText =
      currentQuestion.unknownSlot === 'right' ? '?' : String(currentQuestion.right);
    const resultText =
      currentQuestion.unknownSlot === 'result' ? '?' : String(currentQuestion.result);
    const equationLabel = `${leftText} ${opSymbol} ${rightText} = ${resultText}`;

    if (choice === currentQuestion.answer) {
      const isFirstTry = session.wrongChoices.length === 0;
      sessionMasteryRef.current[opCategory].total += 1;
      if (isFirstTry) {
        sessionMasteryRef.current[opCategory].firstTry += 1;
      }
      recordOperationResult(opCategory, isFirstTry);
      if (isFirstTry) {
        recordLearningLog({
          equation: equationLabel,
          operation: opCategory,
          mode: 'tambah-kurang',
          selectedAnswer: choice,
          correctAnswer: currentQuestion.answer,
          isCorrect: true,
        });
      }

      if (!isFirstTry) {
        enqueueReviewItem({
          mode: 'tambah-kurang',
          operator: currentQuestion.operator,
          left: currentQuestion.left,
          right: currentQuestion.right,
          result: currentQuestion.result,
          unknownSlot: currentQuestion.unknownSlot,
        });
      } else {
        resolveReviewItem({
          reviewId: currentQuestion.reviewSourceId,
          mode: 'tambah-kurang',
          operator: currentQuestion.operator,
          left: currentQuestion.left,
          right: currentQuestion.right,
        });
      }

      let nextStep: DifficultyStep = session.difficultyStep;
      let nextStreak = isFirstTry ? session.consecutiveCorrect + 1 : 0;
      if (nextStep < 3 && nextStreak >= 2) {
        nextStep = (nextStep + 1) as DifficultyStep;
        nextStreak = 0;
      }

      const nextSession: TambahKurangSessionPayload = {
        ...session,
        answeredCorrectly: true,
        sessionStars: session.sessionStars + 1,
        difficultyStep: nextStep,
        consecutiveCorrect: nextStreak,
      };
      setSession(nextSession);
      addStars(1);
      setConfettiKey((k) => k + 1);
      setStarBurstKey((k) => k + 1);
      audioManager.stopVoicePlayback();
      audioManager.playCorrectChime();
      void audioManager.playLalaVoice('lala-benar', {
        allowSpeechFallback: false,
        delayMs: 360,
      });
      persistSession(nextSession);
    } else {
      if (session.wrongChoices.length === 0) {
        recordLearningLog({
          equation: equationLabel,
          operation: opCategory,
          mode: 'tambah-kurang',
          selectedAnswer: choice,
          correctAnswer: currentQuestion.answer,
          isCorrect: false,
        });
      }
      const nextSession: TambahKurangSessionPayload = {
        ...session,
        wrongChoices: [...session.wrongChoices, choice],
        consecutiveCorrect: 0,
        hadAnyMistakeInSession: true,
      };
      setSession(nextSession);
      audioManager.playGentleNudge();
      void audioManager.playLalaVoice('lala-salah', {
        allowSpeechFallback: false,
        delayMs: 220,
      });
      persistSession(nextSession);
    }
  };

  const handleNextQuestion = () => {
    if (!session) return;
    audioManager.stopAll();
    const isLast = session.currentIndex >= session.questions.length - 1;

    if (isLast) {
      const starsAtEnd = activeProfile.totalStars;
      const newlyUnlockedIds = STAR_MAP_MILESTONES.filter(
        (m) => session.starsAtStart < m.requiredStars && starsAtEnd >= m.requiredStars
      ).map((m) => m.id);

      const xpGain = incrementCompletedSessions({
        starsEarned: session.sessionStars,
        totalQuestions: session.questions.length,
        isPerfectSession: !session.hadAnyMistakeInSession,
      });

      let timeRecordResult: OperationTimeRecordResult | null = null;
      if (
        (session.subMode === 'tambah' || session.subMode === 'kurang') &&
        sessionStartMsRef.current !== null &&
        session.questions.length > 0
      ) {
        const elapsedSeconds = Math.max(
          0.5,
          (Date.now() - sessionStartMsRef.current) / 1000
        );
        timeRecordResult = recordOperationTimeRecord({
          operation: session.subMode,
          elapsedSeconds,
          questionCount: session.questions.length,
          mode: 'tambah-kurang',
        });
      }
      sessionStartMsRef.current = null;

      const mRef = sessionMasteryRef.current;
      const masteryTopics: MasteryTopicEntry[] = [
        {
          id: 'tambah',
          label: 'Penjumlahan (+)',
          firstTryCorrect: mRef.tambah.firstTry,
          total: mRef.tambah.total,
        },
        {
          id: 'kurang',
          label: 'Pengurangan (−)',
          firstTryCorrect: mRef.kurang.firstTry,
          total: mRef.kurang.total,
        },
      ];

      setCompletedSummary({
        subMode: session.subMode,
        totalQuestions: session.questions.length,
        sessionStars: session.sessionStars,
        starsAtStart: session.starsAtStart,
        starsAtEnd,
        newlyUnlockedIds,
        xpGain,
        timeRecordResult,
        masteryTopics,
      });
      clearPendingSession('tambah-kurang');
      setSession(null);
      setPhase('completed');
      setConfettiKey((k) => k + 1);
      audioManager.playSessionCompleteFanfare();
      void audioManager.playLalaVoice('lala-selesai', {
        allowSpeechFallback: false,
        delayMs: 520,
      });
      return;
    }

    const nextIndex = session.currentIndex + 1;
    const stepCap = getDifficultyStepMaxNumber(
      session.difficultyStep,
      companionSettings.maxNumber
    );
    const updatedQuestions = [...session.questions];

    if (session.difficultyStep > 1) {
      const recentPositions = updatedQuestions
        .slice(0, nextIndex)
        .map((q) => q.choices.indexOf(q.answer))
        .filter((pos) => pos >= 0);

      if (
        session.subMode === 'pasangan' &&
        nextIndex === 2 &&
        !updatedQuestions[2]?.reviewSourceId &&
        !updatedQuestions[3]?.reviewSourceId
      ) {
        const firstQ = updatedQuestions[0];
        const usedKeys = new Set<string>([
          `${Math.min(firstQ.left, firstQ.right)}-${Math.max(firstQ.left, firstQ.right)}`,
        ]);
        const [p2Add, p2Sub] = generateTambahKurangPairForStep(
          2,
          stepCap,
          usedKeys,
          recentPositions
        );
        updatedQuestions[2] = p2Add;
        updatedQuestions[3] = p2Sub;
      } else if (
        session.subMode !== 'pasangan' &&
        !updatedQuestions[nextIndex]?.reviewSourceId
      ) {
        const seen = new Set(
          updatedQuestions
            .slice(0, nextIndex)
            .map((q) => getTambahKurangSignature(q.operator, q.left, q.right))
        );
        // Also protect upcoming scheduled review questions from being duplicated
        for (let j = nextIndex + 1; j < updatedQuestions.length; j += 1) {
          const upcoming = updatedQuestions[j];
          if (upcoming?.reviewSourceId) {
            seen.add(getTambahKurangSignature(upcoming.operator, upcoming.left, upcoming.right));
          }
        }
        const plannedKind = updatedQuestions[nextIndex]?.kind ?? 'direct';
        const prevItemName = updatedQuestions[nextIndex - 1]?.itemName;
        updatedQuestions[nextIndex] = generateTambahKurangQuestionForStep(
          session.subMode,
          plannedKind,
          nextIndex,
          stepCap,
          seen,
          recentPositions,
          undefined,
          prevItemName
        );
      }
    }

    const nextSession: TambahKurangSessionPayload = {
      ...session,
      questions: updatedQuestions,
      currentIndex: nextIndex,
      wrongChoices: [],
      answeredCorrectly: false,
    };
    setSession(nextSession);
    persistSession(nextSession);
  };

  const handleOpenCompanionSettings = () => {
    setParentGateTrigger((n) => n + 1);
  };

  // Dynamic Lala speech bubble, voice clip key & expression based on current game status
  let lalaSpeech = 'Hai! Aku Lala. Siap bermain hitung?';
  let lalaExpression: LalaExpression = 'idle';
  let lalaVoiceKey: LalaVoiceKey = 'lala-sapa';

  if (phase === 'completed') {
    lalaSpeech = 'Tos! Semua bintang sudah terkumpul!';
    lalaExpression = 'celebrate';
    lalaVoiceKey = 'lala-selesai';
  } else if (phase === 'playing' && session) {
    if (session.answeredCorrectly) {
      lalaSpeech = 'Hore, betul! Kamu dapat satu bintang!';
      lalaExpression = 'celebrate';
      lalaVoiceKey = 'lala-benar';
    } else if (session.wrongChoices.length > 0) {
      lalaSpeech = 'Tidak apa-apa. Yuk, kita periksa pelan-pelan!';
      lalaExpression = 'encourage';
      lalaVoiceKey = 'lala-salah';
    } else {
      lalaSpeech = 'Aku temani kamu. Yuk, hitung bersama!';
      lalaExpression = 'idle';
      lalaVoiceKey = 'lala-temani';
    }
  }

  const handleTapLalaSidebar = () => {
    void audioManager.playLalaVoice(lalaVoiceKey, {
      fallbackText: lalaSpeech,
      allowSpeechFallback: true,
    });
  };

  const readyQuestionCount =
    subMode === 'pasangan' ? 4 : companionSettings.questionsPerSession;

  const renderEquationSlot = (
    slot: 'left' | 'right' | 'result',
    value: number,
    question: MathQuestion,
    isSolved: boolean
  ) => {
    if (question.unknownSlot !== slot) {
      return <span>{value}</span>;
    }

    if (isSolved) {
      return (
        <span
          aria-label={`Jawaban benar ${question.answer}`}
          className="inline-flex min-w-[58px] items-center justify-center rounded-2xl border-2 border-[#15803D] bg-[#DCFCE7] px-3 py-1 text-[#15803D] shadow-2xs transition-all duration-200 sm:min-w-[74px]"
        >
          {question.answer}
        </span>
      );
    }

    return (
      <span
        aria-label="Angka yang dicari"
        className="inline-flex min-w-[58px] items-center justify-center rounded-2xl border-2 border-dashed border-[#F97316] bg-[#FFF7ED] px-3 py-1 text-[#EA580C] sm:min-w-[74px]"
      >
        ?
      </span>
    );
  };

  const unlockedMilestones = STAR_MAP_MILESTONES.filter(
    (m) =>
      Boolean(activeProfile.starMapStickers[m.id]) ||
      activeProfile.totalStars >= m.requiredStars
  );
  const nextMilestone = STAR_MAP_MILESTONES.find(
    (m) => activeProfile.totalStars < m.requiredStars
  );

  return (
    <div className="flex min-h-screen flex-col">
      <ConfettiBurst burstKey={confettiKey} />

      {/* 1. Header & Navigasi Latihan */}
      <header className="w-full pt-4 pb-2 sm:pt-5">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <AppLink
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-2xl py-1 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 -rotate-6 items-center justify-center rounded-[12px] bg-[#3B66F5] text-white shadow-sm shadow-blue-600/25 transition-transform duration-150 group-hover:rotate-0 group-hover:scale-105 sm:h-10 sm:w-10"
              >
                <span className="text-sm font-black tracking-tight leading-none">+ &minus;</span>
              </span>
              <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap sm:text-lg">
                <span className="text-[#1E2B48]">Petualangan</span>{' '}
                <span className="text-[#3B66F5]">Angka</span>
              </span>
            </AppLink>

            <AppLink
              to="/"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] shadow-2xs transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap sm:text-sm"
            >
              ← Pilih petualangan
            </AppLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Pil avatar aktif */}
            <div
              aria-label={`Pemain aktif ${activeAvatarMeta.name} dengan ${activeProfile.totalStars} bintang`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1 text-xs font-extrabold text-[#8A5E14] shadow-2xs tabular-nums whitespace-nowrap sm:text-sm"
            >
              <AvatarPortrait
                avatarId={activeAvatarId}
                equipped={activeProfile.avatarWardrobe?.equipped}
                size="xs"
              />
              <span>{activeAvatarMeta.name}</span>
              <span aria-hidden="true" className="text-[#C8A148]">
                ·
              </span>
              <span className="text-[#B88218]">★ {activeProfile.totalStars}</span>
            </div>

            {/* Tombol toggle suara */}
            <button
              type="button"
              onClick={() =>
                updateCompanionSettings({ soundEnabled: !companionSettings.soundEnabled })
              }
              aria-pressed={companionSettings.soundEnabled}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap sm:text-sm ${
                companionSettings.soundEnabled
                  ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D] hover:bg-[#DCFCE7]'
                  : 'border-[#D7E2F0] bg-white text-[#64748B] hover:bg-slate-50'
              }`}
            >
              <span aria-hidden="true">{companionSettings.soundEnabled ? '🎵' : '🔇'}</span>
              <span>{companionSettings.soundEnabled ? 'Bunyi aktif' : 'Bunyi mati'}</span>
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
        {/* Judul Besar + 4 Tab Pil Mode */}
        <section aria-labelledby="practice-title" className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              id="practice-title"
              className="text-2xl font-black tracking-tight text-[#1E2B48] sm:text-3xl lg:text-[2.15rem]"
            >
              Ayo hitung bersama!
            </h1>
            <span className="text-xs font-bold text-[#5B6B84] sm:text-sm">
              Tambah &amp; Kurang
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Pilih mode latihan Tambah dan Kurang"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {SUB_MODES.map((tab) => {
              const isSelected = tab.id === subMode;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectModeTab(tab.id)}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD] touch-manipulation cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-2 border-[#3B66F5] bg-[#3B66F5] text-white shadow-sm shadow-blue-600/20'
                      : 'border border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93B4F7] hover:bg-[#F7FAFF]'
                  }`}
                >
                  <span aria-hidden="true" className="font-black">
                    {tab.symbol}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Pemilih 4 avatar sinkron dengan Beranda */}
          <AvatarSelector compact showCaption={false} />
        </section>

        {/* 2. Layout 2 Kolom */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Kartu Putih Utama */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            <div className="flex flex-col gap-5 rounded-[28px] border border-[#D7E2F0] bg-white p-5 shadow-[0_6px_0_0_#DCE6FA] sm:p-7">
              {/* Peta Bintang */}
              <StarMapPanel
                totalStars={activeProfile.totalStars}
                stickers={activeProfile.starMapStickers}
              />

              {/* Banner Misi Kecil */}
              <MiniMissionBanner mission={activeProfile.activeMiniMission} />

              {/* Divider */}
              <div className="border-t border-[#EEF4FD]" />

              {/* STATE A: AREA PERSIAPAN */}
              {phase === 'ready' && (
                <section
                  aria-labelledby="ready-heading"
                  className="flex flex-col items-center py-3 text-center sm:py-5"
                >
                  <h2
                    id="ready-heading"
                    className="text-2xl font-black text-[#1E2B48] sm:text-[1.75rem]"
                  >
                    Siap berpetualang?
                  </h2>

                  <p className="mt-2 text-sm font-bold text-[#5B6B84] tabular-nums sm:text-base">
                    {readyQuestionCount} soal
                    <span aria-hidden="true" className="mx-2">
                      ·
                    </span>
                    Hitungan sampai {companionSettings.maxNumber}
                    <span aria-hidden="true" className="mx-2">
                      ·
                    </span>
                    {activeSubModeConfig.summaryText}
                  </p>

                  {savedPayload && pendingFromStore ? (
                    <div className="mt-5 flex w-full max-w-md flex-col items-center gap-3.5 rounded-2xl border border-[#CBEED9] bg-[#EFFAF3] p-4">
                      <p className="text-sm font-extrabold text-[#15803D] tabular-nums">
                        Ada petualangan tersimpan: soal {pendingFromStore.currentQuestion} dari{' '}
                        {pendingFromStore.totalQuestions}.
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={resumeSavedSession}
                          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-6 py-3 text-base font-extrabold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-[#2B54DC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                          <span>Lanjutkan latihan</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startFreshSession(subMode)}
                          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#D7E2F0] bg-white px-5 py-3 text-sm font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] cursor-pointer whitespace-nowrap"
                        >
                          Mulai sesi baru
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => startFreshSession(subMode)}
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-8 py-3.5 text-base font-extrabold text-white shadow-[0_4px_0_0_#2449C6] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap sm:text-lg"
                      >
                        <span aria-hidden="true">▶</span>
                        <span>Mulai bermain</span>
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* STATE B: SEDANG BERMAIN */}
              {phase === 'playing' && session && currentQuestion && (
                <section aria-label="Soal latihan aktif" className="flex flex-col gap-5">
                  {/* Bar Progres Soal & Counter Bintang */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#1E2B48] tabular-nums">
                          Soal {session.currentIndex + 1} dari {session.questions.length}
                        </span>
                        <span
                          aria-label={`Tingkat latihan ${DIFFICULTY_STEP_META[session.difficultyStep].badge}: ${DIFFICULTY_STEP_META[session.difficultyStep].label}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#BBE7CE] bg-[#EFFAF3] px-2.5 py-0.5 text-xs font-extrabold text-[#15803D] whitespace-nowrap"
                        >
                          <span aria-hidden="true">
                            {DIFFICULTY_STEP_META[session.difficultyStep].emoji}
                          </span>
                          <span>
                            {DIFFICULTY_STEP_META[session.difficultyStep].badge} ·{' '}
                            {DIFFICULTY_STEP_META[session.difficultyStep].label}
                          </span>
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1 text-xs font-extrabold text-[#8A5E14] tabular-nums sm:text-sm">
                        <span aria-hidden="true" className="text-[#B88218]">
                          ★
                        </span>
                        <span>
                          {session.sessionStars} / {session.questions.length}
                        </span>
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={
                        session.currentIndex + (session.answeredCorrectly ? 1 : 0)
                      }
                      aria-valuemin={0}
                      aria-valuemax={session.questions.length}
                      aria-label={`Kemajuan soal ${session.currentIndex + 1} dari ${session.questions.length}`}
                      className="h-3 w-full overflow-hidden rounded-full bg-[#EEF4FD]"
                    >
                      <div
                        className="h-full rounded-full bg-[#3B66F5] transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            ((session.currentIndex + (session.answeredCorrectly ? 1 : 0)) /
                              session.questions.length) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Area Soal & Persamaan */}
                  <div className="rounded-3xl border border-[#DCE6FA] bg-[#F7FAFF] px-4 py-6 text-center sm:px-6 sm:py-7">
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold tracking-wide text-[#3B66F5] sm:text-sm">
                      {currentQuestion.pairLabel && (
                        <>
                          <span>⇄ {currentQuestion.pairLabel}</span>
                          <span aria-hidden="true" className="text-[#93B4F7]">
                            ·
                          </span>
                        </>
                      )}
                      <span>{currentQuestion.promptLabel}</span>
                    </div>

                    {currentQuestion.storyText && (
                      <div className="mx-auto mt-3 max-w-lg">
                        <p className="rounded-2xl border border-[#E2ECFC] bg-white px-4 py-3 text-sm font-bold leading-relaxed text-[#1E2B48] sm:text-base">
                          {currentQuestion.storyText}
                        </p>
                        {currentQuestion.unknownSlot === 'result' &&
                          currentQuestion.left <= 20 &&
                          currentQuestion.right <= 20 &&
                          currentQuestion.result <= 20 && (
                            <AnimatedStoryStage
                              questionId={currentQuestion.id}
                              operator={currentQuestion.operator}
                              left={currentQuestion.left}
                              right={currentQuestion.right}
                              emoji={currentQuestion.itemEmoji ?? '🍎'}
                              itemName={currentQuestion.itemName ?? 'apel'}
                              answered={session.answeredCorrectly}
                              result={currentQuestion.result}
                            />
                          )}
                      </div>
                    )}

                    {/* Persamaan Besar */}
                    <div
                      aria-live="polite"
                      className="mt-5 flex flex-wrap items-center justify-center gap-3 text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:gap-4 sm:text-5xl"
                    >
                      {renderEquationSlot(
                        'left',
                        currentQuestion.left,
                        currentQuestion,
                        session.answeredCorrectly
                      )}
                      <span className="text-[#3B66F5]">
                        {currentQuestion.operator === '+' ? '+' : '−'}
                      </span>
                      {renderEquationSlot(
                        'right',
                        currentQuestion.right,
                        currentQuestion,
                        session.answeredCorrectly
                      )}
                      <span className="text-[#64748B]">=</span>
                      {renderEquationSlot(
                        'result',
                        currentQuestion.result,
                        currentQuestion,
                        session.answeredCorrectly
                      )}
                    </div>

                    {/* Petunjuk Lembut */}
                    {currentQuestion.hintText && !session.answeredCorrectly && (
                      <p className="mx-auto mt-4 max-w-md text-xs font-bold leading-relaxed text-[#5B6B84] sm:text-sm">
                        {currentQuestion.hintText}
                      </p>
                    )}

                    {/* Fitur Lala Berbicara: Sintesis suara ramah anak */}
                    <LalaBerbicaraBar
                      questionId={currentQuestion.id}
                      accent="blue"
                      canAutoRead={!session.answeredCorrectly}
                      spokenText={
                        currentQuestion.storyText
                          ? currentQuestion.storyText
                          : currentQuestion.unknownSlot === 'left'
                            ? `Berapa ${currentQuestion.operator === '+' ? 'tambah' : 'kurang'} ${currentQuestion.right} sama dengan ${currentQuestion.result}?`
                            : currentQuestion.unknownSlot === 'right'
                              ? `${currentQuestion.left} ${currentQuestion.operator === '+' ? 'tambah' : 'kurang'} berapa sama dengan ${currentQuestion.result}?`
                              : `${currentQuestion.left} ${currentQuestion.operator === '+' ? 'tambah' : 'kurang'} ${currentQuestion.right} sama dengan berapa?`
                      }
                      directMath={
                        !currentQuestion.storyText && currentQuestion.unknownSlot === 'result'
                          ? {
                              left: currentQuestion.left,
                              operator: currentQuestion.operator,
                              right: currentQuestion.right,
                              endingPhrase: 'sama-dengan-berapa',
                              fallbackText: `${currentQuestion.left} ${currentQuestion.operator === '+' ? 'tambah' : 'kurang'} ${currentQuestion.right} sama dengan berapa?`,
                            }
                          : undefined
                      }
                    />
                  </div>

                  {/* Alat Bantu Visual Interaktif (Benda & Garis Bilangan) */}
                  <TambahKurangVisualAid
                    question={currentQuestion}
                    questionIndex={session.currentIndex}
                    maxNumber={companionSettings.maxNumber}
                    soundEnabled={companionSettings.soundEnabled}
                    autoReadQuestion={false}
                    encourageAid={
                      session.wrongChoices.length > 0 && !session.answeredCorrectly
                    }
                  />

                  {/* 3 Tombol Jawaban Pastel Besar */}
                  <div
                    role="group"
                    aria-label="Pilihan jawaban"
                    className="grid grid-cols-3 gap-3 sm:gap-4"
                  >
                    {currentQuestion.choices.map((choice, idx) => {
                      const isWrongTried = session.wrongChoices.includes(choice);
                      const isCorrectSelected =
                        session.answeredCorrectly && choice === currentQuestion.answer;
                      const isOtherAfterSolved =
                        session.answeredCorrectly && choice !== currentQuestion.answer;

                      let stateClass: string = PASTEL_CHOICE_STYLES[idx % 3].base;

                      if (isCorrectSelected) {
                        stateClass =
                          'animate-answer-correct-pop border-2 border-[#15803D] bg-[#15803D] text-white shadow-[0_4px_0_0_#14532D] scale-[1.02]';
                      } else if (isWrongTried) {
                        stateClass =
                          'border-2 border-[#F59E0B] bg-[#FEF9C3]/80 text-[#92400E] opacity-55 shadow-none cursor-not-allowed';
                      } else if (isOtherAfterSolved) {
                        stateClass =
                          'border-2 border-slate-200 bg-slate-50 text-slate-400 opacity-55 shadow-none cursor-default';
                      }

                      return (
                        <div key={choice} className="relative">
                          <AnswerStarBurst active={isCorrectSelected} burstKey={starBurstKey} />
                          <button
                            type="button"
                            disabled={isWrongTried || session.answeredCorrectly}
                            onPointerDown={() => {
                              if (!isWrongTried && !session.answeredCorrectly) {
                                audioManager.playAnswerPop(idx);
                              }
                            }}
                            onClick={() => handleAnswerChoice(choice, idx)}
                            aria-label={`Pilih jawaban ${choice}`}
                            className={`flex min-h-[72px] w-full items-center justify-center rounded-2xl text-2xl font-black tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 touch-manipulation sm:min-h-[84px] sm:text-3xl ${
                              !isWrongTried && !session.answeredCorrectly
                                ? 'cursor-pointer active:translate-y-0.5 active:shadow-none'
                                : ''
                            } ${stateClass}`}
                          >
                            {choice}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Narasi Penjelasan & Tips Konsep Lala saat Salah */}
                  {!session.answeredCorrectly && session.wrongChoices.length > 0 && (
                    <LalaExplanationCard
                      mistakeKey={`${currentQuestion.id}-w${session.wrongChoices.length}`}
                      autoNarrateWhenAutoRead
                      context={{
                        operation: currentQuestion.operator === '+' ? 'tambah' : 'kurang',
                        left: currentQuestion.left,
                        right: currentQuestion.right,
                        result: currentQuestion.result,
                        unknownSlot: currentQuestion.unknownSlot,
                        correctAnswer: currentQuestion.answer,
                        chosenAnswer:
                          session.wrongChoices[session.wrongChoices.length - 1],
                        attemptCount: session.wrongChoices.length,
                        itemName: currentQuestion.itemName,
                        itemEmoji: currentQuestion.itemEmoji,
                      }}
                    />
                  )}

                  {/* Umpan Balik Hijau & Tombol Lanjut saat Benar */}
                  {session.answeredCorrectly && (
                    <div
                      role="status"
                      className="flex flex-col items-center gap-4 rounded-2xl border border-[#86EFAC] bg-[#EFFAF3] px-5 py-4 text-center"
                    >
                      <p className="text-sm font-extrabold text-[#15803D] sm:text-base">
                        {currentQuestion.feedbackText}
                      </p>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#3B66F5] px-7 py-3 text-base font-extrabold text-white shadow-[0_4px_0_0_#2449C6] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                      >
                        {session.currentIndex >= session.questions.length - 1
                          ? 'Lihat bintangku →'
                          : 'Soal berikutnya →'}
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* STATE C: LAYAR SELESAI SESI */}
              {phase === 'completed' && completedSummary && (
                <section
                  aria-labelledby="session-complete-heading"
                  className="flex flex-col items-center py-4 text-center"
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#3B66F5] sm:text-sm">
                    Petualangan selesai!
                  </p>

                  {/* 3 Bintang Emas Besar */}
                  <div
                    aria-hidden="true"
                    className="mt-3 flex items-center justify-center gap-3"
                  >
                    <Star className="h-11 w-11 fill-[#FACC15] text-[#D97706] drop-shadow-xs sm:h-12 sm:w-12" />
                    <Star className="h-14 w-14 -translate-y-1.5 fill-[#FACC15] text-[#D97706] drop-shadow-sm sm:h-16 sm:w-16" />
                    <Star className="h-11 w-11 fill-[#FACC15] text-[#D97706] drop-shadow-xs sm:h-12 sm:w-12" />
                  </div>

                  <h2
                    id="session-complete-heading"
                    className="mt-3 text-3xl font-black text-[#1E2B48] sm:text-4xl"
                  >
                    Hore, kamu hebat!
                  </h2>

                  <p className="mt-2 max-w-md text-sm font-bold text-[#5B6B84] tabular-nums sm:text-base">
                    Kamu menyelesaikan {completedSummary.totalQuestions} soal dan mendapatkan{' '}
                    <span className="font-extrabold text-[#9A6316]">
                      +{completedSummary.sessionStars} bintang baru
                    </span>
                    ! Sekarang total bintang {activeAvatarMeta.name} ada{' '}
                    <span className="font-extrabold text-[#1E2B48]">
                      ★ {activeProfile.totalStars}
                    </span>
                    .
                  </p>

                  {/* Status Stiker Peta Bintang */}
                  <div className="mt-5 w-full max-w-md rounded-2xl border border-[#CBEED9] bg-[#EFFAF3] px-4 py-4">
                    {completedSummary.newlyUnlockedIds.length > 0 ? (
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-3 py-1 text-xs font-extrabold text-white">
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                          <span>✓ Stiker terkumpul</span>
                        </span>
                        <p className="text-sm font-extrabold text-[#14532D]">
                          Stiker baru terbuka:{' '}
                          {STAR_MAP_MILESTONES.filter((m) =>
                            completedSummary.newlyUnlockedIds.includes(m.id)
                          )
                            .map((m) => `${m.emoji} ${m.name}`)
                            .join(', ')}
                          !
                        </p>
                      </div>
                    ) : unlockedMilestones.length > 0 ? (
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#15803D]">
                          ✓ Stiker terkumpul ({unlockedMilestones.length}/
                          {STAR_MAP_MILESTONES.length})
                        </span>
                        {nextMilestone ? (
                          <p className="text-xs font-bold text-[#166534] tabular-nums">
                            Kumpulkan {nextMilestone.requiredStars - activeProfile.totalStars}{' '}
                            bintang lagi untuk membuka {nextMilestone.emoji} {nextMilestone.name}.
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-[#166534]">
                            Semua stiker Peta Bintang sudah kamu kumpulkan! Luar biasa!
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-[#166534] tabular-nums sm:text-sm">
                        Kumpulkan{' '}
                        {Math.max(0, 5 - activeProfile.totalStars)} bintang lagi untuk membuka
                        stiker pertama 🌳 Kebun Apel!
                      </p>
                    )}
                  </div>

                  {/* Pengalaman (XP) Lala */}
                  <div className="mt-4 flex w-full max-w-md flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-4 py-3 text-left">
                    <div className="text-xs font-bold text-[#1E3A8A] tabular-nums sm:text-sm">
                      <p className="font-extrabold">
                        ✨ +{completedSummary.xpGain.xpEarned} XP untuk Lala!
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                        {completedSummary.xpGain.leveledUp
                          ? `Hore! Lala naik ke Level ${completedSummary.xpGain.newLevel}! Kembang api menunggumu di profil.`
                          : `Total pengalaman Lala: ${completedSummary.xpGain.totalXp} XP (Level ${completedSummary.xpGain.newLevel}).`}
                      </p>
                    </div>
                    {completedSummary.xpGain.leveledUp && (
                      <AppLink
                        to="/"
                        onClick={() => {
                          try {
                            window.sessionStorage.setItem('scroll-to-lala-xp', '1');
                          } catch {
                            // Ignore storage errors
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-xl bg-[#3B66F5] px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#2B54DC] whitespace-nowrap"
                      >
                        Lihat kembang api →
                      </AppLink>
                    )}
                  </div>

                  {/* Rekor Waktu Terbaik per Kategori Operasi */}
                  <NewHighScoreBanner result={completedSummary.timeRecordResult ?? null} />

                  {/* Status Penguasaan Materi (Lulus / Perlu Latihan) */}
                  <MasteryStatusCard
                    topics={completedSummary.masteryTopics}
                    onRetryLabel="Ulangi Latihan Ini"
                    onRetry={() => startFreshSession(completedSummary.subMode)}
                  />

                  {/* Pulau Baru di Peta Petualangan Lala */}
                  <NewIslandUnlockBanner
                    completedSessionsCount={activeProfile.completedSessionsCount}
                  />

                  {/* Saran Latihan Berikutnya */}
                  <div className="mt-4 w-full max-w-md rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-4 py-3 text-left">
                    <div className="flex items-start gap-2.5">
                      <Sparkles
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#3B66F5]"
                        aria-hidden="true"
                      />
                      <div className="text-xs font-bold text-[#475569] sm:text-sm">
                        <p className="font-extrabold text-[#1E2B48]">Saran latihan berikutnya:</p>
                        <p className="mt-0.5">{activeSubModeConfig.nextSuggestionText}</p>
                        <button
                          type="button"
                          onClick={() =>
                            startFreshSession(activeSubModeConfig.nextSuggestionId)
                          }
                          className="mt-1.5 text-xs font-extrabold text-[#3B66F5] underline-offset-4 hover:underline cursor-pointer"
                        >
                          Coba sekarang →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Akses ke Buku Stiker Digital bila ada stiker baru siap ditempel */}
                  {getUnplacedStickerIds(activeProfile.stickerBook).length > 0 && (
                    <div className="mt-4 flex w-full max-w-md flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E6CE82] bg-[#FFFBEB] px-4 py-3 text-left">
                      <div className="flex items-center gap-2.5 text-xs font-bold text-[#7A4D0E] sm:text-sm">
                        <BookOpen className="h-4 w-4 shrink-0 text-[#9A6316]" aria-hidden="true" />
                        <span>
                          Ada {getUnplacedStickerIds(activeProfile.stickerBook).length} stiker siap
                          ditempel di Buku Stiker {activeAvatarMeta.name}!
                        </span>
                      </div>
                      <AppLink
                        to="/"
                        onClick={() => {
                          try {
                            window.sessionStorage.setItem('scroll-to-sticker-book', '1');
                          } catch {
                            // Ignore storage errors
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-xl bg-[#9A6316] px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#825210] whitespace-nowrap"
                      >
                        Tempel stiker →
                      </AppLink>
                    </div>
                  )}

                  {/* Tombol Aksi Selesai Sesi */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => startFreshSession(subMode)}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#3B66F5] px-7 py-3 text-base font-extrabold text-white shadow-[0_4px_0_0_#2449C6] transition-all hover:bg-[#2B54DC] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                    >
                      Main lagi →
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenCompanionSettings}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#D7E2F0] bg-white px-5 py-3 text-sm font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                    >
                      <Settings2 className="h-4 w-4" aria-hidden="true" />
                      <span>Pengaturan &amp; Kemajuan</span>
                    </button>
                  </div>
                </section>
              )}
            </div>

            {/* Kotak Untuk orang tua dan pendamping (Parental Gate) */}
            <ParentGateCard openRequestKey={parentGateTrigger} />
          </div>

          {/* Kolom Kanan: Sidebar Pendamping Lala */}
          <aside
            aria-label="Pendamping Lala"
            className="flex flex-col items-center gap-3.5 lg:sticky lg:top-6 lg:col-span-4"
          >
            {/* 1. Balon ucapan putih di atas kepala Lala (klik untuk mendengar suara Lala) */}
            <button
              type="button"
              onClick={handleTapLalaSidebar}
              aria-label={`Dengar ucapan Lala: ${lalaSpeech}`}
              className="relative w-full rounded-2xl border border-[#D7E2F0] bg-white px-4 py-3.5 text-center shadow-xs transition-colors hover:border-[#93B4F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
            >
              <p role="status" aria-live="polite" className="text-sm font-extrabold leading-relaxed text-[#1E2B48]">
                &ldquo;{lalaSpeech}&rdquo;
              </p>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-r border-b border-[#D7E2F0] bg-white"
              />
            </button>

            {/* 2. Ilustrasi maskot Lala */}
            <button
              type="button"
              onClick={handleTapLalaSidebar}
              aria-label="Sapa Lala untuk mendengar suaranya"
              className="rounded-3xl pt-1 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
            >
              <LalaMascot expression={lalaExpression} celebrateKey={starBurstKey} size={176} />
            </button>

            {/* 3. Label kapsul "Lala si teman hitung" */}
            <div className="inline-flex items-center rounded-full border border-[#D7E2F0] bg-white px-4 py-1.5 text-xs font-extrabold text-[#1E2B48] shadow-2xs whitespace-nowrap">
              Lala si teman hitung
            </div>

            {/* 4. Kartu hijau lembut di paling bawah */}
            <div className="w-full rounded-2xl border border-[#CBEED9] bg-[#ECFDF5] px-4 py-3.5 text-center shadow-2xs">
              <p className="text-sm font-extrabold text-[#15803D]">
                ✋ Boleh pakai jari. Boleh mencoba lagi.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="mt-auto py-6">
        <div className="mx-auto max-w-[960px] px-4 text-center text-xs font-semibold text-[#64748B] sm:px-6">
          Belajar bersama Lala <span aria-hidden="true" className="mx-1.5">·</span> Tanpa batas waktu
        </div>
      </footer>

      {phase === 'playing' && session && currentQuestion && (
        <LalaCornerGuide
          questionId={currentQuestion.id}
          wrongCount={session.wrongChoices.length}
          answered={session.answeredCorrectly}
          problem={{
            kind: currentQuestion.operator === '+' ? 'tambah' : 'kurang',
            left: currentQuestion.left,
            right: currentQuestion.right,
            result: currentQuestion.result,
            unknownSlot: currentQuestion.unknownSlot,
            emoji: currentQuestion.itemEmoji,
            itemName: currentQuestion.itemName,
          }}
        />
      )}
    </div>
  );
}
