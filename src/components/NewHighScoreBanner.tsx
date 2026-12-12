import React from 'react';
import { Clock, Sparkles, Trophy } from 'lucide-react';
import { AppLink } from '../context/RouterContext';
import type {
  LearningLogMode,
  OperationCategory,
  OperationTimeRecordResult,
} from '../types/app';

export interface OperationBoardMeta {
  id: OperationCategory;
  label: string;
  shortLabel: string;
  symbol: '+' | '−' | '×' | '÷';
  playHref: '/tambah-kurang' | '/kali-bagi';
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export const OPERATION_BOARD_LIST: readonly OperationBoardMeta[] = [
  {
    id: 'tambah',
    label: 'Penjumlahan',
    shortLabel: 'Tambah',
    symbol: '+',
    playHref: '/tambah-kurang',
    accentBg: 'bg-[#EFF6FF]',
    accentBorder: 'border-[#93C5FD]',
    accentText: 'text-[#1D4ED8]',
  },
  {
    id: 'kurang',
    label: 'Pengurangan',
    shortLabel: 'Kurang',
    symbol: '−',
    playHref: '/tambah-kurang',
    accentBg: 'bg-[#FFF3E6]',
    accentBorder: 'border-[#FDBA74]',
    accentText: 'text-[#C2410C]',
  },
  {
    id: 'kali',
    label: 'Perkalian',
    shortLabel: 'Kali',
    symbol: '×',
    playHref: '/kali-bagi',
    accentBg: 'bg-[#EFFAF3]',
    accentBorder: 'border-[#86EFAC]',
    accentText: 'text-[#15803D]',
  },
  {
    id: 'bagi',
    label: 'Pembagian',
    shortLabel: 'Bagi',
    symbol: '÷',
    playHref: '/kali-bagi',
    accentBg: 'bg-[#F5F3FF]',
    accentBorder: 'border-[#C4B5FD]',
    accentText: 'text-[#6D28D9]',
  },
];

export const OPERATION_BOARD_META: Record<OperationCategory, OperationBoardMeta> = {
  tambah: OPERATION_BOARD_LIST[0],
  kurang: OPERATION_BOARD_LIST[1],
  kali: OPERATION_BOARD_LIST[2],
  bagi: OPERATION_BOARD_LIST[3],
};

export const LEARNING_MODE_LABEL: Record<LearningLogMode, string> = {
  'mengenal-angka': 'Mengenal Angka',
  'tambah-kurang': 'Tambah & Kurang',
  'kali-bagi': 'Kali & Bagi',
  'penjaga-angka': 'Penjaga Angka',
  'duel-lala': 'Duel Lala',
  'mode-kilat': 'Mode Kilat',
  'tantangan-waktu': 'Tantangan Waktu',
  'tebak-gambar': 'Tebak Gambar',
};

export function formatIndonesianSeconds(seconds: number): string {
  const safe = Math.max(0.1, Math.round(seconds * 10) / 10);
  if (safe >= 60) {
    const mins = Math.floor(safe / 60);
    const rem = Math.round((safe - mins * 60) * 10) / 10;
    const remStr = rem.toFixed(1).replace('.', ',');
    return `${mins} mnt ${remStr} dtk`;
  }
  return `${safe.toFixed(1).replace('.', ',')} dtk`;
}

export function formatPaceSeconds(avgSeconds: number): string {
  const safe = Math.max(0.1, Math.round(avgSeconds * 10) / 10);
  return `${safe.toFixed(1).replace('.', ',')} dtk/soal`;
}

export function formatRecordDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Baru saja';
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeText = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  if (isToday) {
    return `Hari ini, ${timeText}`;
  }
  const dateText = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
  return `${dateText}, ${timeText}`;
}

interface NewHighScoreBannerProps {
  result: OperationTimeRecordResult | null;
}

export function NewHighScoreBanner({ result }: NewHighScoreBannerProps) {
  if (!result) return null;

  const meta = OPERATION_BOARD_META[result.operation];
  const { record, isNewPersonalBest, previousBestAvgSeconds } = result;

  const improvementAvg =
    isNewPersonalBest && previousBestAvgSeconds !== null
      ? Math.max(0.1, Math.round((previousBestAvgSeconds - record.avgSecondsPerQuestion) * 10) / 10)
      : null;

  const gapToBest =
    !isNewPersonalBest && previousBestAvgSeconds !== null
      ? Math.max(0, Math.round((record.avgSecondsPerQuestion - previousBestAvgSeconds) * 10) / 10)
      : null;

  const handleGoToBoard = () => {
    try {
      window.sessionStorage.setItem('scroll-to-high-scores', '1');
    } catch {
      // Ignore storage access errors
    }
  };

  if (isNewPersonalBest) {
    return (
      <div className="mt-4 w-full max-w-md rounded-2xl border-2 border-[#E6CE82] bg-[#FEF6DC] px-4 py-3.5 text-left shadow-[0_4px_14px_-8px_rgba(138,94,20,0.28)]">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#E6CE82] bg-white text-[#B45309]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Rekor Baru!
              </span>
              <span className="text-xs font-black text-[#8A5E14]">
                {meta.symbol} {meta.label}
              </span>
            </div>

            <p className="mt-1 text-sm font-black text-[#1E2B48] tabular-nums">
              {formatPaceSeconds(record.avgSecondsPerQuestion)}{' '}
              <span className="text-xs font-bold text-[#5B6B84]">
                (Total {formatIndonesianSeconds(record.elapsedSeconds)} · {record.questionCount} soal)
              </span>
            </p>

            <p className="mt-0.5 text-xs font-bold text-[#8A5E14]">
              {improvementAvg !== null
                ? `Hebat! Lebih cepat ${improvementAvg.toFixed(1).replace('.', ',')} dtk/soal dari rekor terbaikmu sebelumnya!`
                : `Keren! Rekor waktu pertamamu untuk ${meta.label} berhasil dicatat!`}
            </p>

            <div className="mt-2">
              <AppLink
                to="/"
                onClick={handleGoToBoard}
                className="inline-flex min-h-[34px] items-center rounded-xl border border-[#E6CE82] bg-white px-3 py-1 text-xs font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FFFBF2]"
              >
                Lihat Papan Rekor →
              </AppLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 w-full max-w-md rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] px-4 py-3 text-left">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#C9D8F6] bg-white text-[#3B66F5]">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-[#1E2B48]">
            Catatan Waktu · {meta.symbol} {meta.label}
          </p>
          <p className="mt-0.5 text-xs font-bold text-[#475569] tabular-nums">
            {formatPaceSeconds(record.avgSecondsPerQuestion)} · Total{' '}
            {formatIndonesianSeconds(record.elapsedSeconds)} ({record.questionCount} soal)
          </p>
          {previousBestAvgSeconds !== null && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84] tabular-nums">
              Rekor terbaikmu: {formatPaceSeconds(previousBestAvgSeconds)}
              {gapToBest !== null && gapToBest > 0
                ? ` — tinggal ${gapToBest.toFixed(1).replace('.', ',')} dtk/soal lagi untuk memecahkannya!`
                : ' — wah, menyamai rekor terbaikmu!'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
