import { createDefaultAvatarWardrobe } from './avatarAccessories';
import { createDefaultStickerBook } from './stickers';
import { createDefaultDailyActivity } from '../lib/dailyActivity';
import { createDefaultDailyPuzzleProgress } from '../lib/dailyPuzzleGenerator';
import type {
  AvatarId,
  AvatarMeta,
  AvatarProgress,
  CompanionSettings,
  DifficultyStep,
  MiniMission,
  OperationCategory,
  OperationHighScores,
  OperationStats,
  StarMapMilestone,
} from '../types/app';

export const STORAGE_KEY = 'petualangan-angka:state:v1';
export const STORAGE_VERSION = 1;
export const MAX_REVIEW_QUEUE_SIZE = 10;
export const MAX_LEARNING_LOG_SIZE = 10;
export const MAX_HIGH_SCORES_PER_OPERATION = 5;

export const AVATARS: readonly AvatarMeta[] = [
  {
    id: 'kucing',
    name: 'Kucing',
    emoji: '🐱',
    accentBg: 'bg-[#FFF7ED]',
    accentRing: 'ring-[#FDBA74]',
  },
  {
    id: 'beruang',
    name: 'Beruang',
    emoji: '🐻',
    accentBg: 'bg-[#FEF3C7]',
    accentRing: 'ring-[#FCD34D]',
  },
  {
    id: 'panda',
    name: 'Panda',
    emoji: '🐼',
    accentBg: 'bg-[#ECFDF5]',
    accentRing: 'ring-[#6EE7B7]',
  },
  {
    id: 'rubah',
    name: 'Rubah',
    emoji: '🦊',
    accentBg: 'bg-[#EFF6FF]',
    accentRing: 'ring-[#93C5FD]',
  },
] as const;

export const AVATAR_IDS: readonly AvatarId[] = AVATARS.map((a) => a.id);

export const DEFAULT_COMPANION_SETTINGS: CompanionSettings = {
  questionsPerSession: 5,
  maxNumber: 20,
  soundEnabled: true,
  autoReadQuestion: false,
  ambientSound: 'off',
  ambientVolume: 0.38,
  soundtrackEnabled: false,
  soundtrackVolume: 0.36,
  soundtrackTempoMode: 'auto',
  colorTheme: 'langit',
  homeMenuMode: 'simpel',
};

export const AMBIENT_SOUND_OPTIONS: readonly {
  id: CompanionSettings['ambientSound'];
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'off',
    label: 'Mati',
    shortLabel: 'Suara Alam',
    description: 'Belajar dalam suasana hening',
  },
  {
    id: 'birds',
    label: 'Kicau Burung',
    shortLabel: 'Kicau Burung',
    description: 'Angin pagi lembut & kicau burung taman',
  },
  {
    id: 'stream',
    label: 'Gemericik Air',
    shortLabel: 'Gemericik Air',
    description: 'Aliran sungai tenang & tetes air halus',
  },
] as const;

export const QUESTION_COUNT_OPTIONS = [3, 5, 8, 10] as const;
export const MAX_NUMBER_OPTIONS = [10, 20, 50, 100] as const;

export const OPERATION_CATEGORIES: readonly {
  id: OperationCategory;
  label: string;
  symbol: string;
}[] = [
  { id: 'tambah', label: 'Tambah', symbol: '+' },
  { id: 'kurang', label: 'Kurang', symbol: '−' },
  { id: 'kali', label: 'Kali', symbol: '×' },
  { id: 'bagi', label: 'Bagi', symbol: '÷' },
] as const;

export const DIFFICULTY_STEP_META: Record<
  DifficultyStep,
  { badge: string; label: string; emoji: string }
> = {
  1: { badge: 'Langkah 1', label: 'Mulai mudah', emoji: '🌱' },
  2: { badge: 'Langkah 2', label: 'Makin lancar', emoji: '🌿' },
  3: { badge: 'Langkah 3', label: 'Tantangan seru', emoji: '✨' },
};

/**
 * Computes effective numeric cap for each gentle difficulty step:
 * - Langkah 1: small numbers (results up to 10) for early confidence
 * - Langkah 2: up to 15 or 75% of maxNumber
 * - Langkah 3: full configured maxNumber (10, 20, or 50)
 */
export function getDifficultyStepMaxNumber(step: DifficultyStep, maxNumber: number): number {
  const safeMax = Math.max(6, Math.floor(maxNumber));
  if (step === 1) {
    return Math.min(safeMax, 10);
  }
  if (step === 2) {
    const seventyFivePercent = Math.round(safeMax * 0.75);
    return Math.min(safeMax, Math.max(10, seventyFivePercent));
  }
  return safeMax;
}

