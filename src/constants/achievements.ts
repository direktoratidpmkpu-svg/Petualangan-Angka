import type {
  AchievementBadgeMeta,
  AchievementStats,
  OperationStats,
} from '../types/app';

export const ACHIEVEMENT_BADGES: readonly AchievementBadgeMeta[] = [
  {
    id: 'langkah-pertama',
    name: 'Langkah Pertama',
    shortTitle: '1 Sesi',
    emoji: '🌱',
    shape: 'medal',
    requirementLabel: 'Selesaikan 1 sesi belajar bersama Lala',
    unlockedMessage: 'Hore! Kamu sudah menyelesaikan sesi pertamamu bersama Lala!',
    ribbonColor: '#15803D',
    emblemFill: '#DCFCE7',
    emblemStroke: '#22C55E',
    target: 1,
    unitLabel: 'sesi',
  },
  {
    id: 'penghitung-andal',
    name: 'Penghitung Andal',
    shortTitle: '10 Benar',
    emoji: '🎯',
    shape: 'shield',
    requirementLabel: 'Jawab 10 soal matematika dengan benar',
    unlockedMessage: 'Mantap! 10 soal berhasil kamu jawab dengan tepat!',
    ribbonColor: '#2563EB',
    emblemFill: '#DBEAFE',
    emblemStroke: '#3B82F6',
    target: 10,
    unitLabel: 'soal',
  },
  {
    id: 'bintang-50-soal',
    name: 'Bintang 50 Soal',
    shortTitle: '50 Benar',
    emoji: '🌟',
    shape: 'star',
    requirementLabel: 'Jawab 50 soal matematika dengan benar',
    unlockedMessage: 'Luar biasa! Kamu sudah menjawab 50 soal dengan benar bersama Lala!',
    ribbonColor: '#B45309',
    emblemFill: '#FEF3C7',
    emblemStroke: '#F59E0B',
    target: 50,
    unitLabel: 'soal',
  },
  {
    id: 'teliti-tanpa-salah',
    name: 'Teliti Tanpa Salah',
    shortTitle: '1 Sesi Rapi',
    emoji: '💎',
    shape: 'diamond',
    requirementLabel: 'Selesaikan 1 sesi penuh tanpa salah',
    unlockedMessage: 'Keren sekali! Kamu berhasil menyelesaikan satu sesi penuh tanpa salah!',
    ribbonColor: '#0284C7',
    emblemFill: '#E0F2FE',
    emblemStroke: '#0EA5E9',
    target: 1,
    unitLabel: 'sesi',
  },
  {
    id: 'lima-sesi-sempurna',
    name: '5 Sesi Tanpa Salah',
    shortTitle: '5 Beruntun',
    emoji: '👑',
    shape: 'crown',
    requirementLabel: 'Selesaikan 5 sesi berturut-turut tanpa salah',
    unlockedMessage: 'Juara sejati! 5 sesi berturut-turut selesai mulus tanpa satu pun salah!',
    ribbonColor: '#7C3AED',
    emblemFill: '#EDE9FE',
    emblemStroke: '#8B5CF6',
    target: 5,
    unitLabel: 'sesi beruntun',
  },
  {
    id: 'master-empat-operasi',
    name: 'Master 4 Operasi',
    shortTitle: '+ − × ÷',
    emoji: '🧭',
    shape: 'compass',
    requirementLabel: 'Jawab benar di Tambah, Kurang, Kali, dan Bagi',
    unlockedMessage: 'Hebat! Kamu sudah menaklukkan semua operasi hitung (+, −, ×, ÷)!',
    ribbonColor: '#0D9488',
    emblemFill: '#CCFBF1',
    emblemStroke: '#14B8A6',
    target: 4,
    unitLabel: 'operasi',
  },
] as const;

export const ACHIEVEMENT_BADGE_BY_ID: Record<string, AchievementBadgeMeta> =
  ACHIEVEMENT_BADGES.reduce<Record<string, AchievementBadgeMeta>>((acc, badge) => {
    acc[badge.id] = badge;
    return acc;
  }, {});

export interface AchievementProgressInput {
  completedSessionsCount: number;
  achievementStats: AchievementStats;
  operationStats: OperationStats;
}

export interface AchievementBadgeStatus {
  badge: AchievementBadgeMeta;
  unlocked: boolean;
  current: number;
  target: number;
  progressPct: number;
}

function countMasteredOperations(operationStats: OperationStats): number {
  const ops: (keyof OperationStats)[] = ['tambah', 'kurang', 'kali', 'bagi'];
  return ops.filter((op) => (operationStats[op]?.firstTryCorrect ?? 0) > 0).length;
}

export function getAchievementMetricValue(
  badgeId: string,
  input: AchievementProgressInput
): number {
  switch (badgeId) {
    case 'langkah-pertama':
      return Math.max(0, input.completedSessionsCount);
    case 'penghitung-andal':
    case 'bintang-50-soal':
      return Math.max(0, input.achievementStats.totalCorrectAnswers);
    case 'teliti-tanpa-salah':
    case 'lima-sesi-sempurna':
      return Math.max(
        0,
        input.achievementStats.bestPerfectSessionStreak,
        input.achievementStats.currentPerfectSessionStreak
      );
    case 'master-empat-operasi':
      return countMasteredOperations(input.operationStats);
    default:
      return 0;
  }
}

/**
 * Evaluates and permanently merges unlocked achievement badges with current stats.
 */
export function syncUnlockedAchievementBadges(
  existingIds: readonly string[] | undefined,
  input: AchievementProgressInput
): string[] {
  const unlocked = new Set<string>();
  if (Array.isArray(existingIds)) {
    for (const id of existingIds) {
      if (ACHIEVEMENT_BADGE_BY_ID[id]) {
        unlocked.add(id);
      }
    }
  }

  for (const badge of ACHIEVEMENT_BADGES) {
    const current = getAchievementMetricValue(badge.id, input);
    if (current >= badge.target) {
      unlocked.add(badge.id);
    }
  }

  return ACHIEVEMENT_BADGES.map((b) => b.id).filter((id) => unlocked.has(id));
}

export function getAchievementBadgeStatuses(
  unlockedIds: readonly string[] | undefined,
  input: AchievementProgressInput
): AchievementBadgeStatus[] {
  const syncedSet = new Set(syncUnlockedAchievementBadges(unlockedIds, input));

  return ACHIEVEMENT_BADGES.map((badge) => {
    const unlocked = syncedSet.has(badge.id);
    const rawCurrent = getAchievementMetricValue(badge.id, input);
    const current = unlocked ? badge.target : Math.min(badge.target, rawCurrent);
    const progressPct = Math.min(100, Math.round((current / badge.target) * 100));

    return {
      badge,
      unlocked,
      current,
      target: badge.target,
      progressPct,
    };
  });
}
