import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Layers,
  Puzzle,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { AnimatedStoryStage } from '../components/AnimatedStoryStage';
import { AnswerStarBurst } from '../components/AnswerStarBurst';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { LalaBerbicaraBar } from '../components/LalaBerbicaraBar';
import { LalaCornerGuide } from '../components/LalaCornerGuide';
import { LalaMascot } from '../components/LalaMascot';
import { MasteryStatusCard, type MasteryTopicEntry } from '../components/MasteryStatusCard';
import { LalaSoundtrackPill } from '../components/LalaSoundtrackPill';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { AppLink } from '../context/RouterContext';
import { useProgress } from '../context/ProgressContext';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import {
  COUNTABLE_OBJECTS,
  generateMatchingRound,
  generateNilaiTempatSession,
  numberToIndonesianWords,
  type MatchingRoundData,
  type NilaiTempatQuestion,
} from '../lib/numeracyGenerator';
import type { LalaExpression } from '../types/app';
import { audioManager } from '../utils/audioManager';

type MengenalTab = 'kenal-20' | 'pasangkan' | 'nilai-tempat';

interface ConceptExample {
  id: string;
  left: number;
  right: number;
  emoji: string;
  itemName: string;
}

const ADDITION_CONCEPT_EXAMPLES: readonly ConceptExample[] = [
  { id: 'c-2-3', left: 2, right: 3, emoji: '🍎', itemName: 'apel' },
  { id: 'c-3-4', left: 3, right: 4, emoji: '🎈', itemName: 'balon' },
  { id: 'c-4-5', left: 4, right: 5, emoji: '⭐', itemName: 'bintang' },
  { id: 'c-6-3', left: 6, right: 3, emoji: '🧁', itemName: 'kue' },
  { id: 'c-5-5', left: 5, right: 5, emoji: '🍊', itemName: 'jeruk' },
] as const;

