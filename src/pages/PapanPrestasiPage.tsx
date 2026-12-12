import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Flame,
  Sparkles,
  Star,
  Swords,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { AvatarPortrait } from '../components/AvatarPortrait';
import { AvatarSelector } from '../components/AvatarSelector';
import { FullscreenTogglePill } from '../components/FullscreenTogglePill';
import { LalaAchievementBadges } from '../components/LalaAchievementBadges';
import { LalaMascot } from '../components/LalaMascot';
import { LalaSoundtrackPill } from '../components/LalaSoundtrackPill';
import { LearningCertificateModal } from '../components/LearningCertificateModal';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { ACHIEVEMENT_BADGES, getAchievementBadgeStatuses } from '../constants/achievements';
import { ADVENTURE_ISLANDS } from '../constants/adventureMap';
import { OPERATION_CATEGORIES } from '../constants/avatars';
import { DUEL_BADGES } from '../constants/duel';
import { getLalaLevelInfo } from '../constants/lalaXp';
import { STICKER_BOOK_CATALOG } from '../constants/stickers';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import {
  getEffectiveDailyStreak,
  getLast7DaysActivity,
  hasPracticedToday,
} from '../lib/dailyActivity';
import type { LalaExpression, OperationCategory, RoutePath } from '../types/app';
import { audioManager } from '../utils/audioManager';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';

interface OperationVisualMeta {
  route: RoutePath;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  barFill: string;
}

const OPERATION_VISUAL_META: Record<OperationCategory, OperationVisualMeta> = {
  tambah: {
    route: '/tambah-kurang',
    cardBg: 'bg-[#F8FBFF]',
    cardBorder: 'border-[#C9D8F6]',
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#3B66F5]',
    barFill: 'bg-[#3B66F5]',
  },
  kurang: {
    route: '/tambah-kurang',
    cardBg: 'bg-[#FFFBF2]',
    cardBorder: 'border-[#EDD8AD]',
    badgeBg: 'bg-[#FFF3E6]',
    badgeText: 'text-[#EA580C]',
    barFill: 'bg-[#EA580C]',
  },
  kali: {
    route: '/kali-bagi',
    cardBg: 'bg-[#FFFDF7]',
    cardBorder: 'border-[#E6CE82]',
    badgeBg: 'bg-[#FEF6DC]',
    badgeText: 'text-[#9A6316]',
    barFill: 'bg-[#D97706]',
  },
  bagi: {
    route: '/kali-bagi',
    cardBg: 'bg-[#EFFAF3]',
    cardBorder: 'border-[#BBE7CE]',
    badgeBg: 'bg-[#ECFDF5]',
    badgeText: 'text-[#15803D]',
    barFill: 'bg-[#15803D]',
  },
};

const STREAK_MILESTONES = [
  { days: 3, emoji: '🌱', label: '3 Hari Rajin' },
  { days: 7, emoji: '🌟', label: '7 Hari Hebat' },
  { days: 14, emoji: '👑', label: '14 Hari Juara' },
] as const;

function getMasteryLabel(attempts: number, accuracy: number): string {
  if (attempts === 0) return 'Siap dicoba';
  if (attempts < 3) return 'Baru mulai';
  if (accuracy >= 85) return 'Jagoan Hebat!';
  if (accuracy >= 65) return 'Makin Lancar';
  return 'Terus Berlatih';
}

function getHeroEncouragement(params: {
  avatarName: string;
  totalSolved: number;
  effectiveStreak: number;
  practicedToday: boolean;
}): string {
  const { avatarName, totalSolved, effectiveStreak, practicedToday } = params;
  if (totalSolved === 0) {
    return `Halo ${avatarName}! Ayo selesaikan soal pertamamu hari ini supaya papan prestasimu penuh bintang!`;
  }
  if (effectiveStreak >= 7) {
    return `Luar biasa, ${avatarName}! Kamu sudah rajin berlatih ${effectiveStreak} hari berturut-turut! Lala bangga sekali!`;
  }
  if (effectiveStreak >= 3) {
    return `Hebat sekali, ${avatarName}! Streak ${effectiveStreak} harimu menyala terang! Teruskan semangat belajarmu ya!`;
  }
  if (practicedToday) {
    return `Asyik! Hari ini ${avatarName} sudah berlatih dan mengumpulkan ${totalSolved} soal benar!`;
  }
  return `Hai ${avatarName}! Kamu sudah menyelesaikan ${totalSolved} soal benar. Yuk main 1 sesi hari ini agar streak-mu menyala!`;
}

