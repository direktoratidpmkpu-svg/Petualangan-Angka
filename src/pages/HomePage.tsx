import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Flame, Trophy } from 'lucide-react';
import { AdventureMapPanel } from '../components/AdventureMapPanel';
import { AppHeader } from '../components/AppHeader';
import { AvatarSelector } from '../components/AvatarSelector';
import { ColorThemePickerBar } from '../components/ColorThemePickerBar';
import { CompanionAccordion } from '../components/CompanionAccordion';
import { DailyPuzzleCard } from '../components/DailyPuzzleCard';
import { DigitalStickerBook } from '../components/DigitalStickerBook';
import { HighScoresBoard } from '../components/HighScoresBoard';
import { HomeMenuSwitcher } from '../components/HomeMenuSwitcher';
import { LalaMascot } from '../components/LalaMascot';
import { LalaXpProfileCard } from '../components/LalaXpProfileCard';
import { ModeCards } from '../components/ModeCards';
import { StarMapPanel } from '../components/StarMapPanel';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import { getEffectiveDailyStreak } from '../lib/dailyActivity';
import { audioManager, type LalaVoiceKey } from '../utils/audioManager';
import { useSoundtrackIntensity } from '../utils/lalaSoundtrack';
import type { HomeMenuMode, LalaExpression } from '../types/app';

const LALA_TAP_STATES: readonly {
  expression: LalaExpression;
  voiceKey: LalaVoiceKey;
  fallbackText: string;
}[] = [
  {
    expression: 'idle',
    voiceKey: 'lala-sapa',
    fallbackText: 'Hai! Aku Lala. Pilih petualanganmu. Boleh pelan-pelan. Boleh mencoba lagi.',
  },
  {
    expression: 'encourage',
    voiceKey: 'lala-temani',
    fallbackText: 'Aku temani kamu. Yuk, hitung bersama!',
  },
  {
    expression: 'celebrate',
    voiceKey: 'lala-benar',
    fallbackText: 'Hore! Kamu siap mengumpulkan bintang hari ini!',
  },
];

const SCROLL_TARGET_MAP: readonly {
  storageKey: string;
  elementId: string;
  block: ScrollLogicalPosition;
}[] = [
  { storageKey: 'scroll-to-lala-xp', elementId: 'lala-xp-profile', block: 'center' },
  { storageKey: 'scroll-to-adventure-map', elementId: 'peta-petualangan', block: 'start' },
  { storageKey: 'scroll-to-sticker-book', elementId: 'buku-stiker-digital', block: 'start' },
  { storageKey: 'scroll-to-high-scores', elementId: 'papan-rekor-waktu', block: 'start' },
];

