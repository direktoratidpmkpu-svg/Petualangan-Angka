import type { LalaLevelInfo } from '../types/app';

interface LalaLevelTier {
  level: number;
  minXp: number;
  title: string;
  emoji: string;
  blurb: string;
}

export const LALA_LEVEL_TIERS: readonly LalaLevelTier[] = [
  {
    level: 1,
    minXp: 0,
    title: 'Lala Pemula',
    emoji: '🌱',
    blurb: 'Baru memulai petualangan angka bersama teman baru!',
  },
  {
    level: 2,
    minXp: 40,
    title: 'Lala Penjelajah',
    emoji: '🌼',
    blurb: 'Sudah makin percaya diri menjelajahi soal-soal seru!',
  },
  {
    level: 3,
    minXp: 100,
    title: 'Lala Ceria',
    emoji: '🌟',
    blurb: 'Berhitung makin lancar dengan penuh semangat!',
  },
  {
    level: 4,
    minXp: 180,
    title: 'Lala Bintang',
    emoji: '🚀',
    blurb: 'Melesat cepat menaklukkan berbagai tantangan angka!',
  },
  {
    level: 5,
    minXp: 280,
    title: 'Lala Sahabat Angka',
    emoji: '🎖️',
    blurb: 'Teman berhitung yang sabar, teliti, dan hebat!',
  },
  {
    level: 6,
    minXp: 400,
    title: 'Lala Jawara Hitung',
    emoji: '👑',
    blurb: 'Sudah sangat mahir tambah, kurang, kali, dan bagi!',
  },
  {
    level: 7,
    minXp: 550,
    title: 'Lala Mahaguru Bintang',
    emoji: '✨',
    blurb: 'Bintang paling bersinar di seluruh Petualangan Angka!',
  },
] as const;

const REPEAT_LEVEL_STEP_XP = 150;

/**
 * Resolves Lala's current experience level, title, and XP progress bar data.
 * Scales seamlessly past Level 7 every +150 XP so XP always feels rewarding.
 */
export function getLalaLevelInfo(rawXp: number): LalaLevelInfo {
  const currentXp = Number.isFinite(rawXp) && rawXp > 0 ? Math.floor(rawXp) : 0;
  const lastTier = LALA_LEVEL_TIERS[LALA_LEVEL_TIERS.length - 1];

  if (currentXp >= lastTier.minXp) {
    const extraXp = currentXp - lastTier.minXp;
    const extraLevels = Math.floor(extraXp / REPEAT_LEVEL_STEP_XP);
    const level = lastTier.level + extraLevels;
    const levelMinXp = lastTier.minXp + extraLevels * REPEAT_LEVEL_STEP_XP;
    const nextLevelXp = levelMinXp + REPEAT_LEVEL_STEP_XP;
    const xpInLevel = currentXp - levelMinXp;
    const xpRequiredForNext = REPEAT_LEVEL_STEP_XP;
    const progressPercent = Math.min(100, Math.round((xpInLevel / xpRequiredForNext) * 100));

    return {
      level,
      title: lastTier.title,
      emoji: lastTier.emoji,
      blurb: lastTier.blurb,
      currentXp,
      levelMinXp,
      nextLevelXp,
      xpInLevel,
      xpRequiredForNext,
      progressPercent,
    };
  }

  let matchedIndex = 0;
  for (let i = 0; i < LALA_LEVEL_TIERS.length; i += 1) {
    if (currentXp >= LALA_LEVEL_TIERS[i].minXp) {
      matchedIndex = i;
    } else {
      break;
    }
  }

  const tier = LALA_LEVEL_TIERS[matchedIndex];
  const nextTier = LALA_LEVEL_TIERS[matchedIndex + 1];
  const levelMinXp = tier.minXp;
  const nextLevelXp = nextTier.minXp;
  const xpInLevel = currentXp - levelMinXp;
  const xpRequiredForNext = Math.max(1, nextLevelXp - levelMinXp);
  const progressPercent = Math.min(100, Math.round((xpInLevel / xpRequiredForNext) * 100));

  return {
    level: tier.level,
    title: tier.title,
    emoji: tier.emoji,
    blurb: tier.blurb,
    currentXp,
    levelMinXp,
    nextLevelXp,
    xpInLevel,
    xpRequiredForNext,
    progressPercent,
  };
}

/** XP earned after completing a regular practice session (Tambah & Kurang / Kali & Bagi). */
export function calculatePracticeSessionXp(params?: {
  starsEarned?: number;
  totalQuestions?: number;
}): number {
  const stars = Math.max(0, Math.floor(params?.starsEarned ?? 5));
  const questions = Math.max(0, Math.floor(params?.totalQuestions ?? stars));
  // 25 base XP for finishing a session + 5 XP per star earned (e.g., 5-question session = 50 XP)
  const bonus = Math.max(stars, Math.min(questions, 10)) * 5;
  return 25 + bonus;
}

/** XP earned after finishing a 10-question Duel Lala match. */
export function calculateDuelSessionXp(params: {
  playerScore: number;
  lalaScore: number;
}): number {
  const score = Math.max(0, Math.min(10, Math.floor(params.playerScore)));
  const won = params.playerScore > params.lalaScore;
  const tied = params.playerScore === params.lalaScore;
  return 30 + score * 4 + (won ? 15 : tied ? 8 : 0);
}

/** XP earned after finishing a calm-paced Tantangan Waktu run. */
export function calculateTimeChallengeXp(params: {
  solvedCount: number;
  bestStreak: number;
}): number {
  const solved = Math.max(0, Math.min(40, Math.floor(params.solvedCount)));
  const streakBonus = Math.min(15, Math.floor(Math.max(0, params.bestStreak) * 1.5));
  return 20 + solved * 3 + streakBonus;
}

/** XP earned after finishing a 10-question Mode Kilat run. */
export function calculateKilatXp(params: {
  correctCount: number;
  beatTargetTime: boolean;
}): number {
  const correct = Math.max(0, Math.min(10, Math.floor(params.correctCount)));
  return 25 + correct * 4 + (params.beatTargetTime ? 15 : 0);
}