export function PapanPrestasiPage() {
  const { activeAvatarId, activeAvatarMeta, activeProfile } = useProgress();
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [lalaExpression, setLalaExpression] = useState<LalaExpression>('celebrate');
  const [celebrateKey, setCelebrateKey] = useState(0);

  useSoundtrackIntensity('santai');

  const levelInfo = useMemo(
    () => getLalaLevelInfo(activeProfile.lalaXp ?? 0),
    [activeProfile.lalaXp]
  );

  const effectiveStreak = useMemo(
    () => getEffectiveDailyStreak(activeProfile.dailyActivity),
    [activeProfile.dailyActivity]
  );
  const bestStreak = Math.max(
    effectiveStreak,
    activeProfile.dailyActivity?.bestStreakDays ?? 0,
    activeProfile.dailyPuzzle?.streakDays ?? 0
  );
  const practicedToday = useMemo(
    () => hasPracticedToday(activeProfile.dailyActivity),
    [activeProfile.dailyActivity]
  );
  const weeklyDays = useMemo(
    () => getLast7DaysActivity(activeProfile.dailyActivity),
    [activeProfile.dailyActivity]
  );
  const activeDaysThisWeek = weeklyDays.filter((d) => d.active).length;

  const achievementStats = activeProfile.achievementStats ?? {
    totalCorrectAnswers: 0,
    currentPerfectSessionStreak: 0,
    bestPerfectSessionStreak: 0,
  };

  const totalAttemptsAcrossOps = useMemo(() => {
    return OPERATION_CATEGORIES.reduce(
      (sum, op) => sum + (activeProfile.operationStats[op.id]?.totalAttempts ?? 0),
      0
    );
  }, [activeProfile.operationStats]);

  const totalFirstTryCorrectAcrossOps = useMemo(() => {
    return OPERATION_CATEGORIES.reduce(
      (sum, op) => sum + (activeProfile.operationStats[op.id]?.firstTryCorrect ?? 0),
      0
    );
  }, [activeProfile.operationStats]);

  const overallAccuracy =
    totalAttemptsAcrossOps > 0
      ? Math.round((totalFirstTryCorrectAcrossOps / totalAttemptsAcrossOps) * 100)
      : null;

  const badgeStatuses = useMemo(
    () =>
      getAchievementBadgeStatuses(activeProfile.unlockedAchievementBadges, {
        completedSessionsCount: activeProfile.completedSessionsCount,
        achievementStats,
        operationStats: activeProfile.operationStats,
      }),
    [
      activeProfile.unlockedAchievementBadges,
      activeProfile.completedSessionsCount,
      achievementStats,
      activeProfile.operationStats,
    ]
  );

  const unlockedBadgesCount = badgeStatuses.filter((b) => b.unlocked).length;
  const unlockedStickersCount = activeProfile.stickerBook?.unlockedIds?.length ?? 0;
  const unlockedIslandsCount = Math.min(
    ADVENTURE_ISLANDS.length,
    activeProfile.completedSessionsCount
  );

  const bestTimeChallengeScore = Math.max(
    activeProfile.timeChallengeStats?.bestScoreByDuration?.[30] ?? 0,
    activeProfile.timeChallengeStats?.bestScoreByDuration?.[45] ?? 0,
    activeProfile.timeChallengeStats?.bestScoreByDuration?.[60] ?? 0
  );

  const handleCelebrateTap = () => {
    setLalaExpression('celebrate');
    setCelebrateKey((prev) => prev + 1);
    audioManager.playStickerChime(celebrateKey % 4);
  };

  const heroMessage = getHeroEncouragement({
    avatarName: activeAvatarMeta.name,
    totalSolved: achievementStats.totalCorrectAnswers,
    effectiveStreak,
    practicedToday,
  });

  return (
    <div className="flex min-h-screen flex-col pb-12 text-[#1E2B48]">
      {/* Header Atas Halaman */}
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
            <Trophy className="h-4 w-4 text-[#B88218] sm:h-5 sm:w-5" aria-hidden="true" />
            <h1 className="font-display text-sm font-black tracking-tight text-[#1E2B48] sm:text-base">
              Papan Prestasi
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <LalaSoundtrackPill compact />
            <FullscreenTogglePill compact />
            <ThemeTogglePill compact />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-6 px-4 pt-5 sm:gap-7 sm:px-6">
        {/* Pengalih Profil Avatar Kompak */}
        <AvatarSelector compact />

        {/* 1. Banner Utama: Profil Anak + Lala Merayakan + Level XP + Tombol Piagam */}
        <section
          aria-labelledby="prestasi-hero-heading"
          className="relative overflow-hidden rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_0_0_#D8E4FA] sm:p-6"
        >
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            <div className="flex flex-col gap-3.5 md:col-span-8">
              <div className="flex flex-wrap items-center gap-3">
                <div className="shrink-0">
                  <AvatarPortrait
                    avatarId={activeAvatarId}
                    equipped={activeProfile.avatarWardrobe?.equipped}
                    size="lg"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#8A5E14]">
                      <span aria-hidden="true">{levelInfo.emoji}</span>
                      <span>
                        Level {levelInfo.level} · {levelInfo.title}
                      </span>
                    </span>
                    {effectiveStreak > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-[#FDBA74] bg-[#FFF3E6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#EA580C] tabular-nums">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{effectiveStreak} Hari Beruntun</span>
                      </span>
                    )}
                  </div>
                  <h2
                    id="prestasi-hero-heading"
                    className="mt-1.5 text-xl font-black tracking-tight text-[#1E2B48] sm:text-2xl"
                  >
                    Papan Prestasi {activeAvatarMeta.name}
                  </h2>
                </div>
              </div>

              <p className="rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-3 text-sm font-bold leading-relaxed text-[#475569]">
                {heroMessage}
              </p>

              {/* Bar XP Lala */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#3B66F5]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{levelInfo.currentXp} XP Terkumpul</span>
                  </span>
                  <span className="text-[#5B6B84]">
                    {levelInfo.xpInLevel}/{levelInfo.xpRequiredForNext} XP ke Lv.{' '}
                    {levelInfo.level + 1}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={levelInfo.xpInLevel}
                  aria-valuemin={0}
                  aria-valuemax={levelInfo.xpRequiredForNext}
                  aria-label={`Kemajuan level Lala: ${levelInfo.xpInLevel} dari ${levelInfo.xpRequiredForNext} XP`}
                  className="h-3.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#3B66F5] via-[#60A5FA] to-[#34D399] transition-all duration-500"
                    style={{ width: `${Math.max(5, levelInfo.progressPercent)}%` }}
                  />
                </div>
              </div>

              {/* Aksi Cepat: Piagam & Tepuk Tangan Lala */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCertificateOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:text-sm"
                >
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Buka Piagam Belajar</span>
                </button>

                <button
                  type="button"
                  onClick={handleCelebrateTap}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-2 text-xs font-extrabold text-[#7A4D0E] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer sm:text-sm"
                >
                  <span aria-hidden="true">🎉</span>
                  <span>Rayakan Bersama Lala!</span>
                </button>
              </div>
            </div>

            {/* Maskot Lala Interaktif */}
            <div className="flex flex-col items-center justify-center md:col-span-4">
              <button
                type="button"
                onClick={handleCelebrateTap}
                aria-label="Ketuk Lala untuk merayakan prestasimu"
                className="group flex flex-col items-center rounded-3xl p-2 transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
              >
                <LalaMascot
                  expression={lalaExpression}
                  celebrateKey={celebrateKey}
                  size={156}
                />
                <span className="mt-1 text-[11px] font-extrabold text-[#5B6B84] group-hover:text-[#3B66F5]">
                  Ketuk Lala untuk bersorak!
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. Empat Kartu Statistik Utama yang Ceria & Mudah Dibaca Anak */}
        <section aria-label="Statistik pencapaian utama">
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            {/* Soal Diselesaikan */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#C9D8F6] bg-[#EFF6FF] p-4 shadow-[0_4px_0_0_#DCE6FA]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1E3A8A]">Soal Selesai</span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-lg shadow-2xs"
                >
                  🎯
                </span>
              </div>
              <div className="mt-3">
                <p className="text-3xl font-black leading-none text-[#1E2B48] tabular-nums sm:text-4xl">
                  {achievementStats.totalCorrectAnswers}
                </p>
                <p className="mt-1.5 text-[11px] font-bold text-[#5B6B84] tabular-nums">
                  {overallAccuracy !== null
                    ? `Ketepatan ${overallAccuracy}% (${totalAttemptsAcrossOps} soal)`
                    : 'Ayo mulai jawab soal pertama!'}
                </p>
              </div>
            </div>

            {/* Streak Harian */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#FDBA74] bg-[#FFF3E6] p-4 shadow-[0_4px_0_0_#EDD8AD]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#EA580C]">Streak Harian</span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-lg shadow-2xs"
                >
                  🔥
                </span>
              </div>
              <div className="mt-3">
                <p className="text-3xl font-black leading-none text-[#1E2B48] tabular-nums sm:text-4xl">
                  {effectiveStreak}
                  <span className="ml-1 text-base font-extrabold text-[#5B6B84]">hari</span>
                </p>
                <p className="mt-1.5 text-[11px] font-bold text-[#9A6316] tabular-nums">
                  Rekor terbaik: {bestStreak} hari
                </p>
              </div>
            </div>

            {/* Bintang & Sesi */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#E6CE82] bg-[#FEF6DC] p-4 shadow-[0_4px_0_0_#EDD8AD]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#7A4D0E]">Total Bintang</span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-lg shadow-2xs"
                >
                  ⭐
                </span>
              </div>
              <div className="mt-3">
                <p className="text-3xl font-black leading-none text-[#1E2B48] tabular-nums sm:text-4xl">
                  {activeProfile.totalStars}
                </p>
                <p className="mt-1.5 text-[11px] font-bold text-[#8A5E14] tabular-nums">
                  {activeProfile.completedSessionsCount} sesi · {achievementStats.bestPerfectSessionStreak} rekor sempurna
                </p>
              </div>
            </div>

            {/* Lencana & Stiker */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#BBE7CE] bg-[#EFFAF3] p-4 shadow-[0_4px_0_0_#D1FAE5]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#14532D]">Koleksi Lencana</span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-lg shadow-2xs"
                >
                  🏅
                </span>
              </div>
              <div className="mt-3">
                <p className="text-3xl font-black leading-none text-[#1E2B48] tabular-nums sm:text-4xl">
                  {unlockedBadgesCount}
                  <span className="text-lg font-extrabold text-[#5B6B84]">
                    /{ACHIEVEMENT_BADGES.length}
                  </span>
                </p>
                <p className="mt-1.5 text-[11px] font-bold text-[#15803D] tabular-nums">
                  {unlockedStickersCount}/{STICKER_BOOK_CATALOG.length} stiker ·{' '}
                  {activeProfile.duelBadges.length}/{DUEL_BADGES.length} duel
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Kalender Streak 7 Hari Terakhir */}
        <section
          aria-labelledby="streak-calendar-heading"
          className="rounded-3xl border border-[#E6CE82] bg-[#FFFDF7] p-5 shadow-[0_5px_0_0_#EDD8AD] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3E6] text-xl"
              >
                🔥
              </span>
              <div>
                <h2
                  id="streak-calendar-heading"
                  className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg"
                >
                  Kalender Streak 7 Hari Terakhir
                </h2>
                <p className="text-xs font-semibold text-[#5B6B84] tabular-nums">
                  Aktif {activeDaysThisWeek} dari 7 hari terakhir bersama Lala
                </p>
              </div>
            </div>

            {practicedToday ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3 py-1.5 text-xs font-extrabold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Hari ini sudah berlatih!</span>
              </span>
            ) : (
              <AppLink
                to="/tambah-kurang"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <span>Nyalakan Streak Hari Ini</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </AppLink>
            )}
          </div>

          {/* 7 Gelembung Hari */}
          <div
            role="list"
            aria-label="Catatan latihan 7 hari terakhir"
            className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-3"
          >
            {weeklyDays.map((day) => (
              <div
                key={day.dateKey}
                role="listitem"
                aria-label={`${day.shortDayLabel} tanggal ${day.dayNumber}: ${
                  day.active ? 'Sudah berlatih' : 'Belum berlatih'
                }`}
                className={`flex flex-col items-center justify-between rounded-2xl border px-1.5 py-2.5 text-center transition-transform sm:px-2 sm:py-3 ${
                  day.active
                    ? 'border-[#E6CE82] bg-[#FEF6DC] shadow-2xs'
                    : day.isToday
                      ? 'border-2 border-dashed border-[#3B66F5] bg-[#EFF6FF]'
                      : 'border-[#DCE6FA] bg-white'
                }`}
              >
                <span
                  className={`text-[10px] font-extrabold sm:text-xs ${
                    day.isToday ? 'text-[#3B66F5]' : 'text-[#5B6B84]'
                  }`}
                >
                  {day.shortDayLabel}
                </span>

                <span
                  aria-hidden="true"
                  className={`my-1.5 flex h-9 w-9 items-center justify-center rounded-full text-lg sm:h-11 sm:w-11 sm:text-xl ${
                    day.active
                      ? 'bg-white shadow-2xs'
                      : day.isToday
                        ? 'bg-white/80 text-[#3B66F5]'
                        : 'bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  {day.active ? '⭐' : day.isToday ? '✨' : '·'}
                </span>

                <span className="text-[10px] font-extrabold text-[#1E2B48] tabular-nums sm:text-xs">
                  {day.isToday ? 'Hari ini' : day.dayNumber}
                </span>
              </div>
            ))}
          </div>

          {/* Target Milestone Streak */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-[#EDD8AD] pt-4">
            {STREAK_MILESTONES.map((milestone) => {
              const reached = bestStreak >= milestone.days;
              return (
                <div
                  key={milestone.days}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${
                    reached
                      ? 'border-[#BBE7CE] bg-[#EFFAF3]'
                      : 'border-[#DCE6FA] bg-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`text-lg leading-none ${reached ? '' : 'opacity-45 grayscale'}`}
                  >
                    {milestone.emoji}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs font-extrabold ${
                        reached ? 'text-[#14532D]' : 'text-[#475569]'
                      }`}
                    >
                      {milestone.label}
                    </p>
                    <p className="text-[10px] font-bold text-[#5B6B84] tabular-nums">
                      {reached ? '✓ Tercapai!' : `${Math.min(bestStreak, milestone.days)}/${milestone.days} hari`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Kemahiran per Operasi Matematika (+, −, ×, ÷) */}
        <section
          aria-labelledby="operation-mastery-heading"
          className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_5px_0_0_#D8E4FA] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="operation-mastery-heading"
                className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg"
              >
                Kemahiran 4 Operasi Hitung
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Lihat kemajuanmu di setiap tanda hitung dan pilih yang ingin dilatih lagi
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 py-1 text-xs font-extrabold text-[#3B66F5] tabular-nums">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{totalAttemptsAcrossOps} total latihan</span>
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {OPERATION_CATEGORIES.map((op) => {
              const stat = activeProfile.operationStats[op.id] ?? {
                firstTryCorrect: 0,
                totalAttempts: 0,
              };
              const accuracy =
                stat.totalAttempts > 0
                  ? Math.round((stat.firstTryCorrect / stat.totalAttempts) * 100)
                  : 0;
              const visual = OPERATION_VISUAL_META[op.id];
              const masteryLabel = getMasteryLabel(stat.totalAttempts, accuracy);

              return (
                <div
                  key={op.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${visual.cardBorder} ${visual.cardBg}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl font-black shadow-2xs ${visual.badgeBg} ${visual.badgeText}`}
                      >
                        {op.symbol}
                      </span>
                      <div>
                        <h3 className="text-sm font-black text-[#1E2B48] sm:text-base">
                          {op.label}
                        </h3>
                        <p className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
                          {stat.totalAttempts > 0
                            ? `${stat.firstTryCorrect} tepat langsung dari ${stat.totalAttempts} soal`
                            : 'Belum pernah dicoba'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-extrabold ${visual.badgeBg} ${visual.badgeText}`}
                    >
                      {masteryLabel}
                    </span>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#5B6B84] tabular-nums">
                      <span>Ketepatan</span>
                      <span className="text-[#1E2B48]">
                        {stat.totalAttempts > 0 ? `${accuracy}%` : '—'}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={accuracy}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Ketepatan ${op.label}: ${accuracy} persen`}
                      className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${visual.barFill}`}
                        style={{
                          width: `${stat.totalAttempts > 0 ? Math.max(6, accuracy) : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <AppLink
                      to={visual.route}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#3B66F5] transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5]"
                    >
                      <span>Latih {op.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </AppLink>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Galeri Badge Prestasi Lala + Lencana Duel Lala */}
        <section
          aria-labelledby="badge-gallery-heading"
          className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_5px_0_0_#D8E4FA] sm:p-6"
        >
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="badge-gallery-heading"
                className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg"
              >
                Lemari Medali &amp; Lencana
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Ketuk medali untuk mendengar suaranya dan melihat cara membukanya!
              </p>
            </div>
          </div>

          <LalaAchievementBadges />

          {/* Lencana Duel Lala */}
          <div className="mt-5 border-t border-[#DCE6FA] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Swords className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <h3 className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                  Lencana Duel Lala
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
                {activeProfile.duelStats.wins} menang dari {activeProfile.duelStats.totalDuels} duel
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {DUEL_BADGES.map((badge) => {
                const earned = activeProfile.duelBadges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center ${
                      earned
                        ? `${badge.accentBorder} ${badge.accentBg}`
                        : 'border-[#DCE6FA] bg-[#F8FAFC]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`text-2xl leading-none ${earned ? '' : 'opacity-35 grayscale'}`}
                    >
                      {badge.emoji}
                    </span>
                    <span
                      className={`mt-1.5 text-xs font-extrabold leading-tight ${
                        earned ? 'text-[#1E2B48]' : 'text-[#475569]'
                      }`}
                    >
                      {badge.name}
                    </span>
                    <span className="mt-0.5 text-[10px] font-bold text-[#5B6B84]">
                      {earned ? '✓ Dimiliki' : badge.requirementLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Sorotan Rekor Petualangan Lainnya */}
        <section
          aria-labelledby="adventure-highlights-heading"
          className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_5px_0_0_#D8E4FA] sm:p-6"
        >
          <h2
            id="adventure-highlights-heading"
            className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg"
          >
            Sorotan Petualangan Lainnya
          </h2>

          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#3B66F5]">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Peta Pulau</span>
              </div>
              <p className="mt-2 text-2xl font-black text-[#1E2B48] tabular-nums">
                {unlockedIslandsCount}/{ADVENTURE_ISLANDS.length}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
                Pulau petualangan terbuka
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6CE82] bg-[#FFFDF7] p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#9A6316]">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Teka-teki Harian</span>
              </div>
              <p className="mt-2 text-2xl font-black text-[#1E2B48] tabular-nums">
                {activeProfile.dailyPuzzle?.totalSolved ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84] tabular-nums">
                Streak teka-teki: {activeProfile.dailyPuzzle?.streakDays ?? 0} hari
              </p>
            </div>

            <div className="rounded-2xl border border-[#FDBA74] bg-[#FFF3E6] p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#EA580C]">
                <Timer className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tantangan Waktu</span>
              </div>
              <p className="mt-2 text-2xl font-black text-[#1E2B48] tabular-nums">
                {bestTimeChallengeScore}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84] tabular-nums">
                Rekor soal · streak {activeProfile.timeChallengeStats?.bestStreak ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#15803D]">
                <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Mode Kilat</span>
              </div>
              <p className="mt-2 text-2xl font-black text-[#1E2B48] tabular-nums">
                {activeProfile.kilatStats?.bestScore ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84] tabular-nums">
                {activeProfile.kilatStats?.fastestClearSeconds != null
                  ? `Tercepat: ${activeProfile.kilatStats.fastestClearSeconds} detik`
                  : 'Belum ada rekor waktu'}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-[#DCE6FA] pt-4">
            <AppLink
              to="/tambah-kurang"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_0_#2B54DC] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5]"
            >
              <span>Lanjut Berlatih Sekarang</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </AppLink>

            <AppLink
              to="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#DCE6FA] bg-[#F2F6FF] px-5 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5]"
            >
              <span>Kembali ke Beranda</span>
            </AppLink>
          </div>
        </section>
      </main>

      <LearningCertificateModal
        isOpen={isCertificateOpen}
        onClose={() => setIsCertificateOpen(false)}
      />
    </div>
  );
}
