import React from 'react';
import { ArrowRight, BookOpen, BookmarkCheck, Clock, Images, Shield, Swords, Timer, Zap } from 'lucide-react';
import { DUEL_BADGE_BY_ID, DUEL_BADGES } from '../constants/duel';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import type { GameMode, HomeMenuMode, RoutePath } from '../types/app';

interface ModeCardConfig {
  mode: GameMode;
  route: RoutePath;
  title: string;
  descriptionLine1: string;
  descriptionLine2: string;
  symbols: [string, string];
  cardSurface: string;
  cardBorder: string;
  cardShadow: string;
  iconBorder: string;
  iconText: string;
  buttonClasses: string;
}

const MODE_CARDS: readonly ModeCardConfig[] = [
  {
    mode: 'tambah-kurang',
    route: '/tambah-kurang',
    title: 'Tambah & Kurang',
    descriptionLine1: 'Gabungkan benda, ambil sebagian,',
    descriptionLine2: 'dan ikuti garis bilangan.',
    symbols: ['+', '−'],
    cardSurface: 'bg-[#F3F7FF]',
    cardBorder: 'border-[#C9D8F6]',
    cardShadow: 'shadow-[0_5px_0_0_#D8E4FA]',
    iconBorder: 'border-[#E5EEFC]',
    iconText: 'text-[#3B66F5]',
    buttonClasses:
      'bg-[#3B66F5] text-white hover:bg-[#2B54DC] focus-visible:ring-[#3B66F5]',
  },
  {
    mode: 'kali-bagi',
    route: '/kali-bagi',
    title: 'Kali & Bagi',
    descriptionLine1: 'Buat kelompok benda',
    descriptionLine2: 'dan bagikan sama rata.',
    symbols: ['×', '÷'],
    cardSurface: 'bg-[#FCF4E3]',
    cardBorder: 'border-[#EDD8AD]',
    cardShadow: 'shadow-[0_5px_0_0_#EFE0BF]',
    iconBorder: 'border-[#F3E6C8]',
    iconText: 'text-[#9A6316]',
    buttonClasses:
      'bg-[#9A6316] text-white hover:bg-[#825210] focus-visible:ring-[#9A6316]',
  },
];

interface ModeCardsProps {
  menuMode?: HomeMenuMode;
  onOpenFullMenu?: () => void;
}

