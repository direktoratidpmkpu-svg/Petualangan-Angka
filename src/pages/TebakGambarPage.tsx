import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Images,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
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
import { NewIslandUnlockBanner } from '../components/NewIslandUnlockBanner';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { LalaCornerGuide } from '../components/LalaCornerGuide';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import {
  LALA_TEBAK_GAMBAR_CHEERS,
  TEBAK_GAMBAR_FILTER_OPTIONS,
  TEBAK_GAMBAR_SESSION_LENGTH,
  type TebakGambarFilter,
  type TebakGambarQuestion,
} from '../constants/tebakGambar';
import { useProgress } from '../context/ProgressContext';
import { AppLink, useRouter } from '../context/RouterContext';
import {
  generateTebakGambarSession,
  splitCountIntoVisualRows,
} from '../lib/tebakGambarGenerator';
import { audioManager } from '../utils/audioManager';
import type { LalaExpression, OperationCategory, SessionXpGainResult } from '../types/app';

const CHOICE_LETTERS = ['A', 'B', 'C'] as const;

const CHOICE_IDLE_STYLES = [
  'border-2 border-[#93C5FD] bg-[#EFF6FF] shadow-[0_5px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  'border-2 border-[#FDBA74] bg-[#FFF3E6] shadow-[0_5px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  'border-2 border-[#86EFAC] bg-[#ECFDF5] shadow-[0_5px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
] as const;

const OPERATION_LABELS: Record<OperationCategory, string> = {
  tambah: 'Penjumlahan',
  kurang: 'Pengurangan',
  kali: 'Perkalian',
  bagi: 'Pembagian',
};

function buildSpokenQuestionText(question: TebakGambarQuestion): string {
  const opWord =
    question.operation === 'tambah'
      ? 'tambah'
      : question.operation === 'kurang'
        ? 'kurang'
        : question.operation === 'kali'
          ? 'dikali'
          : 'dibagi';
  return `${question.left} ${opWord} ${question.right} sama dengan berapa? Pilih kartu gambar ${question.item.spokenPlural} yang jumlahnya pas.`;
}

function EmojiVisualGrid({
  emoji,
  count,
  showNumbers,
}: {
  emoji: string;
  count: number;
  showNumbers: boolean;
}) {
  const rows = splitCountIntoVisualRows(count);
  let runningIndex = 0;

  return (
    <div className="flex flex-col items-center justify-center gap-1.5 py-1">
      {rows.map((rowCount, rowIdx) => (
        <div key={rowIdx} className="flex items-center justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: rowCount }).map((_, itemIdx) => {
            runningIndex += 1;
            const currentNumber = runningIndex;
            return (
              <span
                key={`${rowIdx}-${itemIdx}`}
                className="animate-item-pop inline-flex flex-col items-center leading-none"
                style={{ animationDelay: `${Math.min(currentNumber * 22, 220)}ms` }}
              >
                <span
                  aria-hidden="true"
                  className={
                    count <= 6
                      ? 'text-[1.85rem] sm:text-[2.1rem]'
                      : 'text-[1.45rem] sm:text-[1.7rem]'
                  }
                >
                  {emoji}
                </span>
                {showNumbers && (
                  <span className="mt-0.5 text-[10px] font-black text-[#5B6B84] tabular-nums">
                    {currentNumber}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function VisualEquationHint({ question }: { question: TebakGambarQuestion }) {
  const { operation, left, right, item } = question;

  if (operation === 'tambah') {
    return (
      <div className="mt-4 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-3 text-center">
        <p className="text-xs font-bold text-[#5B6B84]">
          Bantu hitung: gabungkan {left} {item.name} dan {right} {item.name}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[#C9D8F6] bg-white px-3 py-1.5">
            {Array.from({ length: left }).map((_, idx) => (
              <span key={`l-${idx}`} className="text-lg leading-none" aria-hidden="true">
                {item.emoji}
              </span>
            ))}
          </div>
          <span className="text-lg font-black text-[#3B66F5]" aria-hidden="true">
            +
          </span>
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[#C9D8F6] bg-white px-3 py-1.5">
            {Array.from({ length: right }).map((_, idx) => (
              <span key={`r-${idx}`} className="text-lg leading-none" aria-hidden="true">
                {item.emoji}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (operation === 'kurang') {
    const remaining = left - right;
    return (
      <div className="mt-4 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-3 text-center">
        <p className="text-xs font-bold text-[#5B6B84]">
          Bantu hitung: mula-mula {left} {item.name}, lalu {right} diambil (yang pudar)
        </p>
        <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-white px-3.5 py-2">
          {Array.from({ length: left }).map((_, idx) => {
            const isTaken = idx >= remaining;
            return (
              <span
                key={`s-${idx}`}
                aria-hidden="true"
                className={`text-lg leading-none transition-opacity ${
                  isTaken ? 'opacity-25 grayscale' : 'opacity-100'
                }`}
              >
                {item.emoji}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  if (operation === 'kali') {
    return (
      <div className="mt-4 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-3 text-center">
        <p className="text-xs font-bold text-[#5B6B84]">
          Bantu hitung: ada {left} kelompok, masing-masing berisi {right} {item.name}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: left }).map((_, gIdx) => (
            <div
              key={`g-${gIdx}`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#EDD8AD] bg-[#FCF4E3] px-2.5 py-1.5"
            >
              {Array.from({ length: right }).map((__, iIdx) => (
                <span key={`gi-${gIdx}-${iIdx}`} className="text-base leading-none" aria-hidden="true">
                  {item.emoji}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Bagi
  const perGroup = Math.floor(left / right);
  return (
    <div className="mt-4 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-3 text-center">
      <p className="text-xs font-bold text-[#5B6B84]">
        Bantu hitung: {left} {item.name} dibagi sama rata ke {right} kotak. Berapa isi 1 kotak?
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: right }).map((_, gIdx) => (
          <div
            key={`d-${gIdx}`}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 ${
              gIdx === 0
                ? 'border-[#3B66F5] bg-[#EFF6FF]'
                : 'border-[#DCE6FA] bg-white opacity-60'
            }`}
          >
            {Array.from({ length: perGroup }).map((__, iIdx) => (
              <span key={`di-${gIdx}-${iIdx}`} className="text-base leading-none" aria-hidden="true">
                {item.emoji}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TebakGambarPage() {
  const { navigate } = useRouter();
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    updateCompanionSettings,
    addStars,
    recordOperationResult,
    recordLearningLog,
    incrementCompletedSessions,
  } = useProgress();

  const { companionSettings } = activeProfile;
  const sessionLength = Math.max(
    5,
    Math.min(10, companionSettings.questionsPerSession || TEBAK_GAMBAR_SESSION_LENGTH)
  );

  const [filter, setFilter] = useState<TebakGambarFilter>('campur');
  const [questions, setQuestions] = useState<TebakGambarQuestion[]>(() =>
    generateTebakGambarSession('campur', sessionLength, companionSettings.maxNumber)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongCounts, setWrongCounts] = useState<number[]>([]);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [showVisualAid, setShowVisualAid] = useState(false);

  const [sessionStars, setSessionStars] = useState(0);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [hadAnyMistakeInSession, setHadAnyMistakeInSession] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [xpGain, setXpGain] = useState<SessionXpGainResult | null>(null);

  useSoundtrackIntensity(
    isCompleted
      ? 'santai'
      : filter === 'kali-bagi'
        ? currentIndex >= 2
          ? 'tangkas'
          : 'seru'
        : currentIndex >= 3
          ? 'seru'
          : 'santai'
  );

  const [lalaExpression, setLalaExpression] = useState<LalaExpression>('idle');
  const [lalaBubble, setLalaBubble] = useState(
    'Hitung soalnya pelan-pelan, lalu pilih kartu gambar yang jumlahnya cocok ya!'
  );
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  const loggedFirstAttemptRef = useRef<boolean>(false);
  const currentQuestion = questions[currentIndex] ?? null;

  const startFreshSession = useCallback(
    (nextFilter: TebakGambarFilter) => {
      audioManager.stopVoicePlayback();
      const nextQuestions = generateTebakGambarSession(
        nextFilter,
        sessionLength,
        companionSettings.maxNumber
      );
      setFilter(nextFilter);
      setQuestions(nextQuestions);
      setCurrentIndex(0);
      setWrongCounts([]);
      setAnsweredCorrectly(false);
      setShowVisualAid(false);
      setSessionStars(0);
      setFirstTryCorrectCount(0);
      setHadAnyMistakeInSession(false);
      setIsCompleted(false);
      setXpGain(null);
      setStarBurstKey(0);
      loggedFirstAttemptRef.current = false;
      setLalaExpression('idle');
      setLalaBubble(
        `Yuk ${activeAvatarMeta.name}, hitung soalnya lalu pilih kartu gambar yang jumlahnya tepat!`
      );
    },
    [activeAvatarMeta.name, companionSettings.maxNumber, sessionLength]
  );

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      audioManager.stopAll();
    };
  }, []);

  // Reset smoothly if avatar changes
  const prevAvatarRef = useRef(activeAvatarId);
  useEffect(() => {
    if (prevAvatarRef.current !== activeAvatarId) {
      prevAvatarRef.current = activeAvatarId;
      startFreshSession(filter);
    }
  }, [activeAvatarId, filter, startFreshSession]);

  const handleSelectChoice = useCallback(
    (chosenCount: number, choiceIndex: number) => {
      if (!currentQuestion || answeredCorrectly || isCompleted) return;
      if (wrongCounts.includes(chosenCount)) return;

      audioManager.playAnswerPop(choiceIndex, { fromClickFallback: true });
      audioManager.stopVoicePlayback();

      const isCorrect = chosenCount === currentQuestion.answer;
      const equationLabel = `${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ? (${currentQuestion.item.emoji})`;

      if (isCorrect) {
        const isFirstTry = wrongCounts.length === 0;
        setAnsweredCorrectly(true);
        setSessionStars((prev) => prev + 1);
        if (isFirstTry) {
          setFirstTryCorrectCount((prev) => prev + 1);
        }

        addStars(1);
        recordOperationResult(currentQuestion.operation, isFirstTry, true);

        if (!loggedFirstAttemptRef.current) {
          loggedFirstAttemptRef.current = true;
          recordLearningLog({
            equation: equationLabel,
            operation: currentQuestion.operation,
            mode: 'tebak-gambar',
            selectedAnswer: chosenCount,
            correctAnswer: currentQuestion.answer,
            isCorrect: true,
          });
        }

        setStarBurstKey((k) => k + 1);
        setLalaExpression('celebrate');
        const cheer =
          LALA_TEBAK_GAMBAR_CHEERS[currentIndex % LALA_TEBAK_GAMBAR_CHEERS.length];
        setLalaBubble(
          `${cheer} ${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right} = ${currentQuestion.answer} ${currentQuestion.item.name}!`
        );
        audioManager.playCorrectChime();
      } else {
        setWrongCounts((prev) => [...prev, chosenCount]);
        setHadAnyMistakeInSession(true);

        if (!loggedFirstAttemptRef.current) {
          loggedFirstAttemptRef.current = true;
          recordLearningLog({
            equation: equationLabel,
            operation: currentQuestion.operation,
            mode: 'tebak-gambar',
            selectedAnswer: chosenCount,
            correctAnswer: currentQuestion.answer,
            isCorrect: false,
          });
        }

        setLalaExpression('encourage');
        setLalaBubble(
          `Hampir! Kartu tadi berisi ${chosenCount} ${currentQuestion.item.name}. Yuk hitung lagi hasil ${currentQuestion.left} ${currentQuestion.operatorSymbol} ${currentQuestion.right}!`
        );
        audioManager.playGentleNudge();
      }
    },
    [
      addStars,
      answeredCorrectly,
      currentIndex,
      currentQuestion,
      isCompleted,
      recordLearningLog,
      recordOperationResult,
      wrongCounts,
    ]
  );

  const handleNextQuestion = useCallback(() => {
    audioManager.stopVoicePlayback();

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setWrongCounts([]);
      setAnsweredCorrectly(false);
      setShowVisualAid(false);
      loggedFirstAttemptRef.current = false;
      setLalaExpression('idle');
      setLalaBubble('Ayo lihat soal berikutnya! Hitung gambarnya dengan teliti ya.');
      return;
    }

    // Complete session
    const gain = incrementCompletedSessions({
      starsEarned: sessionStars,
      totalQuestions: questions.length,
      isPerfectSession: !hadAnyMistakeInSession,
    });
    setXpGain(gain);
    setIsCompleted(true);
    setConfettiKey((k) => k + 1);
    setLalaExpression('celebrate');
    setLalaBubble(
      !hadAnyMistakeInSession
        ? `Wah sempurna! Semua ${questions.length} soal Tebak Gambar terjawab tanpa salah!`
        : `Hore! Kamu berhasil menuntaskan ${questions.length} soal Tebak Gambar dan mengumpulkan ${sessionStars} bintang!`
    );
    audioManager.playSessionCompleteFanfare();
  }, [
    currentIndex,
    hadAnyMistakeInSession,
    incrementCompletedSessions,
    questions.length,
    sessionStars,
  ]);

  // Keyboard shortcuts: 1/2/3 or A/B/C to pick card, Enter/Space to go next
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isCompleted || !currentQuestion) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (answeredCorrectly && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        handleNextQuestion();
        return;
      }

      if (!answeredCorrectly) {
        const lower = event.key.toLowerCase();
        const idx: 0 | 1 | 2 | null =
          lower === '1' || lower === 'a'
            ? 0
            : lower === '2' || lower === 'b'
              ? 1
              : lower === '3' || lower === 'c'
                ? 2
                : null;
        if (idx !== null) {
          event.preventDefault();
          audioManager.playAnswerPop(idx);
          handleSelectChoice(currentQuestion.choiceCounts[idx], idx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [answeredCorrectly, currentQuestion, handleNextQuestion, handleSelectChoice, isCompleted]);

  const handleOpenLalaProfile = () => {
    try {
      window.sessionStorage.setItem('scroll-to-lala-xp', '1');
    } catch {
      // Ignore storage access errors
    }
    navigate('/');
  };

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
        {/* Page Heading + Segmented Operation Filter */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9A6316]">
              <span>KUIS VISUAL ·</span>
              <AvatarPortrait
                avatarId={activeAvatarId}
                equipped={activeProfile.avatarWardrobe?.equipped}
                size="xs"
              />
              <span>{activeAvatarMeta.name}</span>
            </div>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-[#1E2B48] sm:text-[1.85rem]">
              <Images className="h-6 w-6 shrink-0 text-[#9A6316]" aria-hidden="true" />
              <span>Tebak Gambar</span>
            </h1>
          </div>

          {/* Interactive Operation Filter Bar */}
          <div
            role="group"
            aria-label="Pilih jenis operasi untuk Tebak Gambar"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#DCE6FA] bg-white p-1.5 shadow-2xs"
          >
            {TEBAK_GAMBAR_FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => startFreshSession(opt.id)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#9A6316] text-white shadow-2xs'
                      : 'text-[#5B6B84] hover:bg-[#FCF4E3] hover:text-[#1E2B48]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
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
            <p className="text-xs font-extrabold text-[#3B66F5]">Lala menemanimu</p>
            <p className="mt-0.5 text-sm font-bold leading-snug text-[#1E2B48] sm:text-[15px]">
              {lalaBubble}
            </p>
          </div>
        </section>

        {isCompleted ? (
          /* Session Completion Summary Card */
          <section
            aria-labelledby="tebak-gambar-complete-heading"
            className="rounded-[26px] border border-[#BBE7CE] bg-white p-6 text-center shadow-[0_6px_0_0_#D8E4FA] sm:p-8"
          >
            <div className="mx-auto flex justify-center">
              <LalaMascot expression="celebrate" size={142} />
            </div>

            <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#15803D]">
              Sesi Tebak Gambar Selesai
            </p>
            <h2
              id="tebak-gambar-complete-heading"
              className="mt-1 text-2xl font-black text-[#1E2B48] sm:text-3xl"
            >
              Hebat sekali, {activeAvatarMeta.name}!
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-[#5B6B84]">
              Kamu berhasil mencocokkan semua hasil operasi dengan gambar emoji yang tepat.
            </p>

            {/* Clean Numeric Summary Strip */}
            <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-2xl border border-[#DCE6FA] bg-[#F3F7FF] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#5B6B84]">Langsung tepat</p>
                <p className="mt-1 text-xl font-black text-[#1E2B48]">
                  {firstTryCorrectCount}/{questions.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#8A5E14]">Bintang sesi</p>
                <p className="mt-1 text-xl font-black text-[#9A6316]">+{sessionStars} ★</p>
              </div>
              <div className="rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-3.5">
                <p className="text-[11px] font-bold text-[#15803D]">XP Lala</p>
                <p className="mt-1 text-xl font-black text-[#15803D]">
                  +{xpGain?.xpEarned ?? 0}
                </p>
              </div>
            </div>

            {xpGain?.leveledUp && (
              <div className="mx-auto mt-5 flex max-w-lg flex-col items-center justify-between gap-3 rounded-2xl border border-[#EDD8AD] bg-[#FCF4E3] px-4 py-3.5 sm:flex-row sm:text-left">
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

            <div className="mx-auto flex justify-center">
              <NewIslandUnlockBanner
                completedSessionsCount={activeProfile.completedSessionsCount}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startFreshSession(filter)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[16px] bg-[#9A6316] px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all hover:bg-[#825210] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Main Lagi</span>
              </button>

              <AppLink
                to="/"
                className="inline-flex min-h-[46px] items-center justify-center rounded-[16px] border border-[#DCE6FA] bg-[#F3F7FF] px-6 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#DCE6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap"
              >
                Kembali ke Beranda
              </AppLink>
            </div>
          </section>
        ) : (
          currentQuestion && (
            /* Main Interactive Question Stage */
            <section
              aria-label={`Soal ${currentIndex + 1} dari ${questions.length}`}
              className="rounded-[26px] border border-[#DCE6FA] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-7"
            >
              {/* Progress Bar Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#5B6B84] tabular-nums">
                  <span>
                    Soal {currentIndex + 1} dari {questions.length}
                  </span>
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <span>{OPERATION_LABELS[currentQuestion.operation]}</span>
                </p>

                <p className="text-xs font-extrabold text-[#9A6316] tabular-nums">
                  Bintang sesi: {sessionStars} ★
                </p>
              </div>

              <div
                role="progressbar"
                aria-valuenow={currentIndex + (answeredCorrectly ? 1 : 0)}
                aria-valuemin={0}
                aria-valuemax={questions.length}
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF4FD]"
              >
                <div
                  className="h-full rounded-full bg-[#9A6316] transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((currentIndex + (answeredCorrectly ? 1 : 0)) / questions.length) * 100
                    )}%`,
                  }}
                />
              </div>

              {/* Focal Math Equation Display */}
              <div className="mt-5 rounded-[22px] border border-[#EDD8AD] bg-[#FCF4E3] px-4 py-6 text-center sm:px-6 sm:py-7">
                <p className="text-xs font-extrabold text-[#9A6316] sm:text-sm">
                  Pilih gambar dengan jumlah {currentQuestion.item.name} yang sesuai!
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:gap-4 sm:text-5xl">
                  <span>{currentQuestion.left}</span>
                  <span className="text-[#9A6316]">{currentQuestion.operatorSymbol}</span>
                  <span>{currentQuestion.right}</span>
                  <span className="text-[#5B6B84]">=</span>
                  <span
                    className={`inline-flex min-w-[68px] items-center justify-center rounded-2xl border-2 px-3 py-1 transition-colors ${
                      answeredCorrectly
                        ? 'border-[#15803D] bg-[#EFFAF3] text-[#15803D]'
                        : 'border-[#EDD8AD] bg-white text-[#9A6316]'
                    }`}
                  >
                    {answeredCorrectly ? currentQuestion.answer : '?'}
                  </span>
                </div>

                {/* Fitur Lala Berbicara + tombol Bantu hitung */}
                <LalaBerbicaraBar
                  questionId={currentQuestion.id}
                  accent="ochre"
                  canAutoRead={!answeredCorrectly && !isCompleted}
                  spokenText={buildSpokenQuestionText(currentQuestion)}
                  extraControl={
                    <button
                      type="button"
                      onClick={() => setShowVisualAid((prev) => !prev)}
                      aria-pressed={showVisualAid}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap ${
                        showVisualAid
                          ? 'border-[#9A6316] bg-[#9A6316] text-white'
                          : 'border-[#EDD8AD] bg-white text-[#7A4D0E] hover:bg-[#FEF6DC]'
                      }`}
                    >
                      {showVisualAid ? (
                        <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{showVisualAid ? 'Sembunyikan bantuan' : 'Bantu hitung'}</span>
                    </button>
                  }
                />

                {showVisualAid && <VisualEquationHint question={currentQuestion} />}
              </div>

              {/* 3 Tactile Emoji Picture Choice Cards */}
              <div
                role="group"
                aria-label="Pilihan kartu gambar emoji"
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
                {currentQuestion.choiceCounts.map((count, idx) => {
                  const isCorrectCard = answeredCorrectly && count === currentQuestion.answer;
                  const isWrongCard = wrongCounts.includes(count);
                  const isDimmed = answeredCorrectly && !isCorrectCard;
                  const showCountHelperNumbers =
                    showVisualAid || isCorrectCard || isWrongCard;

                  let cardClasses: string = CHOICE_IDLE_STYLES[idx % CHOICE_IDLE_STYLES.length];
                  if (isCorrectCard) {
                    cardClasses =
                      'border-2 border-[#15803D] bg-[#EFFAF3] shadow-[0_5px_0_0_#BBE7CE] ring-2 ring-[#86EFAC]/60';
                  } else if (isWrongCard) {
                    cardClasses =
                      'border-2 border-[#FCD34D] bg-[#FFFBEB] opacity-80 shadow-none';
                  } else if (isDimmed) {
                    cardClasses =
                      'border-2 border-[#DCE6FA] bg-[#F8FBFF] opacity-55 shadow-none';
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-choice-${idx}`}
                      type="button"
                      disabled={answeredCorrectly || isWrongCard}
                      onPointerDown={() => {
                        if (!answeredCorrectly && !isWrongCard) {
                          audioManager.playAnswerPop(idx);
                        }
                      }}
                      onClick={() => handleSelectChoice(count, idx)}
                      aria-label={`Pilihan ${CHOICE_LETTERS[idx]}: gambar ${count} ${currentQuestion.item.name}`}
                      className={`relative flex min-h-[168px] flex-col items-center justify-between rounded-[22px] p-4 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 sm:min-h-[188px] ${
                        !answeredCorrectly && !isWrongCard
                          ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 active:scale-[0.99]'
                          : 'cursor-default'
                      } ${cardClasses}`}
                    >
                      <AnswerStarBurst active={isCorrectCard} burstKey={starBurstKey} />

                      {/* Top row: quiet letter label */}
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-black text-[#5B6B84]">
                          {CHOICE_LETTERS[idx]}
                        </span>
                        {isCorrectCard && (
                          <CheckCircle2
                            className="h-5 w-5 text-[#15803D]"
                            aria-hidden="true"
                          />
                        )}
                        {isWrongCard && (
                          <XCircle
                            className="h-5 w-5 text-[#B45309]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {/* Center: countable emoji arrangement */}
                      <div className="my-auto flex w-full items-center justify-center py-2">
                        <EmojiVisualGrid
                          emoji={currentQuestion.item.emoji}
                          count={count}
                          showNumbers={showCountHelperNumbers}
                        />
                      </div>

                      {/* Bottom status footer (dual-coded text + icon when revealed) */}
                      <div className="min-h-[24px] w-full pt-1">
                        {isCorrectCard ? (
                          <p className="text-xs font-extrabold text-[#15803D] tabular-nums">
                            {count} {currentQuestion.item.name} · Benar!
                          </p>
                        ) : isWrongCard ? (
                          <p className="text-xs font-extrabold text-[#B45309] tabular-nums">
                            Ada {count} {currentQuestion.item.name} · Coba lagi
                          </p>
                        ) : (
                          <p className="text-[11px] font-bold text-[#64748B]">
                            Ketuk jika jumlahnya pas
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Narasi Penjelasan & Tips Konsep Lala saat Salah */}
              {!answeredCorrectly && wrongCounts.length > 0 && (
                <div className="mt-5">
                  <LalaExplanationCard
                    mistakeKey={`${currentQuestion.id}-w${wrongCounts.length}`}
                    autoNarrateWhenAutoRead
                    context={{
                      operation: currentQuestion.operation,
                      left: currentQuestion.left,
                      right: currentQuestion.right,
                      result: currentQuestion.answer,
                      correctAnswer: currentQuestion.answer,
                      chosenAnswer: wrongCounts[wrongCounts.length - 1],
                      attemptCount: wrongCounts.length,
                      itemName: currentQuestion.item.name,
                      itemEmoji: currentQuestion.item.emoji,
                      isVisualPictureChoice: true,
                    }}
                  />
                </div>
              )}

              {/* Next Question Action Bar */}
              {answeredCorrectly && (
                <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-4 py-3.5 sm:flex-row sm:px-5">
                  <div className="flex items-center gap-2.5 text-center sm:text-left">
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[#15803D]"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-extrabold text-[#14532D] tabular-nums">
                      Betul! {currentQuestion.left} {currentQuestion.operatorSymbol}{' '}
                      {currentQuestion.right} = {currentQuestion.answer}{' '}
                      {currentQuestion.item.name} {currentQuestion.item.emoji}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[14px] bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {currentIndex + 1 < questions.length
                        ? 'Soal Berikutnya'
                        : 'Lihat Hasil'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )
        )}
      </main>

      {!isCompleted && currentQuestion && (
        <LalaCornerGuide
          questionId={currentQuestion.id}
          wrongCount={wrongCounts.length}
          answered={answeredCorrectly}
          problem={
            currentQuestion.operation === 'tambah'
              ? {
                  kind: 'tambah',
                  left: currentQuestion.left,
                  right: currentQuestion.right,
                  result: currentQuestion.answer,
                  emoji: currentQuestion.item.emoji,
                  itemName: currentQuestion.item.name,
                }
              : currentQuestion.operation === 'kurang'
                ? {
                    kind: 'kurang',
                    left: currentQuestion.left,
                    right: currentQuestion.right,
                    result: currentQuestion.answer,
                    emoji: currentQuestion.item.emoji,
                    itemName: currentQuestion.item.name,
                  }
                : currentQuestion.operation === 'kali'
                  ? {
                      kind: 'kali',
                      groups: currentQuestion.left,
                      perGroup: currentQuestion.right,
                      total: currentQuestion.answer,
                      emoji: currentQuestion.item.emoji,
                      itemName: currentQuestion.item.name,
                    }
                  : {
                      kind: 'bagi',
                      total: currentQuestion.left,
                      baskets: currentQuestion.right,
                      perBasket: currentQuestion.answer,
                      emoji: currentQuestion.item.emoji,
                      itemName: currentQuestion.item.name,
                    }
          }
        />
      )}
    </div>
  );
}
