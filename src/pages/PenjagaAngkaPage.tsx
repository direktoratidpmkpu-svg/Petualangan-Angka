import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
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
  generatePenjagaAngkaSession,
  type PenjagaDifficulty,
  type PenjagaQuestion,
} from '../lib/numeracyGenerator';
import { audioManager } from '../utils/audioManager';

function PenjagaAngkaAvatar({ mood }: { mood: 'ready' | 'hit' | 'defeated' }) {
  return (
    <svg
      viewBox="0 0 160 150"
      className={`h-28 w-28 shrink-0 transition-transform duration-300 sm:h-32 sm:w-32 ${
        mood === 'hit' ? 'scale-95 -rotate-3' : mood === 'defeated' ? 'scale-105' : ''
      }`}
      role="img"
      aria-label="Penjaga Angka yang ramah"
    >
      {/* Soft floating halo */}
      <circle
        cx="80"
        cy="78"
        r="58"
        fill={mood === 'defeated' ? '#FEF6DC' : '#EFF6FF'}
        stroke={mood === 'defeated' ? '#E6CE82' : '#93C5FD'}
        strokeWidth="3"
      />

      {/* Crown on top */}
      <path
        d="M52 38 L60 18 L73 30 L80 14 L87 30 L100 18 L108 38 Z"
        fill="#FACC15"
        stroke="#B45309"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Friendly Owl-Guardian Body */}
      <rect
        x="42"
        y="38"
        width="76"
        height="76"
        rx="28"
        fill={mood === 'hit' ? '#60A5FA' : '#3B66F5'}
        stroke="#1E3A8A"
        strokeWidth="3"
      />

      {/* Belly Shield with Math Symbols */}
      <rect
        x="56"
        y="80"
        width="48"
        height="30"
        rx="12"
        fill="#EFF6FF"
        stroke="#93C5FD"
        strokeWidth="2"
      />
      <text
        x="80"
        y="100"
        textAnchor="middle"
        fontSize="14"
        fontWeight="900"
        fill="#1D4ED8"
        fontFamily="Nunito, sans-serif"
      >
        + − 10
      </text>

      {/* Eyes */}
      <circle cx="64" cy="60" r="10" fill="#FFFFFF" />
      <circle cx="96" cy="60" r="10" fill="#FFFFFF" />
      {mood === 'defeated' ? (
        <>
          <path
            d="M58 60 Q64 53 70 60"
            fill="none"
            stroke="#1E2B48"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M90 60 Q96 53 102 60"
            fill="none"
            stroke="#1E2B48"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : mood === 'hit' ? (
        <>
          <circle cx="64" cy="60" r="5" fill="#1E2B48" />
          <circle cx="96" cy="60" r="5" fill="#1E2B48" />
          <circle cx="62" cy="58" r="1.8" fill="#FFFFFF" />
          <circle cx="94" cy="58" r="1.8" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="65" cy="60" r="4.5" fill="#1E2B48" />
          <circle cx="95" cy="60" r="4.5" fill="#1E2B48" />
          <circle cx="66.5" cy="58.5" r="1.6" fill="#FFFFFF" />
          <circle cx="96.5" cy="58.5" r="1.6" fill="#FFFFFF" />
        </>
      )}

      {/* Mouth / Cheerful Smile */}
      {mood === 'hit' ? (
        <ellipse cx="80" cy="72" rx="5" ry="4" fill="#FEF6DC" stroke="#1E2B48" strokeWidth="2" />
      ) : (
        <path
          d="M72 70 Q80 78 88 70"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}

      {/* Friendly Cheeks */}
      <circle cx="52" cy="69" r="4.5" fill="#FCA5A5" opacity="0.8" />
      <circle cx="108" cy="69" r="4.5" fill="#FCA5A5" opacity="0.8" />

      {/* Sparkles when defeated */}
      {mood === 'defeated' && (
        <>
          <text x="24" y="42" fontSize="18">
            ✨
          </text>
          <text x="124" y="44" fontSize="18">
            🌟
          </text>
        </>
      )}
    </svg>
  );
}

const DIFFICULTY_META: readonly {
  id: PenjagaDifficulty;
  label: string;
  desc: string;
}[] = [
  { id: 'santai', label: 'Santai (Kelas 1)', desc: 'Angka 1–12 & puluhan dasar' },
  { id: 'seru', label: 'Seru', desc: 'Angka 1–20 & puluhan 10–29' },
  { id: 'hebat', label: 'Hebat', desc: 'Angka 1–50 & tantangan lengkap' },
] as const;

export function PenjagaAngkaPage() {
  const {
    activeProfile,
    activeAvatarMeta,
    addStars,
    incrementCompletedSessions,
    recordLearningLog,
  } = useProgress();

  const [difficulty, setDifficulty] = useState<PenjagaDifficulty>('santai');
  const [phase, setPhase] = useState<'intro' | 'battle' | 'victory'>('intro');
  const [questions, setQuestions] = useState<PenjagaQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [bossHp, setBossHp] = useState(6);
  const [maxHp, setMaxHp] = useState(6);
  const [bossMessage, setBossMessage] = useState(
    'Halo petualang cilik! Jawab 6 soal dengan tenang untuk membuka gerbang kastil angka!'
  );
  const [burstKey, setBurstKey] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [categoryStats, setCategoryStats] = useState<
    Record<'Penjumlahan' | 'Pengurangan' | 'Nilai Tempat', { firstTry: number; total: number }>
  >({
    Penjumlahan: { firstTry: 0, total: 0 },
    Pengurangan: { firstTry: 0, total: 0 },
    'Nilai Tempat': { firstTry: 0, total: 0 },
  });

  useSoundtrackIntensity(phase === 'battle' ? 'seru' : 'santai');

  const startBattle = (diffOverride?: PenjagaDifficulty) => {
    const chosen = diffOverride ?? difficulty;
    audioManager.stopVoicePlayback();
    audioManager.playItemClick(2);
    const list = generatePenjagaAngkaSession(
      chosen,
      activeProfile.companionSettings.maxNumber
    );
    setDifficulty(chosen);
    setQuestions(list);
    setCurrentIndex(0);
    setWrongChoices([]);
    setAnswered(false);
    setBossHp(list.length);
    setMaxHp(list.length);
    setCategoryStats({
      Penjumlahan: { firstTry: 0, total: 0 },
      Pengurangan: { firstTry: 0, total: 0 },
      'Nilai Tempat': { firstTry: 0, total: 0 },
    });
    setBossMessage(
      'Siap berhitung bersama Lala? Tidak ada batas waktu, kerjakan pelan-pelan ya!'
    );
    setPhase('battle');
  };

  const currentQ = questions[currentIndex];
  const hpPercent = maxHp > 0 ? Math.max(0, Math.round((bossHp / maxHp) * 100)) : 0;

  const handleSelectChoice = (value: number) => {
    if (!currentQ || answered) return;

    if (value === currentQ.answer) {
      const wasFirstTry = wrongChoices.length === 0;
      audioManager.playCorrectChime();
      setAnswered(true);
      setBurstKey((k) => k + 1);
      setBossHp((hp) => Math.max(0, hp - 1));
      setBossMessage(currentQ.bossReactionOnHit);
      addStars(1);

      setCategoryStats((prev) => ({
        ...prev,
        [currentQ.category]: {
          firstTry: prev[currentQ.category].firstTry + (wasFirstTry ? 1 : 0),
          total: prev[currentQ.category].total + 1,
        },
      }));

      recordLearningLog({
        equation: currentQ.equationDisplay.replace('= ?', `= ${currentQ.answer}`),
        operation: currentQ.operationLog,
        mode: 'penjaga-angka',
        selectedAnswer: value,
        correctAnswer: currentQ.answer,
        isCorrect: wasFirstTry,
      });
    } else {
      audioManager.playGentleNudge();
      if (!wrongChoices.includes(value)) {
        setWrongChoices((prev) => [...prev, value]);
      }
      setBossMessage('Belum tepat, tidak apa-apa! Coba lihat petunjuk Lala di bawah ya.');
    }
  };

  const handleNext = () => {
    audioManager.stopVoicePlayback();
    if (currentIndex + 1 >= questions.length) {
      setPhase('victory');
      setConfettiKey((k) => k + 1);
      audioManager.playSessionCompleteFanfare();
      // Victory bonus +2 stars (in addition to 1 per question = 8 stars total)
      addStars(2);
      const totalFirstTry =
        categoryStats.Penjumlahan.firstTry +
        categoryStats.Pengurangan.firstTry +
        categoryStats['Nilai Tempat'].firstTry;
      incrementCompletedSessions({
        starsEarned: questions.length + 2,
        totalQuestions: questions.length,
        isPerfectSession: totalFirstTry === questions.length,
      });
    } else {
      setCurrentIndex((i) => i + 1);
      setWrongChoices([]);
      setAnswered(false);
    }
  };

  const masteryTopics = useMemo<MasteryTopicEntry[]>(
    () => [
      {
        id: 'penjumlahan',
        label: 'Penjumlahan',
        firstTryCorrect: categoryStats.Penjumlahan.firstTry,
        total: categoryStats.Penjumlahan.total,
      },
      {
        id: 'pengurangan',
        label: 'Pengurangan',
        firstTryCorrect: categoryStats.Pengurangan.firstTry,
        total: categoryStats.Pengurangan.total,
      },
      {
        id: 'nilai-tempat',
        label: 'Nilai Tempat (Puluhan & Satuan)',
        firstTryCorrect: categoryStats['Nilai Tempat'].firstTry,
        total: categoryStats['Nilai Tempat'].total,
      },
    ],
    [categoryStats]
  );

  return (
    <div className="flex min-h-screen flex-col pb-12 text-[#1E2B48]">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#C9D8F6] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-[920px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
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
                Misi Penjaga Angka
              </h1>
              <p className="text-[11px] font-semibold text-[#5B6B84]">
                Tantangan Seru Tanpa Batas Waktu · {activeAvatarMeta.emoji} {activeAvatarMeta.name}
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

      <main className="mx-auto w-full max-w-[920px] px-4 pt-5 sm:px-6">
        {phase === 'intro' && (
          <section className="rounded-3xl border border-[#C9D8F6] bg-white p-6 text-center shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-8">
            <div className="flex items-center justify-center gap-4">
              <LalaMascot expression="idle" size={96} />
              <PenjagaAngkaAvatar mood="ready" />
            </div>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1 text-xs font-extrabold text-[#8A5E14]">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Final Boss Ramah Anak · 6 Soal Tenang
            </div>

            <h2 className="mt-3 font-display text-2xl font-black text-[#1E2B48] sm:text-3xl">
              Taklukkan Perisai Penjaga Angka!
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm font-semibold leading-relaxed text-[#5B6B84]">
              Setiap jawaban benar mengurangi perisai HP Penjaga Angka. Tidak ada penghitung waktu
              dan salah menjawab tidak mengurangi poin — belajar tetap tenang dan ceria!
            </p>

            {/* Difficulty Selection */}
            <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DIFFICULTY_META.map((item) => {
                const isSelected = difficulty === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDifficulty(item.id)}
                    aria-pressed={isSelected}
                    className={`rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#3B66F5] bg-[#EFF6FF] shadow-xs'
                        : 'border-[#DCE6FA] bg-[#F7FAFF] hover:border-[#93C5FD]'
                    }`}
                  >
                    <p className="text-sm font-black text-[#1E2B48]">{item.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">{item.desc}</p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => startBattle()}
              className="mt-6 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-7 py-3 text-base font-extrabold text-white shadow-sm transition-colors hover:bg-[#2B54DC] cursor-pointer"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span>Mulai Misi Penjaga Angka</span>
            </button>
          </section>
        )}

        {phase === 'battle' && currentQ && (
          <div className="space-y-4">
            {/* Boss Status Card with Animated HP Bar */}
            <section className="rounded-3xl border border-[#C9D8F6] bg-white p-4 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-5">
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <PenjagaAngkaAvatar mood={answered ? 'hit' : 'ready'} />

                <div className="w-full min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg font-black text-[#1E2B48]">
                        Penjaga Angka
                      </span>
                      <span className="rounded-full border border-[#DCE6FA] bg-[#F7FAFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B66F5]">
                        Ronde {currentIndex + 1}/{maxHp}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-black text-[#C2410C] tabular-nums">
                      <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
                      Perisai HP: {bossHp} / {maxHp}
                    </span>
                  </div>

                  {/* HP Progress Bar */}
                  <div
                    role="progressbar"
                    aria-label="Sisa HP Penjaga Angka"
                    aria-valuenow={bossHp}
                    aria-valuemin={0}
                    aria-valuemax={maxHp}
                    className="mt-2 h-4 w-full overflow-hidden rounded-full border border-[#FDBA74] bg-[#FFF3E6] p-0.5"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#F59E0B] transition-all duration-500"
                      style={{ width: `${hpPercent}%` }}
                    />
                  </div>

                  {/* Boss Speech Bubble */}
                  <div className="mt-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-3.5 py-2.5 text-xs font-bold text-[#475569] sm:text-sm">
                    “{bossMessage}”
                  </div>
                </div>
              </div>
            </section>

            {/* Question Card */}
            <section className="rounded-3xl border border-[#C9D8F6] bg-white p-5 text-center shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6">
              <span className="inline-flex items-center rounded-full border border-[#DCE6FA] bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#2563EB]">
                {currentQ.category}
              </span>

              <p className="mt-2.5 text-xs font-bold text-[#5B6B84] sm:text-sm">
                {currentQ.promptText}
              </p>

              <div className="mx-auto mt-3.5 inline-flex items-center justify-center rounded-3xl border-2 border-[#C9D8F6] bg-[#F7FAFF] px-7 py-4">
                <span className="font-display text-3xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:text-4xl">
                  {answered
                    ? currentQ.equationDisplay.replace('?', String(currentQ.answer))
                    : currentQ.equationDisplay}
                </span>
              </div>

              <LalaBerbicaraBar
                questionId={currentQ.id}
                spokenText={currentQ.speechText}
                canAutoRead={!answered}
                accent="blue"
              />

              {/* 3 Choices */}
              <div className="mt-5 grid grid-cols-3 gap-3">
                {currentQ.choices.map((choice) => {
                  const isCorrectChoice = choice === currentQ.answer;
                  const isWrongPicked = wrongChoices.includes(choice);
                  const isSelectedCorrect = answered && isCorrectChoice;

                  return (
                    <button
                      key={choice}
                      type="button"
                      disabled={answered || isWrongPicked}
                      onClick={() => handleSelectChoice(choice)}
                      className={`relative flex min-h-[68px] items-center justify-center rounded-2xl border-2 font-display text-2xl font-black tabular-nums transition-all active:scale-95 sm:text-3xl ${
                        isSelectedCorrect
                          ? 'border-[#16A34A] bg-[#EFFAF3] text-[#15803D] shadow-sm'
                          : isWrongPicked
                            ? 'border-[#FDBA74] bg-[#FFF3E6] text-[#C2410C] opacity-55 cursor-not-allowed'
                            : 'border-[#C9D8F6] bg-white text-[#1E2B48] hover:border-[#3B66F5] hover:bg-[#EFF6FF] cursor-pointer'
                      }`}
                    >
                      <AnswerStarBurst active={isSelectedCorrect} burstKey={burstKey} />
                      <span>{choice}</span>
                    </button>
                  );
                })}
              </div>

              {answered ? (
                <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] p-4">
                  <LalaMascot expression="celebrate" celebrateKey={burstKey} size={76} />
                  <p className="text-sm font-extrabold text-[#15803D]">
                    Tepat! Perisai Penjaga Angka berkurang 1 HP!
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#15803D] px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#166534] cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 >= questions.length
                        ? 'Buka Gerbang Kemenangan!'
                        : 'Lanjut Ronde Berikutnya'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : wrongChoices.length > 0 ? (
                <div className="mt-4 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-3 text-xs font-bold text-[#8A5E14] sm:text-sm">
                  💡 Petunjuk Lala: {currentQ.hintText}
                </div>
              ) : null}
            </section>
          </div>
        )}

        {phase === 'victory' && (
          <section className="flex flex-col items-center rounded-3xl border border-[#E6CE82] bg-white p-6 text-center shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-8">
            <div className="flex items-center justify-center gap-4">
              <LalaMascot expression="celebrate" size={96} />
              <PenjagaAngkaAvatar mood="defeated" />
            </div>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-1 text-xs font-black text-[#8A5E14]">
              <Crown className="h-4 w-4" aria-hidden="true" />
              Penjaga Angka Berhasil Ditaklukkan!
            </div>

            <h2 className="mt-3 font-display text-2xl font-black text-[#1E2B48] sm:text-3xl">
              Luar Biasa, {activeAvatarMeta.name}!
            </h2>
            <p className="mt-1.5 max-w-md text-sm font-bold text-[#15803D]">
              Gerbang Kastil Angka terbuka! Kamu mendapat ★ {questions.length + 2} bintang dan XP
              baru bersama Lala!
            </p>

            <MasteryStatusCard
              title="Ringkasan Penguasaan Misi Penjaga Angka"
              topics={masteryTopics}
              onRetryLabel="Tantang Ulang Penjaga Angka"
              onRetry={() => startBattle()}
            />

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => startBattle()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#2B54DC] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Main Misi Lagi</span>
              </button>
              <AppLink
                to="/"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#C9D8F6] bg-[#F7FAFF] px-5 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EFF6FF]"
              >
                <span>Kembali ke Beranda</span>
              </AppLink>
            </div>
          </section>
        )}
      </main>

      {phase === 'battle' && currentQ && (
        <LalaCornerGuide
          questionId={currentQ.id}
          wrongCount={wrongChoices.length}
          answered={answered}
          problem={
            currentQ.category === 'Penjumlahan'
              ? {
                  kind: 'tambah',
                  left: currentQ.left,
                  right: currentQ.right,
                  result: currentQ.answer,
                  emoji: '⭐',
                  itemName: 'bintang',
                }
              : currentQ.category === 'Pengurangan'
                ? {
                    kind: 'kurang',
                    left: currentQ.left,
                    right: currentQ.right,
                    result: currentQ.answer,
                    emoji: '⭐',
                    itemName: 'bintang',
                  }
                : {
                    kind: 'nilai-tempat',
                    number: currentQ.answer,
                    hundreds: 0,
                    tens: currentQ.left,
                    ones: currentQ.right,
                    focus: 'gabung',
                  }
          }
        />
      )}
    </div>
  );
}