export function ModeCards({ menuMode = 'lengkap', onOpenFullMenu }: ModeCardsProps) {
  const { activeProfile } = useProgress();
  const earnedDuelBadges = activeProfile.duelBadges ?? [];
  const tcStats = activeProfile.timeChallengeStats;
  const tcBestScore = tcStats
    ? Math.max(
        tcStats.bestScoreByDuration[30] ?? 0,
        tcStats.bestScoreByDuration[45] ?? 0,
        tcStats.bestScoreByDuration[60] ?? 0
      )
    : 0;
  const kilatStats = activeProfile.kilatStats ?? {
    totalRuns: 0,
    bestScore: 0,
    fastestClearSeconds: null,
    targetClears: 0,
  };

  return (
    <section aria-label="Pilih mode petualangan" className="w-full">
      {/* Bagian 1: Fitur Fundamental */}
      <div className="mb-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg">
          Latihan Fundamental
        </h2>
        <p className="text-xs font-semibold text-[#5B6B84]">
          Konsep dasar berhitung · Tanpa batas waktu
        </p>
      </div>

      {/* Kartu Pembuka Fundamental: Mengenal Angka 1-20, Pasangkan & Nilai Tempat */}
      <article className="mb-5 flex flex-col justify-between gap-4 rounded-[24px] border border-[#BBE7CE] bg-[#EFFAF3] p-6 shadow-[0_5px_0_0_#D1FAE5] transition-transform duration-150 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-7">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CBEED9] bg-white text-[#15803D] shadow-2xs"
            >
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                Mengenal Angka &amp; Nilai Tempat
              </h2>
              <p className="text-xs font-bold text-[#15803D]">
                Dasar SD Kelas 1 · 1–20, Pasangkan Gambar 1–10 &amp; Puluhan–Satuan
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
            Kenali angka 1–20 dengan suara Lala, lihat animasi konsep penjumlahan, pasangkan gambar
            ke kotak angka, lalu latih membaca bilangan &amp; nilai tempat.
          </p>
        </div>

        <div className="shrink-0">
          <AppLink
            to="/mengenal-angka"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            Buka Ruang Belajar →
          </AppLink>
        </div>
      </article>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {MODE_CARDS.map((card) => {
          const pending = activeProfile.pendingSessions[card.mode];
          const ctaLabel = pending ? 'Lanjutkan latihan →' : 'Mulai bermain →';

          return (
            <article
              key={card.mode}
              className={`flex flex-col justify-between rounded-[24px] border p-6 transition-transform duration-150 hover:-translate-y-0.5 sm:p-7 ${card.cardSurface} ${card.cardBorder} ${card.cardShadow}`}
            >
              <div>
                {/* White square icon badge at top-left */}
                <div
                  aria-hidden="true"
                  className={`mb-5 inline-flex h-11 items-center gap-2 rounded-xl border bg-white px-3.5 text-lg font-black tracking-tight shadow-2xs ${card.iconBorder} ${card.iconText}`}
                >
                  <span>{card.symbols[0]}</span>
                  <span>{card.symbols[1]}</span>
                </div>

                <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                  {card.title}
                </h2>

                <p className="mt-2 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
                  {card.descriptionLine1}
                  <br />
                  {card.descriptionLine2}
                </p>

                {pending ? (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3.5 py-2.5 text-xs font-bold text-[#15803D] sm:text-[13px]">
                    <BookmarkCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      Ada petualangan tersimpan: soal {pending.currentQuestion} dari{' '}
                      {pending.totalQuestions}.
                    </span>
                  </div>
                ) : (
                  <p className="mt-4 text-xs font-semibold text-[#64748B]">
                    Petualangan baru menantimu.
                  </p>
                )}
              </div>

              <div className="mt-5">
                <AppLink
                  to={card.route}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-[14px] px-5 py-2.5 text-sm font-extrabold shadow-xs transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 whitespace-nowrap ${card.buttonClasses}`}
                >
                  {ctaLabel}
                </AppLink>
              </div>
            </article>
          );
        })}
      </div>

      {/* Kartu Fundamental: Mengenal Waktu (Membaca & Mengatur Jam Bersama Lala) */}
      <article className="mt-5 flex flex-col justify-between gap-4 rounded-[24px] border border-[#C9D8F6] bg-[#EFF6FF] p-6 shadow-[0_5px_0_0_#D8E4FA] transition-transform duration-150 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-7">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-white text-[#3B66F5] shadow-2xs"
            >
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                Mengenal Waktu
              </h2>
              <p className="text-xs font-bold text-[#3B66F5]">
                SD Kelas 1–2 · Baca Jam, Setengah Jam &amp; Atur Jarum Jam
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
            Putar jarum jam interaktif, ikuti jadwal pagi hingga malam bersama Lala, lalu jawab
            kuis membaca dan mengatur jam tanpa batas waktu.
          </p>
        </div>

        <div className="shrink-0">
          <AppLink
            to="/mengenal-waktu"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#2B54DC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            Mulai Belajar Jam →
          </AppLink>
        </div>
      </article>

      {menuMode === 'simpel' ? (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-[#DCE6FA] pt-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-extrabold text-[#1E2B48]">
              Siap mencoba tantangan &amp; hadiah lainnya?
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
              Misi Penjaga Angka · Teka-teki Harian · Duel Lala · Tantangan Waktu · Tebak Gambar · Mode Kilat · Peta &amp; Papan Rekor
            </p>
          </div>
          {onOpenFullMenu && (
            <button
              type="button"
              onClick={onOpenFullMenu}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-[14px] border border-[#C9D8F6] bg-white px-4 py-2 text-xs font-extrabold text-[#3B66F5] whitespace-nowrap transition-colors hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:text-sm"
            >
              <span>Buka Menu Lengkap</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Bagian 2: Tantangan & Permainan Seru (Menu Lengkap) */}
          <div className="mt-8 border-t border-[#DCE6FA] pt-6">
            <div className="mb-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-base font-black tracking-tight text-[#1E2B48] sm:text-lg">
                Tantangan &amp; Permainan Seru
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Latih ketangkasan, kecepatan, dan koleksi lencana
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Kartu Duel Lala */}
        <article className="flex flex-col justify-between rounded-[24px] border border-[#BBE7CE] bg-[#EFFAF3] p-6 shadow-[0_5px_0_0_#D1FAE5] transition-transform duration-150 hover:-translate-y-0.5 sm:p-7">
          <div>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CBEED9] bg-white text-[#15803D] shadow-2xs"
              >
                <Swords className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                  Duel Lala
                </h2>
                <p className="text-xs font-bold text-[#15803D] tabular-nums">
                  10 soal acak · Lawan Lala
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
              Adu cepat menjawab 10 soal melawan Lala sesuai kecepatan pilihanmu untuk membuka
              lencana unik.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-[#166534] tabular-nums">
              <span>
                {earnedDuelBadges.length}/{DUEL_BADGES.length} lencana unik terkumpul
              </span>
              {earnedDuelBadges.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span aria-label="Lencana Duel yang sudah didapat" className="tracking-widest">
                    {earnedDuelBadges
                      .map((id) => DUEL_BADGE_BY_ID[id]?.emoji)
                      .filter(Boolean)
                      .join(' ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="mt-5">
            <AppLink
              to="/duel-lala"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              Mulai Duel →
            </AppLink>
          </div>
        </article>

        {/* Kartu Tantangan Waktu */}
        <article className="flex flex-col justify-between rounded-[24px] border border-[#C9D8F6] bg-[#F3F7FF] p-6 shadow-[0_5px_0_0_#D8E4FA] transition-transform duration-150 hover:-translate-y-0.5 sm:p-7">
          <div>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-white text-[#3B66F5] shadow-2xs"
              >
                <Timer className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                  Tantangan Waktu
                </h2>
                <p className="text-xs font-bold text-[#3B66F5] tabular-nums">
                  30, 45, atau 60 detik · Beruntun santai
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
              Jawab soal matematika beruntun dalam durasi singkat bersama Lala untuk melatih
              kecepatan berpikir dengan tetap santai.
            </p>

            <p className="mt-3 text-xs font-bold text-[#3B66F5] tabular-nums">
              {tcBestScore > 0 ? (
                <>
                  Rekor terbaik: {tcBestScore} soal
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  Beruntun: {tcStats?.bestStreak ?? 0}
                </>
              ) : (
                'Latihan singkat tanpa hukuman waktu.'
              )}
            </p>
          </div>

          <div className="mt-5">
            <AppLink
              to="/tantangan-waktu"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#2B54DC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              Mulai Tantangan →
            </AppLink>
          </div>
        </article>
      </div>

      {/* Baris 3: Tebak Gambar & Mode Kilat */}
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Kartu Tebak Gambar */}
        <article className="flex flex-col justify-between rounded-[24px] border border-[#EDD8AD] bg-[#FCF4E3] p-6 shadow-[0_5px_0_0_#EFE0BF] transition-transform duration-150 hover:-translate-y-0.5 sm:p-7">
          <div>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F3E6C8] bg-white text-[#9A6316] shadow-2xs"
              >
                <Images className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                  Tebak Gambar
                </h2>
                <p className="text-xs font-bold text-[#9A6316] tabular-nums">
                  Pilih gambar emoji ·{' '}
                  {Math.max(
                    5,
                    Math.min(10, activeProfile.companionSettings.questionsPerSession || 6)
                  )}{' '}
                  soal seru
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
              Hitung operasi matematika lalu pilih kartu gambar emoji yang jumlahnya pas, misalnya
              3 + 2 = 5 apel.
            </p>

            <p
              aria-label="Contoh tebak gambar: 3 tambah 2 sama dengan 5 apel"
              className="mt-3 text-xs font-extrabold text-[#7A4D0E] tabular-nums"
            >
              <span>Contoh: 3 + 2 =</span>
              <span aria-hidden="true" className="ml-1.5 tracking-widest">
                🍎🍎🍎🍎🍎
              </span>
            </p>
          </div>

          <div className="mt-5">
            <AppLink
              to="/tebak-gambar"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#9A6316] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#825210] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              Main Tebak Gambar →
            </AppLink>
          </div>
        </article>

        {/* Kartu Mode Kilat */}
        <article className="flex flex-col justify-between rounded-[24px] border border-[#BBE7CE] bg-[#EFFAF3] p-6 shadow-[0_5px_0_0_#D1FAE5] transition-transform duration-150 hover:-translate-y-0.5 sm:p-7">
          <div>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CBEED9] bg-white text-[#15803D] shadow-2xs"
              >
                <Zap className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                  Mode Kilat
                </h2>
                <p className="text-xs font-bold text-[#15803D] tabular-nums">
                  10 soal acak (+ − × ÷) · Target waktu
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
              Selesaikan 10 soal acak dari semua kategori sebelum waktu target habis untuk meraih
              skor tertinggi.
            </p>

            <p className="mt-3 text-xs font-bold text-[#166534] tabular-nums">
              {kilatStats.bestScore > 0 ? (
                <>
                  Skor tertinggi: {kilatStats.bestScore} poin
                  {kilatStats.fastestClearSeconds !== null && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      Tercepat: {kilatStats.fastestClearSeconds} dtk
                    </>
                  )}
                </>
              ) : (
                'Kejar bonus sisa waktu dan cetak skor tertinggi!'
              )}
            </p>
          </div>

          <div className="mt-5">
            <AppLink
              to="/mode-kilat"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              Mulai Mode Kilat →
            </AppLink>
          </div>
        </article>
            </div>

            {/* Kartu Misi Penjaga Angka (Final Boss Ramah Anak) */}
            <article className="mt-5 flex flex-col justify-between gap-4 rounded-[24px] border border-[#E6CE82] bg-[#FEF6DC] p-6 shadow-[0_5px_0_0_#EFE0BF] transition-transform duration-150 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-7">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6CE82] bg-white text-[#9A6316] shadow-2xs"
                  >
                    <Shield className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1E2B48] sm:text-[1.35rem]">
                      Misi Penjaga Angka
                    </h2>
                    <p className="text-xs font-bold text-[#8A5E14]">
                      Final Boss Ramah Anak · Bar HP · Tanpa Batas Waktu
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[#5B6B84] sm:text-[15px]">
                  Jawab 6 soal tambah, kurang, dan nilai tempat dengan tenang untuk menurunkan
                  perisai HP Penjaga Angka dan membuka gerbang kastil!
                </p>
              </div>

              <div className="shrink-0">
                <AppLink
                  to="/penjaga-angka"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#9A6316] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-[#825210] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  Tantang Penjaga Angka →
                </AppLink>
              </div>
            </article>
          </div>
        </>
      )}
    </section>
  );
}