function PlaceValueBlocks({
  hundreds,
  tens,
  ones,
}: {
  hundreds: number;
  tens: number;
  ones: number;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-end justify-center gap-4 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-4 py-3.5">
      {hundreds > 0 && (
        <div className="flex flex-col items-center">
          <div className="flex flex-wrap justify-center gap-1.5">
            {Array.from({ length: hundreds }).map((_, i) => (
              <div
                key={`h-${i}`}
                className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#C4B5FD] bg-[#F5F3FF] text-xs font-black text-[#6D28D9]"
                title="1 Ratusan (100)"
              >
                100
              </div>
            ))}
          </div>
          <span className="mt-1.5 text-[11px] font-extrabold text-[#6D28D9] tabular-nums">
            {hundreds} Ratusan
          </span>
        </div>
      )}

      {tens > 0 && (
        <div className="flex flex-col items-center">
          <div className="flex flex-wrap justify-center gap-1.5">
            {Array.from({ length: tens }).map((_, i) => (
              <div
                key={`t-${i}`}
                className="flex flex-col items-center justify-center rounded-xl border-2 border-[#93C5FD] bg-[#EFF6FF] px-2 py-1.5"
                title="1 Puluhan (10)"
              >
                <div className="grid grid-cols-2 gap-0.5">
                  {Array.from({ length: 10 }).map((__, dot) => (
                    <span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-full bg-[#3B66F5]"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="mt-1 text-[10px] font-black text-[#1D4ED8]">10</span>
              </div>
            ))}
          </div>
          <span className="mt-1.5 text-[11px] font-extrabold text-[#2563EB] tabular-nums">
            {tens} Puluhan
          </span>
        </div>
      )}

      <div className="flex flex-col items-center">
        {ones > 0 ? (
          <div className="flex max-w-[140px] flex-wrap justify-center gap-1.5">
            {Array.from({ length: ones }).map((_, i) => (
              <span
                key={`o-${i}`}
                className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#FDBA74] bg-[#FFF3E6] text-[10px] font-black text-[#C2410C]"
                title="1 Satuan"
              >
                1
              </span>
            ))}
          </div>
        ) : (
          <span className="rounded-lg border border-dashed border-[#C9D8F6] bg-white px-2.5 py-1 text-xs font-bold text-[#64748B]">
            0
          </span>
        )}
        <span className="mt-1.5 text-[11px] font-extrabold text-[#C2410C] tabular-nums">
          {ones} Satuan
        </span>
      </div>
    </div>
  );
}

export function MengenalAngkaPage() {
  const {
    activeProfile,
    activeAvatarMeta,
    addStars,
    incrementCompletedSessions,
    recordLearningLog,
  } = useProgress();

  useSoundtrackIntensity('santai');

  const [activeTab, setActiveTab] = useState<MengenalTab>('kenal-20');
  const [confettiKey, setConfettiKey] = useState(0);

  // --- TAB 1: Mengenal Angka 1–20 + Animasi Konsep Penjumlahan ---
  const [selectedNum, setSelectedNum] = useState<number>(5);
  const [conceptIndex, setConceptIndex] = useState<number>(0);

  const selectedWord = useMemo(() => numberToIndonesianWords(selectedNum), [selectedNum]);
  const selectedObj = COUNTABLE_OBJECTS[(selectedNum - 1) % COUNTABLE_OBJECTS.length];
  const selectedTens = Math.floor(selectedNum / 10);
  const selectedOnes = selectedNum % 10;
  const activeConcept = ADDITION_CONCEPT_EXAMPLES[conceptIndex];

  const handleSelectNumber = (num: number) => {
    setSelectedNum(num);
    audioManager.playItemClick(num % 6);
    const word = numberToIndonesianWords(num);
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    const spoken =
      num >= 10
        ? `Angka ${num}, dibaca ${word}. Ada ${tens} puluhan dan ${ones} satuan.`
        : `Angka ${num}, dibaca ${word}.`;
    void audioManager.speakLalaQuestion(spoken);
  };

  const handleSpeakConcept = () => {
    const sum = activeConcept.left + activeConcept.right;
    const text = `Lihat ya! Mula-mula ada ${activeConcept.left} ${activeConcept.itemName}, lalu datang ${activeConcept.right} ${activeConcept.itemName} lagi. Kalau digabung semuanya jadi ${sum} ${activeConcept.itemName}!`;
    void audioManager.speakLalaQuestion(text);
  };

  // --- TAB 2: Pasangkan Gambar ke Kotak Angka (1–10) ---
  const [matchingRound, setMatchingRound] = useState<MatchingRoundData>(() =>
    generateMatchingRound(5)
  );
  const [selectedPictureId, setSelectedPictureId] = useState<string | null>(null);
  const [selectedBoxNumber, setSelectedBoxNumber] = useState<number | null>(null);
  const [matchedCounts, setMatchedCounts] = useState<number[]>([]);
  const [matchWrongAttempts, setMatchWrongAttempts] = useState<number>(0);
  const [firstTryMatchedCounts, setFirstTryMatchedCounts] = useState<number[]>([]);
  const [attemptedCounts, setAttemptedCounts] = useState<number[]>([]);
  const [matchFeedback, setMatchFeedback] = useState<{
    type: 'idle' | 'correct' | 'wrong';
    text: string;
  }>({
    type: 'idle',
    text: 'Ketuk satu kartu gambar, lalu ketuk kotak angka yang jumlahnya sama!',
  });
  const [matchCompleted, setMatchCompleted] = useState(false);

  const startNewMatchingRound = () => {
    audioManager.stopVoicePlayback();
    setMatchingRound(generateMatchingRound(5));
    setSelectedPictureId(null);
    setSelectedBoxNumber(null);
    setMatchedCounts([]);
    setMatchWrongAttempts(0);
    setFirstTryMatchedCounts([]);
    setAttemptedCounts([]);
    setMatchCompleted(false);
    setMatchFeedback({
      type: 'idle',
      text: 'Ketuk satu kartu gambar, lalu ketuk kotak angka yang jumlahnya sama!',
    });
  };

  const evaluateMatchPair = (picId: string, boxNum: number) => {
    const pic = matchingRound.pictureCards.find((p) => p.id === picId);
    if (!pic) return;

    const alreadyAttempted = attemptedCounts.includes(pic.count);
    if (!alreadyAttempted) {
      setAttemptedCounts((prev) => [...prev, pic.count]);
    }

    if (pic.count === boxNum) {
      audioManager.playCorrectChime();
      const nextMatched = [...matchedCounts, pic.count];
      setMatchedCounts(nextMatched);
      if (!alreadyAttempted) {
        setFirstTryMatchedCounts((prev) => [...prev, pic.count]);
      }
      setSelectedPictureId(null);
      setSelectedBoxNumber(null);
      setMatchFeedback({
        type: 'correct',
        text: `Pas sekali! Ada ${pic.count} (${pic.wordLabel}) ${pic.itemName}.`,
      });

      if (nextMatched.length === matchingRound.pictureCards.length) {
        setMatchCompleted(true);
        setConfettiKey((k) => k + 1);
        audioManager.playSessionCompleteFanfare();
        addStars(2);
        incrementCompletedSessions({
          starsEarned: 2,
          totalQuestions: matchingRound.pictureCards.length,
          isPerfectSession: matchWrongAttempts === 0,
        });
      }
    } else {
      audioManager.playGentleNudge();
      setMatchWrongAttempts((w) => w + 1);
      setSelectedPictureId(null);
      setSelectedBoxNumber(null);
      setMatchFeedback({
        type: 'wrong',
        text: `Belum pas nih. Yuk hitung lagi ${pic.itemName}-nya satu per satu pelan-pelan!`,
      });
    }
  };

  const handleTapPictureCard = (picId: string, count: number) => {
    if (matchedCounts.includes(count) || matchCompleted) return;
    audioManager.playItemClick(0);
    if (selectedBoxNumber !== null) {
      evaluateMatchPair(picId, selectedBoxNumber);
    } else {
      setSelectedPictureId((curr) => (curr === picId ? null : picId));
    }
  };

  const handleTapNumberBox = (boxNum: number) => {
    if (matchedCounts.includes(boxNum) || matchCompleted) return;
    audioManager.playItemClick(2);
    if (selectedPictureId !== null) {
      evaluateMatchPair(selectedPictureId, boxNum);
    } else {
      setSelectedBoxNumber((curr) => (curr === boxNum ? null : boxNum));
    }
  };

  // --- TAB 3: Membaca Bilangan & Nilai Tempat ---
  const defaultRange = activeProfile.companionSettings.maxNumber >= 100
    ? 100
    : activeProfile.companionSettings.maxNumber >= 50
      ? 50
      : 20;
  const [ntRange, setNtRange] = useState<20 | 50 | 100>(defaultRange);
  const [ntQuestions, setNtQuestions] = useState<NilaiTempatQuestion[]>(() =>
    generateNilaiTempatSession(6, defaultRange)
  );
  const [ntIndex, setNtIndex] = useState(0);
  const [ntWrongChoices, setNtWrongChoices] = useState<string[]>([]);
  const [ntAnswered, setNtAnswered] = useState(false);
  const [ntBurstKey, setNtBurstKey] = useState(0);
  const [ntFinished, setNtFinished] = useState(false);
  const [ntStarsEarned, setNtStarsEarned] = useState(0);
  const [ntFirstTryByTopic, setNtFirstTryByTopic] = useState<{
    bacaCorrect: number;
    bacaTotal: number;
    nilaiCorrect: number;
    nilaiTotal: number;
  }>({ bacaCorrect: 0, bacaTotal: 0, nilaiCorrect: 0, nilaiTotal: 0 });

  const startNewNtSession = (rangeOverride?: 20 | 50 | 100) => {
    const nextRange = rangeOverride ?? ntRange;
    audioManager.stopVoicePlayback();
    setNtRange(nextRange);
    setNtQuestions(generateNilaiTempatSession(6, nextRange));
    setNtIndex(0);
    setNtWrongChoices([]);
    setNtAnswered(false);
    setNtFinished(false);
    setNtStarsEarned(0);
    setNtFirstTryByTopic({ bacaCorrect: 0, bacaTotal: 0, nilaiCorrect: 0, nilaiTotal: 0 });
  };

  const currentNt = ntQuestions[ntIndex];

  const handleSelectNtChoice = (choice: string) => {
    if (!currentNt || ntAnswered) return;
    const isCorrect = choice === currentNt.answerLabel;

    if (isCorrect) {
      const wasFirstTry = ntWrongChoices.length === 0;
      audioManager.playCorrectChime();
      setNtAnswered(true);
      setNtBurstKey((k) => k + 1);
      addStars(1);
      setNtStarsEarned((s) => s + 1);

      setNtFirstTryByTopic((prev) => {
        if (currentNt.topicLabel === 'Membaca Bilangan') {
          return {
            ...prev,
            bacaTotal: prev.bacaTotal + 1,
            bacaCorrect: prev.bacaCorrect + (wasFirstTry ? 1 : 0),
          };
        }
        return {
          ...prev,
          nilaiTotal: prev.nilaiTotal + 1,
          nilaiCorrect: prev.nilaiCorrect + (wasFirstTry ? 1 : 0),
        };
      });

      recordLearningLog({
        equation:
          currentNt.kind === 'baca-bilangan'
            ? `Baca ${currentNt.number}`
            : currentNt.kind === 'gabung-nilai-tempat'
              ? `${currentNt.tens}P + ${currentNt.ones}S`
              : `Nilai tempat ${currentNt.number}`,
        operation: 'tambah',
        mode: 'mengenal-angka',
        selectedAnswer: currentNt.number,
        correctAnswer: currentNt.number,
        isCorrect: wasFirstTry,
      });
    } else {
      audioManager.playGentleNudge();
      if (!ntWrongChoices.includes(choice)) {
        setNtWrongChoices((prev) => [...prev, choice]);
      }
    }
  };

  const handleNextNt = () => {
    audioManager.stopVoicePlayback();
    if (ntIndex + 1 >= ntQuestions.length) {
      setNtFinished(true);
      setConfettiKey((k) => k + 1);
      audioManager.playSessionCompleteFanfare();
      const totalFirstTry = ntFirstTryByTopic.bacaCorrect + ntFirstTryByTopic.nilaiCorrect;
      incrementCompletedSessions({
        starsEarned: ntStarsEarned,
        totalQuestions: ntQuestions.length,
        isPerfectSession: totalFirstTry === ntQuestions.length,
      });
    } else {
      setNtIndex((i) => i + 1);
      setNtWrongChoices([]);
      setNtAnswered(false);
    }
  };

  const lalaExpression: LalaExpression =
    (activeTab === 'pasangkan' && (matchCompleted || matchFeedback.type === 'correct')) ||
    (activeTab === 'nilai-tempat' && (ntFinished || ntAnswered))
      ? 'celebrate'
      : (activeTab === 'pasangkan' && matchFeedback.type === 'wrong') ||
          (activeTab === 'nilai-tempat' && ntWrongChoices.length > 0)
        ? 'encourage'
        : 'idle';

  const matchingMasteryTopics: MasteryTopicEntry[] = [
    {
      id: 'pasangkan-1-10',
      label: 'Menghitung & Memasangkan Benda 1–10',
      firstTryCorrect: firstTryMatchedCounts.length,
      total: matchingRound.pictureCards.length,
    },
  ];

  const ntMasteryTopics: MasteryTopicEntry[] = [
    {
      id: 'baca-bilangan',
      label: 'Membaca Bilangan',
      firstTryCorrect: ntFirstTryByTopic.bacaCorrect,
      total: ntFirstTryByTopic.bacaTotal,
    },
    {
      id: 'nilai-tempat',
      label: ntRange >= 100 ? 'Nilai Tempat (Ratusan, Puluhan & Satuan)' : 'Nilai Tempat (Puluhan & Satuan)',
      firstTryCorrect: ntFirstTryByTopic.nilaiCorrect,
      total: ntFirstTryByTopic.nilaiTotal,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col pb-12 text-[#1E2B48]">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-[#C9D8F6] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <AppLink
              to="/"
              onClick={() => audioManager.stopVoicePlayback()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C9D8F6] bg-[#F7FAFF] px-3.5 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:bg-[#EFF6FF]"
            >
              <ArrowLeft className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
              <span>Beranda</span>
            </AppLink>
            <div>
              <h1 className="font-display text-base font-black text-[#1E2B48] sm:text-lg">
                Ruang Mengenal Angka
              </h1>
              <p className="text-[11px] font-semibold text-[#5B6B84]">
                Dasar Kelas 1 · {activeAvatarMeta.emoji} {activeAvatarMeta.name} · ★{' '}
                {activeProfile.totalStars}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <LalaSoundtrackPill compact />
            <FullscreenTogglePill compact />
            <ThemeTogglePill compact />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[960px] px-4 pt-5 sm:px-6">
        {/* 3 Clean Activity Tabs */}
        <div
          role="tablist"
          aria-label="Pilih aktivitas mengenal angka"
          className="grid grid-cols-1 gap-2 rounded-2xl border border-[#C9D8F6] bg-white p-2 shadow-[0_6px_20px_-14px_rgba(30,43,72,0.22)] sm:grid-cols-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'kenal-20'}
            onClick={() => {
              audioManager.stopVoicePlayback();
              setActiveTab('kenal-20');
            }}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer sm:text-sm ${
              activeTab === 'kenal-20'
                ? 'bg-[#3B66F5] text-white shadow-xs'
                : 'bg-[#F7FAFF] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1E2B48]'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>1. Mengenal 1–20</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pasangkan'}
            onClick={() => {
              audioManager.stopVoicePlayback();
              setActiveTab('pasangkan');
            }}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer sm:text-sm ${
              activeTab === 'pasangkan'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'bg-[#F7FAFF] text-[#475569] hover:bg-[#EFFAF3] hover:text-[#1E2B48]'
            }`}
          >
            <Puzzle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>2. Pasangkan 1–10</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nilai-tempat'}
            onClick={() => {
              audioManager.stopVoicePlayback();
              setActiveTab('nilai-tempat');
            }}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer sm:text-sm ${
              activeTab === 'nilai-tempat'
                ? 'bg-[#9A6316] text-white shadow-xs'
                : 'bg-[#F7FAFF] text-[#475569] hover:bg-[#FEF6DC] hover:text-[#1E2B48]'
            }`}
          >
            <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>3. Baca &amp; Nilai Tempat</span>
          </button>
        </div>

        {/* ============================================================
            TAB 1: MENGENAL ANGKA 1-20 & ANIMASI KONSEP PENJUMLAHAN
           ============================================================ */}
        {activeTab === 'kenal-20' && (
          <div className="mt-5 space-y-5">
            {/* Interactive Number Board 1-20 */}
            <section className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-black text-[#1E2B48] sm:text-xl">
                    Papan Mengenal Angka 1–20
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] sm:text-sm">
                    Ketuk angka mana saja untuk mendengar namanya dan melihat jumlah bendanya.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectNumber(selectedNum)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#2B54DC] cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Bacakan &ldquo;{selectedWord}&rdquo;</span>
                </button>
              </div>

              {/* Selected Number Showcase */}
              <div className="mt-4 grid grid-cols-1 items-center gap-4 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-4 sm:grid-cols-[170px_1fr]">
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#93C5FD] bg-white px-4 py-4 text-center">
                  <span className="font-display text-6xl font-black text-[#3B66F5] tabular-nums">
                    {selectedNum}
                  </span>
                  <span className="mt-1.5 text-sm font-black text-[#1E2B48]">{selectedWord}</span>
                  {selectedNum >= 10 && (
                    <span className="mt-1 rounded-full border border-[#DCE6FA] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2563EB]">
                      {selectedTens} puluhan + {selectedOnes} satuan
                    </span>
                  )}
                </div>

                <div className="flex flex-col items-center sm:items-start">
                  <p className="text-xs font-extrabold text-[#5B6B84]">
                    Jumlah benda ({selectedNum} {selectedObj.name}):
                  </p>

                  {selectedNum >= 10 ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      {Array.from({ length: selectedTens }).map((_, bundleIdx) => (
                        <div
                          key={`bundle-${bundleIdx}`}
                          className="rounded-2xl border-2 border-[#93C5FD] bg-[#EFF6FF] p-2.5"
                        >
                          <div className="grid grid-cols-5 gap-1 text-xl sm:text-2xl">
                            {Array.from({ length: 10 }).map((__, itemIdx) => (
                              <span key={itemIdx} className="leading-none">
                                {selectedObj.emoji}
                              </span>
                            ))}
                          </div>
                          <p className="mt-1.5 text-center text-[10px] font-black text-[#1D4ED8]">
                            1 Puluhan (10)
                          </p>
                        </div>
                      ))}

                      {selectedOnes > 0 && (
                        <div className="rounded-2xl border-2 border-[#FDBA74] bg-[#FFF3E6] p-2.5">
                          <div className="flex flex-wrap gap-1 text-xl sm:text-2xl">
                            {Array.from({ length: selectedOnes }).map((_, itemIdx) => (
                              <span key={itemIdx} className="leading-none">
                                {selectedObj.emoji}
                              </span>
                            ))}
                          </div>
                          <p className="mt-1.5 text-center text-[10px] font-black text-[#C2410C]">
                            {selectedOnes} Satuan
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap gap-2 rounded-2xl border border-[#DCE6FA] bg-white px-3.5 py-3 text-2xl sm:text-3xl">
                      {Array.from({ length: selectedNum }).map((_, i) => (
                        <span key={i} className="leading-none">
                          {selectedObj.emoji}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 1-20 Tactile Grid */}
              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
                {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => {
                  const isActive = num === selectedNum;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSelectNumber(num)}
                      aria-pressed={isActive}
                      className={`flex min-h-[48px] items-center justify-center rounded-2xl border-2 font-display text-lg font-black tabular-nums transition-all active:scale-95 cursor-pointer ${
                        isActive
                          ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-sm'
                          : 'border-[#DCE6FA] bg-[#F7FAFF] text-[#1E2B48] hover:border-[#93C5FD] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Interactive Addition Concept Animation */}
            <section className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BBE7CE] bg-[#EFFAF3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Konsep Penjumlahan Kelas 1
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-black text-[#1E2B48] sm:text-xl">
                    Menggabungkan Dua Kumpulan Benda
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] sm:text-sm">
                    Menjumlah berarti menggabungkan dua kelompok benda menjadi satu kelompok besar.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSpeakConcept}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-extrabold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dengarkan Lala</span>
                </button>
              </div>

              {/* Example Selector Pills */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                {ADDITION_CONCEPT_EXAMPLES.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      audioManager.playItemClick(idx);
                      setConceptIndex(idx);
                    }}
                    className={`min-h-[38px] rounded-xl border-2 px-3 py-1.5 text-xs font-black tabular-nums transition-all cursor-pointer ${
                      conceptIndex === idx
                        ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                        : 'border-[#DCE6FA] bg-[#F7FAFF] text-[#1E2B48] hover:border-[#93C5FD]'
                    }`}
                  >
                    {ex.emoji} {ex.left} + {ex.right}
                  </button>
                ))}
              </div>

              <AnimatedStoryStage
                questionId={activeConcept.id}
                operator="+"
                left={activeConcept.left}
                right={activeConcept.right}
                emoji={activeConcept.emoji}
                itemName={activeConcept.itemName}
                answered
                result={activeConcept.left + activeConcept.right}
              />
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 2: PASANGKAN GAMBAR KE KOTAK ANGKA (1-10)
           ============================================================ */}
        {activeTab === 'pasangkan' && (
          <section className="mt-5 rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <LalaMascot
                  expression={lalaExpression}
                  celebrateKey={matchedCounts.length}
                  size={72}
                />
                <div>
                  <h2 className="font-display text-lg font-black text-[#1E2B48] sm:text-xl">
                    Pasangkan Gambar ke Kotak Angka (1–10)
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] sm:text-sm">
                    {matchFeedback.text}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-1 text-xs font-black text-[#15803D] tabular-nums">
                  {matchedCounts.length} / {matchingRound.pictureCards.length} Pasang
                </span>
                <button
                  type="button"
                  onClick={startNewMatchingRound}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-[#F7FAFF] px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:bg-[#EFF6FF] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                  <span>Acak Baru</span>
                </button>
              </div>
            </div>

            {matchCompleted ? (
              <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-5 py-6 text-center">
                <LalaMascot expression="celebrate" size={96} />
                <h3 className="mt-3 font-display text-2xl font-black text-[#1E2B48]">
                  Hore! Semua Gambar Sudah Berpasangan!
                </h3>
                <p className="mt-1 text-sm font-bold text-[#15803D]">
                  Kamu hebat menghitung benda 1–10 dan mendapat +2 bintang!
                </p>

                <MasteryStatusCard
                  topics={matchingMasteryTopics}
                  onRetryLabel="Main Pasangkan Lagi"
                  onRetry={startNewMatchingRound}
                />

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={startNewMatchingRound}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#166534] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Main Ronde Baru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('nilai-tempat')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#C9D8F6] bg-white px-5 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EFF6FF] cursor-pointer"
                  >
                    <span>Lanjut ke Nilai Tempat</span>
                    <ArrowRight className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_220px]">
                {/* Left Column: Picture Group Cards */}
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#5B6B84]">
                    1. Pilih Kumpulan Gambar
                  </p>
                  {matchingRound.pictureCards.map((card) => {
                    const isMatched = matchedCounts.includes(card.count);
                    const isSelected = selectedPictureId === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => handleTapPictureCard(card.id, card.count)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                          isMatched
                            ? 'border-[#BBE7CE] bg-[#EFFAF3] opacity-75 cursor-default'
                            : isSelected
                              ? 'border-[#3B66F5] bg-[#EFF6FF] ring-2 ring-[#3B66F5]/30 cursor-pointer'
                              : 'border-[#DCE6FA] bg-[#F7FAFF] hover:border-[#93C5FD] hover:bg-white cursor-pointer'
                        }`}
                      >
                        <div className="flex flex-wrap gap-1.5 text-2xl sm:text-[26px]">
                          {Array.from({ length: card.count }).map((_, i) => (
                            <span key={i} className="leading-none">
                              {card.emoji}
                            </span>
                          ))}
                        </div>
                        {isMatched ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#15803D] px-2.5 py-1 text-xs font-black text-white tabular-nums">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            {card.count}
                          </span>
                        ) : (
                          <span className="shrink-0 text-xs font-extrabold text-[#5B6B84]">
                            {isSelected ? 'Terpilih' : 'Ketuk'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Number Boxes */}
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#5B6B84]">
                    2. Pilih Kotak Angka
                  </p>
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-1">
                    {matchingRound.numberBoxes.map((num) => {
                      const isMatched = matchedCounts.includes(num);
                      const isSelected = selectedBoxNumber === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={isMatched}
                          onClick={() => handleTapNumberBox(num)}
                          aria-pressed={isSelected}
                          className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-2 transition-all ${
                            isMatched
                              ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D] opacity-75 cursor-default'
                              : isSelected
                                ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-sm cursor-pointer'
                                : 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14] hover:border-[#D9A441] hover:bg-[#FEF3C7] cursor-pointer'
                          }`}
                        >
                          <span className="font-display text-2xl font-black tabular-nums">
                            {num}
                          </span>
                          <span
                            className={`hidden text-[11px] font-bold sm:block ${
                              isSelected ? 'text-white/90' : 'opacity-80'
                            }`}
                          >
                            {numberToIndonesianWords(num)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            TAB 3: MEMBACA BILANGAN & NILAI TEMPAT (PULUHAN / SATUAN / RATUSAN)
           ============================================================ */}
        {activeTab === 'nilai-tempat' && (
          <section className="mt-5 rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6">
            {/* Range Selector Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6FA] pb-4">
              <div>
                <h2 className="font-display text-lg font-black text-[#1E2B48] sm:text-xl">
                  Membaca Bilangan &amp; Nilai Tempat
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                  Latih membaca nama bilangan dan membedakan Puluhan &amp; Satuan secara visual.
                </p>
              </div>

              <div
                role="group"
                aria-label="Pilih rentang bilangan"
                className="flex flex-wrap gap-1.5"
              >
                {([20, 50, 100] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => startNewNtSession(r)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
                      ntRange === r
                        ? 'border-[#9A6316] bg-[#9A6316] text-white'
                        : 'border-[#DCE6FA] bg-[#F7FAFF] text-[#475569] hover:border-[#E6CE82] hover:bg-[#FEF6DC]'
                    }`}
                  >
                    {r === 20 ? '1–20 (Kelas 1)' : r === 50 ? '1–50' : '1–100+ (Ratusan)'}
                  </button>
                ))}
              </div>
            </div>

            {ntFinished ? (
              <div className="mt-6 flex flex-col items-center text-center">
                <LalaMascot expression="celebrate" size={112} />
                <h3 className="mt-3 font-display text-2xl font-black text-[#1E2B48]">
                  Hebat! Latihan Nilai Tempat Selesai!
                </h3>
                <p className="mt-1 text-sm font-bold text-[#15803D]">
                  Kamu mengumpulkan ★ {ntStarsEarned} bintang baru hari ini!
                </p>

                <MasteryStatusCard
                  topics={ntMasteryTopics}
                  onRetryLabel="Latih Lagi Nilai Tempat"
                  onRetry={() => startNewNtSession()}
                />

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startNewNtSession()}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#2B54DC] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Main Lagi</span>
                  </button>
                  <AppLink
                    to="/penjaga-angka"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-5 py-2.5 text-sm font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7]"
                  >
                    <span>Tantang Penjaga Angka</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AppLink>
                </div>
              </div>
            ) : currentNt ? (
              <div className="mt-5">
                {/* Progress Bar */}
                <div className="flex items-center justify-between text-xs font-extrabold text-[#5B6B84] tabular-nums">
                  <span>
                    Soal {ntIndex + 1} dari {ntQuestions.length} ·{' '}
                    <span className="text-[#3B66F5]">{currentNt.topicLabel}</span>
                  </span>
                  <span>★ +{ntStarsEarned}</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]">
                  <div
                    className="h-full rounded-full bg-[#3B66F5] transition-all duration-300"
                    style={{
                      width: `${Math.round(((ntIndex + (ntAnswered ? 1 : 0)) / ntQuestions.length) * 100)}%`,
                    }}
                  />
                </div>

                {/* Question Card */}
                <div className="mt-5 text-center">
                  <p className="text-sm font-extrabold text-[#475569] sm:text-base">
                    {currentNt.prompt}
                  </p>

                  {/* Big Number Highlight (hidden for gabung-nilai-tempat until solved) */}
                  {currentNt.kind !== 'gabung-nilai-tempat' ? (
                    <div className="mx-auto mt-3 inline-flex items-center justify-center rounded-3xl border-2 border-[#C9D8F6] bg-[#EFF6FF] px-8 py-4">
                      <span className="font-display text-5xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:text-6xl">
                        {currentNt.number}
                      </span>
                    </div>
                  ) : (
                    <div className="mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-3xl border-2 border-[#E6CE82] bg-[#FEF6DC] px-6 py-3.5 font-display text-2xl font-black text-[#8A5E14] sm:text-3xl">
                      <span>{currentNt.tens} Puluhan</span>
                      <span>+</span>
                      <span>{currentNt.ones} Satuan</span>
                      <span>= {ntAnswered ? currentNt.number : '?'}</span>
                    </div>
                  )}

                  {/* Visual Puluhan & Satuan Blocks */}
                  <PlaceValueBlocks
                    hundreds={currentNt.hundreds}
                    tens={currentNt.tens}
                    ones={currentNt.ones}
                  />

                  {/* Lala Voice Bar */}
                  <LalaBerbicaraBar
                    questionId={currentNt.id}
                    spokenText={currentNt.speechText}
                    canAutoRead={!ntAnswered}
                    accent="ochre"
                  />

                  {/* 3 Answer Choices */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {currentNt.choices.map((choice) => {
                      const isCorrectChoice = choice === currentNt.answerLabel;
                      const isWrongPicked = ntWrongChoices.includes(choice);
                      const isSelectedCorrect = ntAnswered && isCorrectChoice;

                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={ntAnswered || isWrongPicked}
                          onClick={() => handleSelectNtChoice(choice)}
                          className={`relative flex min-h-[64px] items-center justify-center rounded-2xl border-2 px-4 py-3 text-center font-display text-lg font-black transition-all active:scale-[0.98] ${
                            isSelectedCorrect
                              ? 'border-[#16A34A] bg-[#EFFAF3] text-[#15803D] shadow-sm'
                              : isWrongPicked
                                ? 'border-[#FDBA74] bg-[#FFF3E6] text-[#C2410C] opacity-60 cursor-not-allowed'
                                : 'border-[#C9D8F6] bg-white text-[#1E2B48] hover:border-[#3B66F5] hover:bg-[#EFF6FF] cursor-pointer'
                          }`}
                        >
                          <AnswerStarBurst active={isSelectedCorrect} burstKey={ntBurstKey} />
                          <span>{choice}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Gentle Feedback / Next Button */}
                  {ntAnswered ? (
                    <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] p-4">
                      <LalaMascot expression="celebrate" celebrateKey={ntBurstKey} size={76} />
                      <p className="text-sm font-extrabold text-[#15803D]">
                        {currentNt.feedbackText}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextNt}
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#15803D] px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#166534] cursor-pointer"
                      >
                        <span>
                          {ntIndex + 1 >= ntQuestions.length ? 'Lihat Hasil' : 'Soal Berikutnya'}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : ntWrongChoices.length > 0 ? (
                    <div className="mt-4 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-3 text-xs font-bold text-[#8A5E14] sm:text-sm">
                      💡 Petunjuk Lala: {currentNt.hintText}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </section>
        )}
      </main>

      {activeTab === 'nilai-tempat' && !ntFinished && currentNt && (
        <LalaCornerGuide
          questionId={currentNt.id}
          wrongCount={ntWrongChoices.length}
          answered={ntAnswered}
          problem={{
            kind: 'nilai-tempat',
            number: currentNt.number,
            hundreds: currentNt.hundreds,
            tens: currentNt.tens,
            ones: currentNt.ones,
            focus:
              currentNt.kind === 'baca-bilangan'
                ? 'baca'
                : currentNt.kind === 'cari-puluhan'
                  ? 'puluhan'
                  : currentNt.kind === 'cari-satuan'
                    ? 'satuan'
                    : currentNt.kind === 'cari-ratusan'
                      ? 'ratusan'
                      : 'gabung',
          }}
        />
      )}
    </div>
  );
}
