import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  HelpCircle,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { AnswerStarBurst } from '../components/AnswerStarBurst';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { InteractiveClock } from '../components/InteractiveClock';
import { LalaMascot } from '../components/LalaMascot';
import { LalaSoundtrackPill } from '../components/LalaSoundtrackPill';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import {
  buildSetClockFeedbackHint,
  CLOCK_QUIZ_LEVEL_OPTIONS,
  format24HourDigitalClock,
  formatDigitalClock,
  formatIndonesianClockDetail,
  formatIndonesianClockPhrase,
  generateClockQuizSession,
  generateClockSetSession,
  getClockHandGuide,
  LALA_DAILY_ROUTINES,
  normalizeHour12,
  normalizeMinute60,
  PERIOD_META,
  type ClockQuizLevel,
  type ClockQuizQuestion,
  type ClockSetChallenge,
  type TimeOfDayPeriod,
} from '../lib/clockGenerator';
import type { LalaExpression } from '../types/app';
import { audioManager } from '../utils/audioManager';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';

type WaktuTab = 'belajar' | 'kuis-baca' | 'atur-jam';

const MINUTE_PRESETS = [
  { minute: 0, label: ':00', subLabel: 'Tepat' },
  { minute: 15, label: ':15', subLabel: 'Seperempat' },
  { minute: 30, label: ':30', subLabel: 'Setengah' },
  { minute: 45, label: ':45', subLabel: 'Lewat 45' },
] as const;