export function createDefaultOperationStats(): OperationStats {
  return {
    tambah: { firstTryCorrect: 0, totalAttempts: 0 },
    kurang: { firstTryCorrect: 0, totalAttempts: 0 },
    kali: { firstTryCorrect: 0, totalAttempts: 0 },
    bagi: { firstTryCorrect: 0, totalAttempts: 0 },
  };
}

export function createDefaultOperationHighScores(): OperationHighScores {
  return {
    tambah: [],
    kurang: [],
    kali: [],
    bagi: [],
  };
}

export const STAR_MAP_MILESTONES: readonly StarMapMilestone[] = [
  {
    id: 'kebun-apel',
    name: 'Kebun Apel',
    emoji: '🌳',
    requiredStars: 5,
  },
  {
    id: 'hutan-ceria',
    name: 'Hutan Ceria',
    emoji: '🌲',
    requiredStars: 10,
  },
  {
    id: 'taman-bintang',
    name: 'Taman Bintang',
    emoji: '🎠',
    requiredStars: 15,
  },
] as const;

export const STAR_MAP_STICKER_IDS: readonly string[] = STAR_MAP_MILESTONES.map((m) => m.id);

export function createDefaultStickers(totalStars = 0): Record<string, boolean> {
  return STAR_MAP_MILESTONES.reduce<Record<string, boolean>>((acc, milestone) => {
    acc[milestone.id] = totalStars >= milestone.requiredStars;
    return acc;
  }, {});
}

export function syncStickersWithStars(
  existing: Record<string, boolean>,
  totalStars: number
): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  for (const milestone of STAR_MAP_MILESTONES) {
    next[milestone.id] = Boolean(existing[milestone.id]) || totalStars >= milestone.requiredStars;
  }
  return next;
}

export function computeMiniMissionForStars(totalStars: number): MiniMission {
  if (totalStars < 5) {
    return {
      id: 'keranjang-apel-lala',
      emoji: '🍎',
      title: 'Keranjang apel Lala',
      description:
        'Bantu Lala mengumpulkan lima apel. Satu soal selesai, satu apel terkumpul.',
      target: 5,
      progress: Math.max(0, totalStars),
      completed: false,
      mode: 'tambah-kurang',
    };
  }

  const bekalProgress = Math.min(5, totalStars - 5);
  return {
    id: 'bekal-untuk-teman-lala',
    emoji: '🧺',
    title: 'Bekal untuk teman Lala',
    description:
      bekalProgress >= 5
        ? 'Hore! Semua bekal untuk teman Lala sudah siap untuk piknik ceria!'
        : 'Kumpulkan lima bintang lagi untuk menyiapkan bekal piknik teman-teman Lala.',
    target: 5,
    progress: bekalProgress,
    completed: bekalProgress >= 5,
    mode: 'tambah-kurang',
  };
}

export function createDefaultMiniMission(): MiniMission {
  return computeMiniMissionForStars(0);
}

export function createDefaultAvatarProgress(avatarId: AvatarId): AvatarProgress {
  const operationStats = createDefaultOperationStats();
  return {
    avatarId,
    totalStars: 0,
    spentStars: 0,
    completedSessionsCount: 0,
    lalaXp: 0,
    lastCelebratedLalaLevel: 1,
    starMapStickers: createDefaultStickers(0),
    stickerBook: createDefaultStickerBook({
      totalStars: 0,
      completedSessionsCount: 0,
      operationStats,
    }),
    avatarWardrobe: createDefaultAvatarWardrobe(),
    dailyPuzzle: createDefaultDailyPuzzleProgress(),
    dailyActivity: createDefaultDailyActivity(),
    duelBadges: [],
    duelStats: {
      totalDuels: 0,
      wins: 0,
    },
    timeChallengeStats: {
      totalRuns: 0,
      totalSolved: 0,
      bestStreak: 0,
      bestScoreByDuration: {
        30: 0,
        45: 0,
        60: 0,
      },
    },
    kilatStats: {
      totalRuns: 0,
      bestScore: 0,
      fastestClearSeconds: null,
      targetClears: 0,
    },
    achievementStats: {
      totalCorrectAnswers: 0,
      currentPerfectSessionStreak: 0,
      bestPerfectSessionStreak: 0,
    },
    unlockedAchievementBadges: [],
    learningLog: [],
    activeMiniMission: createDefaultMiniMission(),
    pendingSessions: {
      'tambah-kurang': null,
      'kali-bagi': null,
    },
    companionSettings: { ...DEFAULT_COMPANION_SETTINGS },
    operationStats,
    operationHighScores: createDefaultOperationHighScores(),
    reviewQueue: [],
  };
}
