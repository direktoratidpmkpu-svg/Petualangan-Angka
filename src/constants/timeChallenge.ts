import type {
  TimeChallengeDuration,
  TimeChallengeLevel,
  TimeChallengeMode,
} from '../types/app';

export interface TimeChallengeDurationOption {
  seconds: TimeChallengeDuration;
  label: string;
  subtitle: string;
  emoji: string;
}

export interface TimeChallengeModeOption {
  id: TimeChallengeMode;
  label: string;
  symbol: string;
  description: string;
  accentBg: string;
  accentText: string;
}

export interface TimeChallengeLevelOption {
  id: TimeChallengeLevel;
  label: string;
  emoji: string;
  rangeHint: string;
}

export const TIME_CHALLENGE_DURATION_OPTIONS: readonly TimeChallengeDurationOption[] = [
  {
    seconds: 30,
    label: '30 Detik',
    subtitle: 'Pemanasan cepat & ringan',
    emoji: '🌤️',
  },
  {
    seconds: 45,
    label: '45 Detik',
    subtitle: 'Pas untuk ritme santai',
    emoji: '☀️',
  },
  {
    seconds: 60,
    label: '60 Detik',
    subtitle: 'Sesi 1 menit penuh seru',
    emoji: '🌈',
  },
] as const;

export const TIME_CHALLENGE_MODE_OPTIONS: readonly TimeChallengeModeOption[] = [
  {
    id: 'tambah-kurang',
    label: 'Tambah & Kurang',
    symbol: '+ −',
    description: 'Penjumlahan & pengurangan',
    accentBg: 'bg-[#EFF6FF]',
    accentText: 'text-[#3B66F5]',
  },
  {
    id: 'kali-bagi',
    label: 'Kali & Bagi',
    symbol: '× ÷',
    description: 'Perkalian & pembagian',
    accentBg: 'bg-[#FEF6DC]',
    accentText: 'text-[#9A6316]',
  },
  {
    id: 'campur',
    label: 'Campur Semua',
    symbol: '±×÷',
    description: 'Semua operasi bergantian',
    accentBg: 'bg-[#EFFAF3]',
    accentText: 'text-[#15803D]',
  },
  {
    id: 'tambah',
    label: 'Tambah Cepat',
    symbol: '+',
    description: 'Khusus penjumlahan',
    accentBg: 'bg-[#FFF3E6]',
    accentText: 'text-[#B45309]',
  },
] as const;

export const TIME_CHALLENGE_LEVEL_OPTIONS: readonly TimeChallengeLevelOption[] = [
  {
    id: 'santai',
    label: 'Santai',
    emoji: '🌱',
    rangeHint: 'Angka kecil (1–10)',
  },
  {
    id: 'seru',
    label: 'Seru',
    emoji: '🌿',
    rangeHint: 'Angka sedang (1–20)',
  },
  {
    id: 'tangkas',
    label: 'Tangkas',
    emoji: '✨',
    rangeHint: 'Angka menantang',
  },
] as const;

export const LALA_TIME_CHALLENGE_CHEERS: readonly string[] = [
  'Tepat sekali! Lanjut santai ke soal berikutnya!',
  'Asyik, cepat dan tenang!',
  'Keren! Pikiranmu makin lincah!',
  'Hore, betul! Terus ikuti ritmemu ya!',
  'Mantap! Lala ikut semangat melihatmu!',
] as const;

export function getTimeChallengeModeOption(
  mode: TimeChallengeMode
): TimeChallengeModeOption {
  return (
    TIME_CHALLENGE_MODE_OPTIONS.find((item) => item.id === mode) ??
    TIME_CHALLENGE_MODE_OPTIONS[0]
  );
}

export function getTimeChallengeLevelOption(
  level: TimeChallengeLevel
): TimeChallengeLevelOption {
  return (
    TIME_CHALLENGE_LEVEL_OPTIONS.find((item) => item.id === level) ??
    TIME_CHALLENGE_LEVEL_OPTIONS[0]
  );
}