export function MengenalWaktuPage() {
  const { activeProfile, activeAvatarMeta, addStars, incrementCompletedSessions } = useProgress();

  useSoundtrackIntensity('santai');

  const [activeTab, setActiveTab] = useState<WaktuTab>('belajar');
  const [confettiKey, setConfettiKey] = useState(0);

  // --- TAB 1: Belajar Jam (Eksplorasi Interaktif & Jadwal Lala) ---
  const [exploreHour, setExploreHour] = useState<number>(7);
  const [exploreMinute, setExploreMinute] = useState<number>(0);
  const [explorePeriod, setExplorePeriod] = useState<TimeOfDayPeriod>('pagi');
  const [exploreInteractiveHand, setExploreInteractiveHand] = useState<'hour' | 'minute'>('hour');
  const [exploreShowHelpers, setExploreShowHelpers] = useState<boolean>(true);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>('sarapan');
  const [exploreCelebrateKey, setExploreCelebrateKey] = useState(0);

  const exploreGuide = useMemo(
    () => getClockHandGuide(exploreHour, exploreMinute),
    [exploreHour, exploreMinute]
  );
  const activeRoutine = useMemo(
    () => LALA_DAILY_ROUTINES.find((r) => r.id === activeRoutineId) ?? null,
    [activeRoutineId]
  );

  const handleAdjustExploreHour = (delta: number) => {
    setExploreHour((prev) => normalizeHour12(prev + delta));
    setActiveRoutineId(null);
    audioManager.playItemClick(delta > 0 ? 2 : 1);
  };

  const handleSelectExploreMinute = (minute: number) => {
    setExploreMinute(normalizeMinute60(minute));
    setActiveRoutineId(null);
    audioManager.playItemClick(3);
  };

  const handleSelectRoutine = (routineId: string) => {
    const routine = LALA_DAILY_ROUTINES.find((r) => r.id === routineId);
    if (!routine) return;
    setExploreHour(routine.hour);
    setExploreMinute(routine.minute);
    setExplorePeriod(routine.period);
    setActiveRoutineId(routine.id);
    setExploreCelebrateKey((k) => k + 1);
    audioManager.playStickerChime(1);
    void audioManager.speakLalaQuestion(routine.story);
  };

  const handleSpeakExploreTime = () => {
    const detail = formatIndonesianClockDetail(exploreHour, exploreMinute);
    const periodLabel = PERIOD_META[explorePeriod].label.toLowerCase();
    const spoken = activeRoutine
      ? activeRoutine.story
      : `Sekarang ${detail} ${periodLabel}. ${exploreGuide.shortHandText}, dan ${exploreGuide.longHandText}.`;
    void audioManager.speakLalaQuestion(spoken);
  };

  // --- TAB 2: Kuis Baca Jam ---
  const [quizLevel, setQuizLevel] = useState<ClockQuizLevel>('jam-tepat');
  const [quizShowHelpers, setQuizShowHelpers] = useState<boolean>(true);
  const [quizQuestions, setQuizQuestions] = useState<ClockQuizQuestion[]>(() =>
    generateClockQuizSession('jam-tepat', 6)
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizWrongIds, setQuizWrongIds] = useState<string[]>([]);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizStarsEarned, setQuizStarsEarned] = useState(0);
  const [quizHadMistake, setQuizHadMistake] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizXpEarned, setQuizXpEarned] = useState(0);
  const [quizCelebrateKey, setQuizCelebrateKey] = useState(0);
  const [quizBurstKey, setQuizBurstKey] = useState(0);

  const currentQuizQuestion = quizQuestions[quizIndex] ?? null;

  const startQuizSession = (level: ClockQuizLevel) => {
    setQuizLevel(level);
    setQuizQuestions(generateClockQuizSession(level, 6));
    setQuizIndex(0);
    setQuizWrongIds([]);
    setQuizAnswered(false);
    setQuizStarsEarned(0);
    setQuizHadMistake(false);
    setQuizCompleted(false);
    setQuizXpEarned(0);
    audioManager.stopAll();
  };

  const handleQuizAnswer = (choiceId: string) => {
    if (!currentQuizQuestion || quizAnswered) return;
    if (choiceId === currentQuizQuestion.correctChoiceId) {
      setQuizAnswered(true);
      setQuizStarsEarned((s) => s + 1);
      setQuizCelebrateKey((k) => k + 1);
      setQuizBurstKey((k) => k + 1);
      addStars(1);
      audioManager.playCorrectChime();
    } else {
      setQuizHadMistake(true);
      setQuizWrongIds((prev) => (prev.includes(choiceId) ? prev : [...prev, choiceId]));
      audioManager.playGentleNudge();
    }
  };

  const handleNextQuizQuestion = () => {
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((i) => i + 1);
      setQuizWrongIds([]);
      setQuizAnswered(false);
    } else {
      const xpResult = incrementCompletedSessions({
        starsEarned: quizStarsEarned,
        totalQuestions: quizQuestions.length,
        isPerfectSession: !quizHadMistake,
        correctAnswersCount: quizQuestions.length,
      });
      setQuizXpEarned(xpResult.xpEarned);
      setQuizCompleted(true);
      setConfettiKey((k) => k + 1);
      audioManager.playSessionCompleteFanfare();
    }
  };

  const quizLalaExpression: LalaExpression = quizAnswered
    ? 'celebrate'
    : quizWrongIds.length > 0
      ? 'encourage'
      : 'idle';

  // --- TAB 3: Atur Jarum Jam ---
  const [setLevel, setSetLevel] = useState<ClockQuizLevel>('jam-tepat');
  const [setChallenges, setSetChallenges] = useState<ClockSetChallenge[]>(() =>
    generateClockSetSession('jam-tepat', 5)
  );
  const [setIndex, setSetIndex] = useState(0);
  const [userHour, setUserHour] = useState<number>(() => setChallenges[0]?.startHour ?? 12);
  const [userMinute, setUserMinute] = useState<number>(() => setChallenges[0]?.startMinute ?? 0);
  const [setInteractiveHand, setSetInteractiveHand] = useState<'hour' | 'minute'>('hour');
  const [setHint, setSetHint] = useState<string | null>(null);
  const [setAnswered, setSetAnswered] = useState(false);
  const [setStarsEarned, setSetStarsEarned] = useState(0);
  const [setHadMistake, setSetHadMistake] = useState(false);
  const [setCompleted, setSetCompleted] = useState(false);
  const [setXpEarned, setSetXpEarned] = useState(0);
  const [setCelebrateKey, setSetCelebrateKey] = useState(0);
  const [setBurstKey, setSetBurstKey] = useState(0);

  const currentSetChallenge = setChallenges[setIndex] ?? null;

  const startSetSession = (level: ClockQuizLevel) => {
    const nextChallenges = generateClockSetSession(level, 5);
    setSetLevel(level);
    setSetChallenges(nextChallenges);
    setSetIndex(0);
    setUserHour(nextChallenges[0]?.startHour ?? 12);
    setUserMinute(nextChallenges[0]?.startMinute ?? 0);
    setSetInteractiveHand('hour');
    setSetHint(null);
    setSetAnswered(false);
    setSetStarsEarned(0);
    setSetHadMistake(false);
    setSetCompleted(false);
    setSetXpEarned(0);
    audioManager.stopAll();
  };

  const handleCheckSetClock = () => {
    if (!currentSetChallenge || setAnswered) return;
    const isMatch =
      normalizeHour12(userHour) === normalizeHour12(currentSetChallenge.targetHour) &&
      normalizeMinute60(userMinute) === normalizeMinute60(currentSetChallenge.targetMinute);

    if (isMatch) {
      setSetAnswered(true);
      setSetHint(null);
      setSetStarsEarned((s) => s + 1);
      setSetCelebrateKey((k) => k + 1);
      setSetBurstKey((k) => k + 1);
      addStars(1);
      audioManager.playCorrectChime();
    } else {
      setSetHadMistake(true);
      setSetHint(
        buildSetClockFeedbackHint({
          currentHour: userHour,
          currentMinute: userMinute,
          targetHour: currentSetChallenge.targetHour,
          targetMinute: currentSetChallenge.targetMinute,
        })
      );
      audioManager.playGentleNudge();
    }
  };

  const handleNextSetChallenge = () => {
    if (setIndex + 1 < setChallenges.length) {
      const nextIdx = setIndex + 1;
      const nextItem = setChallenges[nextIdx];
      setSetIndex(nextIdx);
      setUserHour(nextItem.startHour);
      setUserMinute(nextItem.startMinute);
      setSetInteractiveHand('hour');
      setSetHint(null);
      setSetAnswered(false);
    } else {
      const xpResult = incrementCompletedSessions({
        starsEarned: setStarsEarned,
        totalQuestions: setChallenges.length,
        isPerfectSession: !setHadMistake,
        correctAnswersCount: setChallenges.length,
      });
      setSetXpEarned(xpResult.xpEarned);
      setSetCompleted(true);
      setConfettiKey((k) => k + 1);
      audioManager.playSessionCompleteFanfare();
    }
  };

  const setLalaExpression: LalaExpression = setAnswered
    ? 'celebrate'
    : setHint
      ? 'encourage'
      : 'idle';

  return (
    <div className="flex min-h-screen flex-col pb-12 text-[#1E2B48]">
      <ConfettiBurst burstKey={confettiKey} />

      {/* Header Atas */}
      <header className="sticky top-0 z-30 border-b border-[#DCE6FA] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[880px] items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <AppLink
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5]"
          >
            <ArrowLeft className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
            <span>Beranda</span>
          </AppLink>

          <div className="flex items-center gap-1.5 text-center">
            <Clock className="h-4 w-4 text-[#3B66F5] sm:h-5 sm:w-5" aria-hidden="true" />
            <h1 className="font-display text-sm font-black tracking-tight text-[#1E2B48] sm:text-base">
              Mengenal Waktu
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <LalaSoundtrackPill compact />
            <FullscreenTogglePill compact />
            <ThemeTogglePill compact />
            <span
              aria-label={`Bintang ${activeAvatarMeta.name}: ${activeProfile.totalStars}`}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-2.5 text-xs font-extrabold text-[#8A5E14] tabular-nums"
            >
              <span aria-hidden="true">★</span>
              <span>{activeProfile.totalStars}</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-6 px-4 pt-5 sm:px-6">
        {/* Pilihan 3 Tab Aktivitas Mengenal Waktu */}
        <nav
          aria-label="Pilih aktivitas Mengenal Waktu"
          className="grid grid-cols-3 gap-2.5 rounded-3xl border border-[#C9D8F6] bg-white p-2 shadow-[0_4px_0_0_#D8E4FA]"
        >
          {(
            [
              { id: 'belajar', label: 'Belajar Jam', icon: Clock, badge: 'Eksplorasi' },
              { id: 'kuis-baca', label: 'Kuis Baca Jam', icon: HelpCircle, badge: '6 Soal' },
              { id: 'atur-jam', label: 'Atur Jarum', icon: Compass, badge: 'Interaktif' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  audioManager.stopAll();
                  audioManager.playItemClick(1);
                }}
                aria-pressed={active}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:flex-row sm:gap-2 ${
                  active
                    ? 'bg-[#3B66F5] text-white shadow-xs'
                    : 'bg-[#F8FBFF] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1E2B48]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold leading-tight sm:text-sm">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ============================================================
            TAB 1: BELAJAR JAM (EKSPLORASI INTERAKTIF & JADWAL LALA)
           ============================================================ */}
        {activeTab === 'belajar' && (
          <div className="flex flex-col gap-6">
            <section
              aria-labelledby="belajar-jam-heading"
              className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_5px_0_0_#D8E4FA] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="belajar-jam-heading"
                    className="text-lg font-black tracking-tight text-[#1E2B48] sm:text-xl"
                  >
                    Putar Jam Bersama Lala
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] sm:text-sm">
                    Ketuk angka di jam atau tombol di samping untuk melihat cara kerja jarum jam.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6FA] bg-[#F8FBFF] px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exploreShowHelpers}
                    onChange={(e) => setExploreShowHelpers(e.target.checked)}
                    className="h-4 w-4 accent-[#3B66F5]"
                  />
                  <span>Angka menit (00–55)</span>
                </label>
              </div>

              <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                {/* Kiri: Jam Analog Interaktif */}
                <div className="flex flex-col items-center gap-3 md:col-span-6">
                  <InteractiveClock
                    hour={exploreHour}
                    minute={exploreMinute}
                    period={explorePeriod}
                    showMinuteHelpers={exploreShowHelpers}
                    interactiveHand={exploreInteractiveHand}
                    onSelectHour={(h) => {
                      setExploreHour(h);
                      setActiveRoutineId(null);
                      audioManager.playItemClick(2);
                    }}
                    onSelectMinute={handleSelectExploreMinute}
                    size={268}
                  />

                  {/* Pengalih jarum yang digerakkan saat mengetuk angka jam */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExploreInteractiveHand('hour')}
                      aria-pressed={exploreInteractiveHand === 'hour'}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold cursor-pointer ${
                        exploreInteractiveHand === 'hour'
                          ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                          : 'border-[#C9D8F6] bg-[#EFF6FF] text-[#1E3A8A]'
                      }`}
                    >
                      <span>Ketuk angka → Jarum Pendek</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExploreInteractiveHand('minute')}
                      aria-pressed={exploreInteractiveHand === 'minute'}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold cursor-pointer ${
                        exploreInteractiveHand === 'minute'
                          ? 'border-[#EA580C] bg-[#EA580C] text-white'
                          : 'border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412]'
                      }`}
                    >
                      <span>Ketuk angka → Jarum Panjang</span>
                    </button>
                  </div>
                </div>

                {/* Kanan: Tampilan Digital, Bacaan Bahasa Indonesia, Kontrol & Penjelasan */}
                <div className="flex flex-col gap-4 md:col-span-6">
                  <div className="rounded-3xl border border-[#E6CE82] bg-[#FFFDF7] p-4 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <span className="font-display text-4xl font-black tracking-wider text-[#1E2B48] tabular-nums sm:text-5xl">
                        {formatDigitalClock(exploreHour, exploreMinute)}
                      </span>
                      <span
                        className={`rounded-xl border px-2.5 py-1 text-xs font-extrabold ${PERIOD_META[explorePeriod].badgeBorder} ${PERIOD_META[explorePeriod].badgeBg} ${PERIOD_META[explorePeriod].badgeText}`}
                      >
                        {PERIOD_META[explorePeriod].emoji} {PERIOD_META[explorePeriod].label}
                      </span>
                      {format24HourDigitalClock(exploreHour, exploreMinute, explorePeriod) !==
                        formatDigitalClock(exploreHour, exploreMinute) && (
                        <span className="rounded-xl border border-[#DCE6FA] bg-white px-2.5 py-1 text-xs font-extrabold text-[#5B6B84] tabular-nums">
                          24 jam: {format24HourDigitalClock(exploreHour, exploreMinute, explorePeriod)}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-base font-black text-[#3B66F5]">
                      {formatIndonesianClockDetail(exploreHour, exploreMinute)}
                    </p>

                    <button
                      type="button"
                      onClick={handleSpeakExploreTime}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-2xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>Dengar Lala Membacakan</span>
                    </button>
                  </div>

                  {/* Penjelasan Warna Jarum */}
                  <div className="space-y-2 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-3.5 text-xs font-bold leading-relaxed text-[#475569]">
                    <p className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#3B66F5]"
                      />
                      <span>{exploreGuide.shortHandText}.</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#EA580C]"
                      />
                      <span>{exploreGuide.longHandText}.</span>
                    </p>
                  </div>

                  {/* Kontrol Cepat Jam & Menit */}
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleAdjustExploreHour(-1)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-2 text-xs font-extrabold text-[#1E3A8A] transition-colors hover:bg-[#DBEAFE] cursor-pointer"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                        <span>Mundur 1 Jam</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustExploreHour(1)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-2 text-xs font-extrabold text-[#1E3A8A] transition-colors hover:bg-[#DBEAFE] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Maju 1 Jam</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {MINUTE_PRESETS.map((preset) => {
                        const active = exploreMinute === preset.minute;
                        return (
                          <button
                            key={preset.minute}
                            type="button"
                            onClick={() => handleSelectExploreMinute(preset.minute)}
                            aria-pressed={active}
                            className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border px-2 py-1.5 transition-colors cursor-pointer ${
                              active
                                ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-2xs'
                                : 'border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412] hover:bg-[#FFEDD5]'
                            }`}
                          >
                            <span className="text-sm font-black tabular-nums">{preset.label}</span>
                            <span className="text-[10px] font-bold opacity-90">
                              {preset.subLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Jadwal Harian Lala (Pagi · Siang · Sore · Malam) */}
            <section
              aria-labelledby="jadwal-lala-heading"
              className="rounded-3xl border border-[#BBE7CE] bg-[#EFFAF3] p-5 shadow-[0_5px_0_0_#D1FAE5] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <LalaMascot
                    expression={activeRoutine ? 'celebrate' : 'idle'}
                    celebrateKey={exploreCelebrateKey}
                    size={76}
                  />
                  <div>
                    <h2
                      id="jadwal-lala-heading"
                      className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg"
                    >
                      Jadwal Sehari-hari Lala
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-[#15803D] sm:text-sm">
                      {activeRoutine
                        ? activeRoutine.story
                        : 'Ketuk kegiatan Lala untuk melihat jam berapa biasanya dilakukan!'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {LALA_DAILY_ROUTINES.map((routine) => {
                  const selected = activeRoutineId === routine.id;
                  const pMeta = PERIOD_META[routine.period];
                  return (
                    <button
                      key={routine.id}
                      type="button"
                      onClick={() => handleSelectRoutine(routine.id)}
                      aria-pressed={selected}
                      className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-2 border-[#15803D] bg-white shadow-xs'
                          : 'border-[#BBE7CE] bg-white/90 hover:border-[#15803D]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span aria-hidden="true" className="text-xl leading-none">
                          {routine.emoji}
                        </span>
                        <span
                          className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-extrabold ${pMeta.badgeBorder} ${pMeta.badgeBg} ${pMeta.badgeText}`}
                        >
                          {pMeta.label}
                        </span>
                      </div>
                      <span className="mt-1 text-base font-black text-[#1E2B48] tabular-nums">
                        {format24HourDigitalClock(routine.hour, routine.minute, routine.period)}
                      </span>
                      <span className="text-xs font-bold leading-snug text-[#5B6B84]">
                        {routine.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 border-t border-[#CBEED9] pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('kuis-baca')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#15803D] px-5 py-2 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-[#166534] cursor-pointer"
                >
                  <span>Siap Coba Kuis Baca Jam!</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 2: KUIS BACA JAM
           ============================================================ */}
        {activeTab === 'kuis-baca' && (
          <section
            aria-label="Kuis Membaca Jam"
            className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-6"
          >
            {/* Pemilih Tahap Kuis */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6FA] pb-4">
              <div className="flex flex-wrap gap-2">
                {CLOCK_QUIZ_LEVEL_OPTIONS.map((opt) => {
                  const active = quizLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => startQuizSession(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                          : 'border-[#DCE6FA] bg-[#F8FBFF] text-[#475569] hover:border-[#93C5FD]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          active ? 'bg-white/20 text-white' : 'bg-[#EFF6FF] text-[#3B66F5]'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5B6B84] cursor-pointer">
                <input
                  type="checkbox"
                  checked={quizShowHelpers}
                  onChange={(e) => setQuizShowHelpers(e.target.checked)}
                  className="h-4 w-4 accent-[#3B66F5]"
                />
                <span>Bantu angka menit</span>
              </label>
            </div>

            {quizCompleted ? (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <LalaMascot expression="celebrate" celebrateKey={confettiKey} size={148} />
                <h2 className="text-2xl font-black text-[#1E2B48]">
                  Hore! Kuis Baca Jam Selesai!
                </h2>
                <p className="max-w-md text-sm font-semibold leading-relaxed text-[#5B6B84]">
                  {activeAvatarMeta.name} berhasil menyelesaikan semua {quizQuestions.length} soal
                  membaca jam dengan penuh semangat!
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-2 text-sm font-black text-[#8A5E14] tabular-nums">
                    <span>★ +{quizStarsEarned} Bintang</span>
                  </span>
                  {quizXpEarned > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-4 py-2 text-sm font-black text-[#3B66F5] tabular-nums">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>+{quizXpEarned} XP Lala</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startQuizSession(quizLevel)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Main Kuis Lagi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('atur-jam')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-5 py-2.5 text-sm font-extrabold text-[#15803D] cursor-pointer"
                  >
                    <span>Coba Atur Jarum Jam →</span>
                  </button>
                </div>
              </div>
            ) : currentQuizQuestion ? (
              <div className="relative mt-5 flex flex-col gap-5">
                <AnswerStarBurst active={quizAnswered} burstKey={quizBurstKey} />

                {/* Bar Kemajuan Soal */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold text-[#3B66F5] tabular-nums">
                    Soal {quizIndex + 1} dari {quizQuestions.length}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#DCE6FA]">
                    <div
                      className="h-full rounded-full bg-[#3B66F5] transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          ((quizIndex + (quizAnswered ? 1 : 0)) / quizQuestions.length) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void audioManager.speakLalaQuestion(currentQuizQuestion.spokenText)}
                    aria-label="Bacakan soal kuis jam"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 text-xs font-extrabold text-[#3B66F5] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bacakan</span>
                  </button>
                </div>

                {/* Maskot Lala + Pertanyaan */}
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-4 sm:flex-row">
                  <div className="shrink-0">
                    <LalaMascot
                      expression={quizLalaExpression}
                      celebrateKey={quizCelebrateKey}
                      size={92}
                    />
                  </div>
                  <div className="text-center sm:text-left">
                    <p className="text-sm font-black text-[#1E2B48] sm:text-base">
                      {currentQuizQuestion.storyText}
                    </p>
                    {quizWrongIds.length > 0 && !quizAnswered && (
                      <p className="mt-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1.5 text-xs font-bold text-[#7A4D0E]">
                        💡 Petunjuk Lala: {currentQuizQuestion.hintText}
                      </p>
                    )}
                    {quizAnswered && (
                      <p className="mt-1.5 rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-1.5 text-xs font-extrabold text-[#15803D]">
                        ⭐ {currentQuizQuestion.feedbackText}
                      </p>
                    )}
                  </div>
                </div>

                {/* Jam Analog Soal */}
                <div className="flex justify-center py-1">
                  <InteractiveClock
                    hour={currentQuizQuestion.hour}
                    minute={currentQuizQuestion.minute}
                    period={currentQuizQuestion.period}
                    showMinuteHelpers={quizShowHelpers}
                    celebrate={quizAnswered}
                    size={248}
                  />
                </div>

                {/* 3 Pilihan Jawaban */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {currentQuizQuestion.choices.map((choice) => {
                    const isWrong = quizWrongIds.includes(choice.id);
                    const isCorrect =
                      quizAnswered && choice.id === currentQuizQuestion.correctChoiceId;

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleQuizAnswer(choice.id)}
                        disabled={quizAnswered || isWrong}
                        className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl border-2 px-4 py-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] ${
                          isCorrect
                            ? 'border-[#15803D] bg-[#EFFAF3] text-[#14532D] shadow-sm'
                            : isWrong
                              ? 'border-[#DCE6FA] bg-[#F8FAFC] text-[#64748B] opacity-55 line-through'
                              : 'border-[#C9D8F6] bg-white text-[#1E2B48] shadow-[0_4px_0_0_#D8E4FA] hover:-translate-y-0.5 hover:border-[#3B66F5] hover:bg-[#F8FBFF] cursor-pointer'
                        }`}
                      >
                        <span className="font-display text-2xl font-black tabular-nums">
                          {choice.digitalLabel}
                        </span>
                        <span className="mt-0.5 text-xs font-bold opacity-85">
                          {choice.phraseLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {quizAnswered && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={handleNextQuizQuestion}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#15803D] px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#14532D] transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <span>
                        {quizIndex + 1 < quizQuestions.length
                          ? 'Soal Berikutnya'
                          : 'Lihat Hadiahku!'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        )}

        {/* ============================================================
            TAB 3: ATUR JARUM JAM (TANTANGAN PUTAR JAM INTERAKTIF)
           ============================================================ */}
        {activeTab === 'atur-jam' && (
          <section
            aria-label="Tantangan Atur Jarum Jam"
            className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-6"
          >
            {/* Pemilih Tahap */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE6FA] pb-4">
              <div className="flex flex-wrap gap-2">
                {CLOCK_QUIZ_LEVEL_OPTIONS.map((opt) => {
                  const active = setLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => startSetSession(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                          : 'border-[#DCE6FA] bg-[#F8FBFF] text-[#475569] hover:border-[#93C5FD]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          active ? 'bg-white/20 text-white' : 'bg-[#EFF6FF] text-[#3B66F5]'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {setCompleted ? (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <LalaMascot expression="celebrate" celebrateKey={confettiKey} size={148} />
                <h2 className="text-2xl font-black text-[#1E2B48]">
                  Keren! Kamu Jago Mengatur Jam!
                </h2>
                <p className="max-w-md text-sm font-semibold leading-relaxed text-[#5B6B84]">
                  Semua {setChallenges.length} tantangan mengatur jarum jam berhasil diselesaikan
                  oleh {activeAvatarMeta.name}!
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-2 text-sm font-black text-[#8A5E14] tabular-nums">
                    <span>★ +{setStarsEarned} Bintang</span>
                  </span>
                  {setXpEarned > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-4 py-2 text-sm font-black text-[#3B66F5] tabular-nums">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>+{setXpEarned} XP Lala</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startSetSession(setLevel)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Tantangan Baru</span>
                  </button>
                  <AppLink
                    to="/papan-prestasi"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-5 py-2.5 text-sm font-extrabold text-[#7A4D0E]"
                  >
                    <span>Lihat Papan Prestasi →</span>
                  </AppLink>
                </div>
              </div>
            ) : currentSetChallenge ? (
              <div className="relative mt-5 flex flex-col gap-5">
                <AnswerStarBurst active={setAnswered} burstKey={setBurstKey} />

                {/* Bar Progres */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold text-[#3B66F5] tabular-nums">
                    Tantangan {setIndex + 1} dari {setChallenges.length}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#DCE6FA]">
                    <div
                      className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          ((setIndex + (setAnswered ? 1 : 0)) / setChallenges.length) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void audioManager.speakLalaQuestion(currentSetChallenge.spokenText)}
                    aria-label="Bacakan misi atur jam"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 text-xs font-extrabold text-[#3B66F5] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bacakan</span>
                  </button>
                </div>

                {/* Misi Lala */}
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E6CE82] bg-[#FFFDF7] p-4 sm:flex-row">
                  <div className="shrink-0">
                    <LalaMascot
                      expression={setLalaExpression}
                      celebrateKey={setCelebrateKey}
                      size={92}
                    />
                  </div>
                  <div className="text-center sm:text-left">
                    <p className="text-base font-black text-[#1E2B48] sm:text-lg">
                      {currentSetChallenge.promptTitle}
                    </p>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-[#5B6B84] sm:text-sm">
                      {currentSetChallenge.storyText}
                    </p>
                    {setHint && !setAnswered && (
                      <p className="mt-2 rounded-xl border border-[#FDBA74] bg-[#FFF3E6] px-3 py-1.5 text-xs font-bold text-[#9A3412]">
                        💡 {setHint}
                      </p>
                    )}
                    {setAnswered && (
                      <p className="mt-2 rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-1.5 text-xs font-extrabold text-[#15803D]">
                        ⭐ {currentSetChallenge.feedbackText}
                      </p>
                    )}
                  </div>
                </div>

                {/* Area Jam + Kontrol Putar */}
                <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                  <div className="flex flex-col items-center gap-3 md:col-span-6">
                    <InteractiveClock
                      hour={userHour}
                      minute={userMinute}
                      period={currentSetChallenge.period}
                      showMinuteHelpers
                      interactiveHand={setAnswered ? null : setInteractiveHand}
                      onSelectHour={(h) => {
                        setUserHour(h);
                        setSetHint(null);
                        audioManager.playItemClick(2);
                      }}
                      onSelectMinute={(m) => {
                        setUserMinute(m);
                        setSetHint(null);
                        audioManager.playItemClick(3);
                      }}
                      celebrate={setAnswered}
                      size={252}
                    />
                  </div>

                  <div className="flex flex-col gap-3.5 md:col-span-6">
                    <div className="rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-3.5 text-center">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5B6B84]">
                        Jam yang kamu atur sekarang
                      </span>
                      <p className="mt-1 font-display text-3xl font-black text-[#1E2B48] tabular-nums">
                        {formatDigitalClock(userHour, userMinute)}
                      </p>
                      <p className="text-xs font-bold text-[#3B66F5]">
                        {formatIndonesianClockPhrase(userHour, userMinute)}
                      </p>
                    </div>

                    {!setAnswered && (
                      <>
                        {/* Pilih jarum aktif untuk ketuk angka */}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSetInteractiveHand('hour')}
                            aria-pressed={setInteractiveHand === 'hour'}
                            className={`min-h-[40px] rounded-xl border px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                              setInteractiveHand === 'hour'
                                ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                                : 'border-[#C9D8F6] bg-[#EFF6FF] text-[#1E3A8A]'
                            }`}
                          >
                            Atur Jarum Pendek (Jam)
                          </button>
                          <button
                            type="button"
                            onClick={() => setSetInteractiveHand('minute')}
                            aria-pressed={setInteractiveHand === 'minute'}
                            className={`min-h-[40px] rounded-xl border px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                              setInteractiveHand === 'minute'
                                ? 'border-[#EA580C] bg-[#EA580C] text-white'
                                : 'border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412]'
                            }`}
                          >
                            Atur Jarum Panjang (Menit)
                          </button>
                        </div>

                        {/* Tombol + / - Jam */}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setUserHour((h) => normalizeHour12(h - 1));
                              setSetHint(null);
                              audioManager.playItemClick(1);
                            }}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-2 text-xs font-extrabold text-[#1E3A8A] cursor-pointer"
                          >
                            <Minus className="h-4 w-4" aria-hidden="true" />
                            <span>-1 Jam</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUserHour((h) => normalizeHour12(h + 1));
                              setSetHint(null);
                              audioManager.playItemClick(2);
                            }}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-2 text-xs font-extrabold text-[#1E3A8A] cursor-pointer"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>+1 Jam</span>
                          </button>
                        </div>

                        {/* Tombol Menit Cepat */}
                        <div className="grid grid-cols-4 gap-2">
                          {MINUTE_PRESETS.map((preset) => {
                            const active = userMinute === preset.minute;
                            return (
                              <button
                                key={preset.minute}
                                type="button"
                                onClick={() => {
                                  setUserMinute(preset.minute);
                                  setSetHint(null);
                                  audioManager.playItemClick(3);
                                }}
                                aria-pressed={active}
                                className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 py-1 cursor-pointer ${
                                  active
                                    ? 'border-[#EA580C] bg-[#EA580C] text-white'
                                    : 'border-[#FDBA74] bg-[#FFF3E6] text-[#9A3412]'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {preset.label}
                                </span>
                                <span className="text-[9px] font-bold opacity-90">
                                  {preset.subLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={handleCheckSetClock}
                          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-transform hover:-translate-y-0.5 cursor-pointer"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Periksa Jawabanku!</span>
                        </button>
                      </>
                    )}

                    {setAnswered && (
                      <button
                        type="button"
                        onClick={handleNextSetChallenge}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#14532D] transition-transform hover:-translate-y-0.5 cursor-pointer"
                      >
                        <span>
                          {setIndex + 1 < setChallenges.length
                            ? 'Tantangan Berikutnya'
                            : 'Lihat Hadiahku!'}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}
