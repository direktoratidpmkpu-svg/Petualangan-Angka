import type { KilatTargetSeconds, OperationCategory } from '../types/app';

export const KILAT_TOTAL_QUESTIONS = 10;

export interface KilatTargetOption {
  seconds: KilatTargetSeconds;
  label: string;
  subtitle: string;
  timeBonusPerSec: number;
}

export const KILAT_TARGET_OPTIONS: readonly KilatTargetOption[] = [
  {
    seconds: 90,
    label: '90 detik',
    subtitle: 'Santai · Cocok pemanasan',
    timeBonusPerSec: 4,
  },
  {
    seconds: 60,
    label: '60 detik',
    subtitle: 'Cepat · Target standar',
    timeBonusPerSec: 6,
  },
  {
    seconds: 45,
    label: '45 detik',
    subtitle: 'Super Kilat · Bonus ekstra',
    timeBonusPerSec: 10,
  },
];

export const KILAT_OPERATION_META: Record<
  OperationCategory,
  { label: string; symbol: '+' | '−' | '×' | '÷' }
> = {
  tambah: { label: 'Tambah', symbol: '+' },
  kurang: { label: 'Kurang', symbol: '−' },
  kali: { label: 'Kali', symbol: '×' },
  bagi: { label: 'Bagi', symbol: '÷' },
};

export function getKilatTargetOption(seconds: KilatTargetSeconds): KilatTargetOption {
  return KILAT_TARGET_OPTIONS.find((opt) => opt.seconds === seconds) ?? KILAT_TARGET_OPTIONS[1];
}

/**
 * Transparent child-friendly score formula for each correctly answered question:
 * - Base: 100 pts (75 pts if answered after a retry)
 * - Streak bonus: +20 pts per consecutive first-try correct answer (capped at +100)
 */
export function calculateKilatQuestionPoints(params: {
  firstTry: boolean;
  nextStreak: number;
}): number {
  const base = params.firstTry ? 100 : 75;
  const streakBonus = params.firstTry ? Math.min(100, Math.max(0, params.nextStreak - 1) * 20) : 0;
  return base + streakBonus;
}

/** Bonus points awarded when all 10 questions are completed before the target timer hits 0. */
export function calculateKilatTimeBonus(
  remainingSeconds: number,
  targetSeconds: KilatTargetSeconds
): number {
  const safeRemaining = Math.max(0, Math.floor(remainingSeconds));
  if (safeRemaining <= 0) return 0;
  const opt = getKilatTargetOption(targetSeconds);
  return safeRemaining * opt.timeBonusPerSec;
}

export const LALA_KILAT_CHEERS: readonly string[] = [
  'Wussh! Cepat dan tepat sekali!',
  'Keren! Lanjut soal berikutnya!',
  'Mantap! Fokusmu luar biasa!',
  'Hebat! Skor terus melesat naik!',
  'Kilat sekali! Pertahankan ritmemu!',
];
