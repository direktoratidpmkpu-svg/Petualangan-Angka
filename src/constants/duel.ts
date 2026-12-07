import type { DuelBadgeMeta, DuelDifficulty, DuelOperation } from '../types/app';

export const DUEL_TOTAL_QUESTIONS = 10;

export const DUEL_OPERATION_OPTIONS: readonly {
  id: DuelOperation;
  label: string;
  symbol: '+' | '−' | '×' | '÷';
  description: string;
  accentBg: string;
  accentText: string;
}[] = [
  {
    id: 'tambah',
    label: 'Tambah',
    symbol: '+',
    description: 'Penjumlahan cepat',
    accentBg: 'bg-[#EFF6FF]',
    accentText: 'text-[#3B66F5]',
  },
  {
    id: 'kurang',
    label: 'Kurang',
    symbol: '−',
    description: 'Pengurangan tangkas',
    accentBg: 'bg-[#FFF3E6]',
    accentText: 'text-[#EA580C]',
  },
  {
    id: 'kali',
    label: 'Kali',
    symbol: '×',
    description: 'Perkalian kilat',
    accentBg: 'bg-[#FEF3C7]',
    accentText: 'text-[#9A6316]',
  },
  {
    id: 'bagi',
    label: 'Bagi',
    symbol: '÷',
    description: 'Pembagian tepat',
    accentBg: 'bg-[#EFFAF3]',
    accentText: 'text-[#15803D]',
  },
] as const;

export const DUEL_DIFFICULTY_OPTIONS: readonly {
  id: DuelDifficulty;
  label: string;
  emoji: string;
  speedHint: string;
  rangeHint: string;
  minDelayMs: number;
  maxDelayMs: number;
  lalaAccuracy: number;
}[] = [
  {
    id: 'santai',
    label: 'Lala Santai',
    emoji: '🐢',
    speedHint: 'Mudah · ~6 dtk/soal',
    rangeHint: 'Angka kecil (1–10 / tabel 1–5)',
    minDelayMs: 5200,
    maxDelayMs: 7800,
    lalaAccuracy: 0.78,
  },
  {
    id: 'seru',
    label: 'Lala Ceria',
    emoji: '🐰',
    speedHint: 'Sedang · ~4 dtk/soal',
    rangeHint: 'Angka sedang (1–20 / tabel 2–8)',
    minDelayMs: 3400,
    maxDelayMs: 5400,
    lalaAccuracy: 0.88,
  },
  {
    id: 'tangkas',
    label: 'Lala Tangkas',
    emoji: '⚡',
    speedHint: 'Sulit · ~3 dtk/soal',
    rangeHint: 'Angka besar (1–50 / tabel 2–10)',
    minDelayMs: 2200,
    maxDelayMs: 3700,
    lalaAccuracy: 0.94,
  },
] as const;

export const DUEL_BADGES: readonly DuelBadgeMeta[] = [
  {
    id: 'duel-tambah',
    name: 'Kilat Tambah',
    emoji: '⚡',
    requirementLabel: 'Menang Duel Tambah (+)',
    description: 'Kamu lebih cepat dari Lala saat berhitung penjumlahan!',
    accentBg: 'bg-[#EFF6FF]',
    accentBorder: 'border-[#93C5FD]',
  },
  {
    id: 'duel-kurang',
    name: 'Jagoan Kurang',
    emoji: '🎯',
    requirementLabel: 'Menang Duel Kurang (−)',
    description: 'Ketepatanmu saat pengurangan bikin Lala kagum!',
    accentBg: 'bg-[#FFF3E6]',
    accentBorder: 'border-[#FDBA74]',
  },
  {
    id: 'duel-kali',
    name: 'Roket Kali',
    emoji: '🚀',
    requirementLabel: 'Menang Duel Kali (×)',
    description: 'Perkalianmu melesat cepat menembus garis finis!',
    accentBg: 'bg-[#FEF3C7]',
    accentBorder: 'border-[#E6CE82]',
  },
  {
    id: 'duel-bagi',
    name: 'Bintang Bagi',
    emoji: '💎',
    requirementLabel: 'Menang Duel Bagi (÷)',
    description: 'Kamu sangat sigap membagi angka dengan tepat!',
    accentBg: 'bg-[#EFFAF3]',
    accentBorder: 'border-[#86EFAC]',
  },
  {
    id: 'duel-tangkas',
    name: 'Penakluk Lala Tangkas',
    emoji: '👑',
    requirementLabel: 'Menang di level Lala Tangkas',
    description: 'Luar biasa! Kamu berhasil mengalahkan Lala pada kecepatan tertinggi!',
    accentBg: 'bg-[#FEF6DC]',
    accentBorder: 'border-[#F59E0B]',
  },
  {
    id: 'duel-sempurna',
    name: 'Duel Sempurna 10/10',
    emoji: '🏆',
    requirementLabel: 'Skor sempurna 10 dari 10 soal',
    description: 'Sepuluh soal beruntun semuanya berhasil kamu menangkan atas Lala!',
    accentBg: 'bg-[#DCFCE7]',
    accentBorder: 'border-[#4ADE80]',
  },
] as const;

export const DUEL_BADGE_BY_ID: Record<string, DuelBadgeMeta> = DUEL_BADGES.reduce<
  Record<string, DuelBadgeMeta>
>((acc, badge) => {
  acc[badge.id] = badge;
  return acc;
}, {});

export function getDuelDifficultyConfig(difficulty: DuelDifficulty) {
  return (
    DUEL_DIFFICULTY_OPTIONS.find((item) => item.id === difficulty) ?? DUEL_DIFFICULTY_OPTIONS[0]
  );
}

/**
 * Evaluates which unique Duel Lala badges were earned from a completed 10-question duel.
 */
export function evaluateEarnedDuelBadges(params: {
  operation: DuelOperation;
  difficulty: DuelDifficulty;
  playerScore: number;
  lalaScore: number;
}): string[] {
  const { operation, difficulty, playerScore, lalaScore } = params;
  const won = playerScore > lalaScore;
  const earned: string[] = [];

  if (won) {
    earned.push(`duel-${operation}`);
    if (difficulty === 'tangkas') {
      earned.push('duel-tangkas');
    }
  }

  if (playerScore >= DUEL_TOTAL_QUESTIONS) {
    earned.push('duel-sempurna');
  }

  return earned;
}