export function HomePage() {
  const { activeAvatarMeta, activeProfile, updateCompanionSettings } = useProgress();
  const [expressionIndex, setExpressionIndex] = useState(0);
  const currentExpression = LALA_TAP_STATES[expressionIndex].expression;
  const menuMode: HomeMenuMode = activeProfile.companionSettings.homeMenuMode ?? 'simpel';
  const isFullMenu = menuMode === 'lengkap';
  const effectiveDailyStreak = getEffectiveDailyStreak(activeProfile.dailyActivity);
  const totalSolvedAnswers = activeProfile.achievementStats?.totalCorrectAnswers ?? 0;

  useSoundtrackIntensity('santai');

  const handleChangeMenuMode = useCallback(
    (nextMode: HomeMenuMode) => {
      updateCompanionSettings({ homeMenuMode: nextMode });
    },
    [updateCompanionSettings]
  );

  useEffect(() => {
    try {
      const matched = SCROLL_TARGET_MAP.find(
        (item) => window.sessionStorage.getItem(item.storageKey) === '1'
      );
      if (!matched) return;

      window.sessionStorage.removeItem(matched.storageKey);
      if (menuMode !== 'lengkap') {
        updateCompanionSettings({ homeMenuMode: 'lengkap' });
      }

      window.setTimeout(() => {
        document
          .getElementById(matched.elementId)
          ?.scrollIntoView({ behavior: 'smooth', block: matched.block });
      }, 60);
    } catch {
      // Ignore storage access errors
    }
  }, [menuMode, updateCompanionSettings]);

  const handleTapLala = () => {
    const nextIndex = (expressionIndex + 1) % LALA_TAP_STATES.length;
    setExpressionIndex(nextIndex);
    const nextState = LALA_TAP_STATES[nextIndex];
    void audioManager.playLalaVoice(nextState.voiceKey, {
      fallbackText: nextState.fallbackText,
      allowSpeechFallback: true,
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-[820px] flex-1 flex-col gap-7 px-4 pt-4 pb-10 sm:gap-8 sm:px-6 sm:pt-6">
        {/* Hero Section (open on ice-blue dot grid: ~58% left, ~42% right) */}
        <section
          aria-labelledby="hero-heading"
          className="mx-auto w-full max-w-[660px] pt-1"
        >
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12 md:gap-4">
            <div className="text-center md:col-span-7 md:text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#3B66F5] sm:text-xs">
                PETUALANGAN LALA
              </p>

              <h1
                id="hero-heading"
                className="mt-2.5 text-[2rem] font-black leading-[1.12] tracking-tight text-[#1E2B48] sm:text-[2.6rem]"
              >
                Mau bermain
                <br />
                hitung apa?
              </h1>

              <p className="mt-3.5 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
                Hai! Aku Lala. Pilih petualanganmu.
                <br />
                Boleh pelan-pelan. Boleh mencoba lagi.
              </p>
            </div>

            <div className="flex items-center justify-center md:col-span-5 md:justify-end">
              <button
                type="button"
                onClick={handleTapLala}
                aria-label="Sapa Lala untuk melihat ekspresinya"
                className="group rounded-3xl p-1 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD] cursor-pointer"
              >
                <LalaMascot expression={currentExpression} size={196} />
              </button>
            </div>
          </div>
        </section>

        {/* Pemilih Menu Simpel (Fundamental) vs Menu Lengkap (Keseluruhan) */}
        <HomeMenuSwitcher mode={menuMode} onChange={handleChangeMenuMode} />

        {/* Profil Avatar (+ Kartu Papan Prestasi, XP Lala & Tema Warna) */}
        <div className="flex flex-col gap-4">
          <AvatarSelector showProfileBar={isFullMenu} showCaption={isFullMenu} />

          <AppLink
            to="/papan-prestasi"
            className="group flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6CE82] bg-[#FFFDF7] px-4 py-3.5 shadow-[0_4px_0_0_#EDD8AD] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] sm:px-5"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FEF6DC] text-[#B88218] shadow-2xs transition-transform duration-150 group-hover:scale-105"
              >
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-black text-[#1E2B48] sm:text-base">
                    Papan Prestasi {activeAvatarMeta.name}
                  </span>
                  {effectiveDailyStreak > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#FDBA74] bg-[#FFF3E6] px-2 py-0.5 text-[11px] font-extrabold text-[#EA580C] tabular-nums">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      <span>{effectiveDailyStreak} hari</span>
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] tabular-nums">
                  {totalSolvedAnswers} soal selesai · {activeProfile.completedSessionsCount} sesi ·{' '}
                  {activeProfile.unlockedAchievementBadges.length} lencana terbuka
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF6DC] px-3 py-1.5 text-xs font-extrabold text-[#7A4D0E] transition-colors group-hover:bg-[#FEF3C7]">
              <span>Lihat Prestasi</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </AppLink>

          {isFullMenu && (
            <>
              <LalaXpProfileCard />
              <ColorThemePickerBar />
            </>
          )}
        </div>

        {/* Teka-teki Harian (bagian dari Menu Lengkap) */}
        {isFullMenu && <DailyPuzzleCard />}

        {/* Kartu Mode: Fundamental selalu tampil; Tantangan & Permainan Seru tampil di Menu Lengkap */}
        <div className="flex flex-col gap-3">
          <ModeCards
            menuMode={menuMode}
            onOpenFullMenu={() => handleChangeMenuMode('lengkap')}
          />
          <p className="text-xs font-semibold text-[#64748B]">
            Kemajuan tersimpan di browser ini.
          </p>
        </div>

        {/* Bagian Peta, Rekor & Koleksi (khusus Menu Lengkap) */}
        {isFullMenu && (
          <div className="flex flex-col gap-7 border-t border-[#DCE6FA] pt-7 sm:gap-8">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg">
                Peta, Rekor &amp; Koleksi
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Pantau perjalanan pulau, rekor tercepat, dan stiker hadiahmu
              </p>
            </div>

            {/* Peta Petualangan Lala (1 pulau baru terbuka per sesi selesai) */}
            <AdventureMapPanel />

            {/* Papan Peringkat Lokal (Rekor Waktu Terbaik per Kategori Operasi) */}
            <HighScoresBoard />

            {/* Buku Stiker Digital di Profil Anak */}
            <DigitalStickerBook />

            {/* Papan Koleksi Stiker Interaktif untuk avatar aktif */}
            <StarMapPanel
              totalStars={activeProfile.totalStars}
              stickers={activeProfile.starMapStickers}
              avatarName={activeAvatarMeta.name}
            />
          </div>
        )}

        {/* Akordeon Pendamping (selalu tersedia untuk orang tua/guru) */}
        <CompanionAccordion />
      </main>

      <footer className="mt-auto py-6">
        <div className="mx-auto max-w-[820px] px-4 text-center text-xs font-semibold text-[#64748B] sm:px-6">
          Belajar bersama Lala <span aria-hidden="true" className="mx-1.5">·</span> Tanpa batas waktu
        </div>
      </footer>
    </div>
  );
}
