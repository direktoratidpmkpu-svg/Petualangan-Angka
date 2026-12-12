import {
  AVATAR_IDS,
  computeMiniMissionForStars,
  createDefaultAvatarProgress,
  createDefaultOperationHighScores,
  createDefaultOperationStats,
  DEFAULT_COMPANION_SETTINGS,
  MAX_HIGH_SCORES_PER_OPERATION,
  MAX_LEARNING_LOG_SIZE,
  MAX_REVIEW_QUEUE_SIZE,
  OPERATION_CATEGORIES,
  STORAGE_KEY,
  STORAGE_VERSION,
  syncStickersWithStars,
} from '../constants/avatars';
import { syncUnlockedAchievementBadges } from '../constants/achievements';
import {
  AVATAR_ACCESSORY_BY_ID,
  createDefaultAvatarWardrobe,
} from '../constants/avatarAccessories';
import { DUEL_BADGE_BY_ID } from '../constants/duel';
import { getLalaLevelInfo } from '../constants/lalaXp';
import { STICKER_BOOK_BY_ID, syncStickerBookWithProgress } from '../constants/stickers';
import { isColorThemeId } from '../constants/themes';
import { createDefaultDailyActivity, seedDailyActivityFromLegacy } from './dailyActivity';
import { createDefaultDailyPuzzleProgress } from './dailyPuzzleGenerator';
import type {
  AppStorageState,
  AvatarId,
  AvatarProgress,
  AvatarWardrobeState,
  CompanionSettings,
  DailyActivityStats,
  DailyPuzzleProgress,
  GameMode,
  LearningLogEntry,
  LearningLogMode,
  OperationCategory,
  OperationHighScores,
  OperationStats,
  OperationTimeRecord,
  PendingSession,
  PlacedStickerEntry,
  ReviewQueueItem,
  StickerBookState,
} from '../types/app';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAvatarId(value: unknown): value is AvatarId {
  return typeof value === 'string' && (AVATAR_IDS as readonly string[]).includes(value);
}

function sanitizePendingSession(raw: unknown, expectedMode: GameMode): PendingSession | null {
  if (!isRecord(raw)) return null;
  const totalQuestions =
    typeof raw.totalQuestions === 'number' &&
    Number.isFinite(raw.totalQuestions) &&
    raw.totalQuestions >= 1
      ? Math.floor(raw.totalQuestions)
      : null;
  const currentQuestion =
    typeof raw.currentQuestion === 'number' &&
    Number.isFinite(raw.currentQuestion) &&
    raw.currentQuestion >= 1
      ? Math.floor(raw.currentQuestion)
      : null;

  if (!totalQuestions || !currentQuestion || currentQuestion > totalQuestions) {
    return null;
  }

  return {
    mode: expectedMode,
    currentQuestion,
    totalQuestions,
    correctCount:
      typeof raw.correctCount === 'number' &&
      Number.isFinite(raw.correctCount) &&
      raw.correctCount >= 0
        ? Math.floor(raw.correctCount)
        : 0,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    payload: isRecord(raw.payload) ? raw.payload : undefined,
  };
}

function sanitizeCompanionSettings(raw: unknown): CompanionSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_COMPANION_SETTINGS };
  }

  const questionsPerSession =
    typeof raw.questionsPerSession === 'number' &&
    Number.isFinite(raw.questionsPerSession) &&
    raw.questionsPerSession >= 1 &&
    raw.questionsPerSession <= 20
      ? Math.floor(raw.questionsPerSession)
      : DEFAULT_COMPANION_SETTINGS.questionsPerSession;

  const maxNumber =
    typeof raw.maxNumber === 'number' &&
    Number.isFinite(raw.maxNumber) &&
    raw.maxNumber >= 5 &&
    raw.maxNumber <= 100
      ? Math.floor(raw.maxNumber)
      : DEFAULT_COMPANION_SETTINGS.maxNumber;

  const soundEnabled =
    typeof raw.soundEnabled === 'boolean'
      ? raw.soundEnabled
      : DEFAULT_COMPANION_SETTINGS.soundEnabled;

  const autoReadQuestion =
    typeof raw.autoReadQuestion === 'boolean'
      ? raw.autoReadQuestion
      : DEFAULT_COMPANION_SETTINGS.autoReadQuestion;

  const ambientSound =
    raw.ambientSound === 'off' || raw.ambientSound === 'birds' || raw.ambientSound === 'stream'
      ? raw.ambientSound
      : DEFAULT_COMPANION_SETTINGS.ambientSound;

  const ambientVolume =
    typeof raw.ambientVolume === 'number' &&
    Number.isFinite(raw.ambientVolume) &&
    raw.ambientVolume >= 0.1 &&
    raw.ambientVolume <= 0.8
      ? Math.round(raw.ambientVolume * 100) / 100
      : DEFAULT_COMPANION_SETTINGS.ambientVolume;

  const soundtrackEnabled =
    typeof raw.soundtrackEnabled === 'boolean'
      ? raw.soundtrackEnabled
      : DEFAULT_COMPANION_SETTINGS.soundtrackEnabled;

  const soundtrackVolume =
    typeof raw.soundtrackVolume === 'number' &&
    Number.isFinite(raw.soundtrackVolume) &&
    raw.soundtrackVolume >= 0.1 &&
    raw.soundtrackVolume <= 0.8
      ? Math.round(raw.soundtrackVolume * 100) / 100
      : DEFAULT_COMPANION_SETTINGS.soundtrackVolume;

  const soundtrackTempoMode =
    raw.soundtrackTempoMode === 'auto' ||
    raw.soundtrackTempoMode === 'santai' ||
    raw.soundtrackTempoMode === 'seru' ||
    raw.soundtrackTempoMode === 'tangkas'
      ? raw.soundtrackTempoMode
      : DEFAULT_COMPANION_SETTINGS.soundtrackTempoMode;

  const colorTheme = isColorThemeId(raw.colorTheme)
    ? raw.colorTheme
    : DEFAULT_COMPANION_SETTINGS.colorTheme;

  const homeMenuMode =
    raw.homeMenuMode === 'simpel' || raw.homeMenuMode === 'lengkap'
      ? raw.homeMenuMode
      : DEFAULT_COMPANION_SETTINGS.homeMenuMode;

  return {
    questionsPerSession,
    maxNumber,
    soundEnabled,
    autoReadQuestion,
    ambientSound,
    ambientVolume,
    soundtrackEnabled,
    soundtrackVolume,
    soundtrackTempoMode,
    colorTheme,
    homeMenuMode,
  };
}

function sanitizeOperationStats(raw: unknown): OperationStats {
  const result = createDefaultOperationStats();
  if (!isRecord(raw)) return result;

  for (const { id } of OPERATION_CATEGORIES) {
    const entry = raw[id];
    if (!isRecord(entry)) continue;
    const totalAttempts =
      typeof entry.totalAttempts === 'number' &&
      Number.isFinite(entry.totalAttempts) &&
      entry.totalAttempts >= 0
        ? Math.floor(entry.totalAttempts)
        : 0;
    const rawFirstTry =
      typeof entry.firstTryCorrect === 'number' &&
      Number.isFinite(entry.firstTryCorrect) &&
      entry.firstTryCorrect >= 0
        ? Math.floor(entry.firstTryCorrect)
        : 0;
    result[id] = {
      firstTryCorrect: Math.min(rawFirstTry, totalAttempts),
      totalAttempts,
    };
  }

  return result;
}

const VALID_LOG_MODES: readonly LearningLogMode[] = [
  'mengenal-angka',
  'tambah-kurang',
  'kali-bagi',
  'penjaga-angka',
  'duel-lala',
  'tantangan-waktu',
  'tebak-gambar',
  'mode-kilat',
];

function sanitizeOperationHighScores(raw: unknown): OperationHighScores {
  const result = createDefaultOperationHighScores();
  if (!isRecord(raw)) return result;

  for (const { id } of OPERATION_CATEGORIES) {
    const rawList = raw[id];
    if (!Array.isArray(rawList)) continue;
    const cleaned: OperationTimeRecord[] = [];
    for (const item of rawList) {
      if (!isRecord(item)) continue;
      const elapsedSeconds =
        typeof item.elapsedSeconds === 'number' &&
        Number.isFinite(item.elapsedSeconds) &&
        item.elapsedSeconds > 0
          ? Math.round(item.elapsedSeconds * 10) / 10
          : null;
      const questionCount =
        typeof item.questionCount === 'number' &&
        Number.isFinite(item.questionCount) &&
        item.questionCount >= 1
          ? Math.floor(item.questionCount)
          : null;
      if (elapsedSeconds === null || questionCount === null) continue;
      const avgSecondsPerQuestion =
        typeof item.avgSecondsPerQuestion === 'number' &&
        Number.isFinite(item.avgSecondsPerQuestion) &&
        item.avgSecondsPerQuestion > 0
          ? Math.round(item.avgSecondsPerQuestion * 10) / 10
          : Math.round((elapsedSeconds / questionCount) * 10) / 10;
      const mode: LearningLogMode =
        typeof item.mode === 'string' &&
        (VALID_LOG_MODES as readonly string[]).includes(item.mode)
          ? (item.mode as LearningLogMode)
          : 'tambah-kurang';

      cleaned.push({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `hs-${id}-${cleaned.length}-${Date.now()}`,
        elapsedSeconds,
        avgSecondsPerQuestion,
        questionCount,
        mode,
        recordedAt:
          typeof item.recordedAt === 'string' ? item.recordedAt : new Date().toISOString(),
      });
    }
    cleaned.sort(
      (a, b) =>
        a.avgSecondsPerQuestion - b.avgSecondsPerQuestion ||
        a.elapsedSeconds - b.elapsedSeconds
    );
    result[id] = cleaned.slice(0, MAX_HIGH_SCORES_PER_OPERATION);
  }

  return result;
}

function sanitizeReviewQueue(raw: unknown): ReviewQueueItem[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ReviewQueueItem[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!isRecord(entry)) continue;

    const mode: GameMode | null =
      entry.mode === 'tambah-kurang' || entry.mode === 'kali-bagi' ? entry.mode : null;
    if (!mode) continue;

    const operator: ReviewQueueItem['operator'] | null =
      mode === 'tambah-kurang'
        ? entry.operator === '+' || entry.operator === '-'
          ? entry.operator
          : null
        : entry.operator === '×' || entry.operator === '÷'
          ? entry.operator
          : null;
    if (!operator) continue;

    const left =
      typeof entry.left === 'number' && Number.isInteger(entry.left) && entry.left >= 0 && entry.left <= 100
        ? entry.left
        : null;
    const right =
      typeof entry.right === 'number' && Number.isInteger(entry.right) && entry.right >= 0 && entry.right <= 100
        ? entry.right
        : null;
    const result =
      typeof entry.result === 'number' && Number.isInteger(entry.result) && entry.result >= 0 && entry.result <= 100
        ? entry.result
        : null;
    if (left === null || right === null || result === null) continue;

    // Verify mathematical consistency
    if (operator === '+' && left + right !== result) continue;
    if (operator === '-' && left - right !== result) continue;
    if (operator === '×' && (left < 1 || right < 1 || left * right !== result)) continue;
    if (operator === '÷' && (right < 1 || result < 1 || right * result !== left)) continue;

    const unknownSlot =
      mode === 'tambah-kurang' &&
      (entry.unknownSlot === 'left' || entry.unknownSlot === 'right' || entry.unknownSlot === 'result')
        ? entry.unknownSlot
        : undefined;

    const dedupeKey = `${mode}:${operator}:${left}:${right}:${unknownSlot ?? 'result'}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    cleaned.push({
      id: typeof entry.id === 'string' && entry.id.trim().length > 0 ? entry.id : `rev-${i}-${dedupeKey}`,
      mode,
      operator,
      left,
      right,
      result,
      unknownSlot,
      addedAt: typeof entry.addedAt === 'string' ? entry.addedAt : new Date().toISOString(),
    });
  }

  return cleaned.slice(-MAX_REVIEW_QUEUE_SIZE);
}

function sanitizeLearningLog(raw: unknown): LearningLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const validOps: readonly OperationCategory[] = ['tambah', 'kurang', 'kali', 'bagi'];
  const validModes: readonly LearningLogMode[] = [
    'mengenal-angka',
    'tambah-kurang',
    'kali-bagi',
    'penjaga-angka',
    'duel-lala',
    'tantangan-waktu',
    'tebak-gambar',
    'mode-kilat',
  ];

  const cleaned: LearningLogEntry[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!isRecord(entry)) continue;
    if (typeof entry.equation !== 'string' || entry.equation.trim().length === 0) continue;
    if (
      typeof entry.operation !== 'string' ||
      !(validOps as readonly string[]).includes(entry.operation)
    ) {
      continue;
    }
    if (
      typeof entry.mode !== 'string' ||
      !(validModes as readonly string[]).includes(entry.mode)
    ) {
      continue;
    }
    if (
      typeof entry.correctAnswer !== 'number' ||
      !Number.isFinite(entry.correctAnswer)
    ) {
      continue;
    }

    const selectedAnswer =
      typeof entry.selectedAnswer === 'number' && Number.isFinite(entry.selectedAnswer)
        ? Math.floor(entry.selectedAnswer)
        : null;

    cleaned.push({
      id:
        typeof entry.id === 'string' && entry.id.trim().length > 0
          ? entry.id
          : `log-${i}-${Date.now()}`,
      equation: entry.equation.trim().slice(0, 60),
      operation: entry.operation as OperationCategory,
      mode: entry.mode as LearningLogMode,
      selectedAnswer,
      correctAnswer: Math.floor(entry.correctAnswer),
      isCorrect: Boolean(entry.isCorrect),
      timestamp:
        typeof entry.timestamp === 'string' && entry.timestamp.trim().length > 0
          ? entry.timestamp
          : new Date().toISOString(),
    });

    if (cleaned.length >= MAX_LEARNING_LOG_SIZE) break;
  }

  return cleaned;
}

function sanitizeStickerBook(
  raw: unknown,
  progress: {
    totalStars: number;
    completedSessionsCount: number;
    operationStats: OperationStats;
  }
): StickerBookState {
  if (!isRecord(raw)) {
    return syncStickerBookWithProgress(undefined, progress);
  }

  const unlockedIds: string[] = [];
  if (Array.isArray(raw.unlockedIds)) {
    for (const id of raw.unlockedIds) {
      if (typeof id === 'string' && STICKER_BOOK_BY_ID[id]) {
        unlockedIds.push(id);
      }
    }
  }

  const placed: Record<string, PlacedStickerEntry> = {};
  if (isRecord(raw.placed)) {
    for (const [key, entry] of Object.entries(raw.placed)) {
      const catalogItem = STICKER_BOOK_BY_ID[key];
      if (!catalogItem || !isRecord(entry)) continue;
      const tiltDeg =
        typeof entry.tiltDeg === 'number' &&
        Number.isFinite(entry.tiltDeg) &&
        entry.tiltDeg >= -12 &&
        entry.tiltDeg <= 12
          ? entry.tiltDeg
          : catalogItem.defaultTiltDeg;
      placed[key] = {
        stickerId: key,
        placedAt:
          typeof entry.placedAt === 'string' ? entry.placedAt : new Date().toISOString(),
        tiltDeg,
      };
    }
  }

  return syncStickerBookWithProgress({ unlockedIds, placed }, progress);
}

function sanitizeDailyPuzzle(raw: unknown): DailyPuzzleProgress {
  if (!isRecord(raw)) {
    return createDefaultDailyPuzzleProgress();
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const lastSolvedDate =
    typeof raw.lastSolvedDate === 'string' && datePattern.test(raw.lastSolvedDate)
      ? raw.lastSolvedDate
      : null;

  const totalSolved =
    typeof raw.totalSolved === 'number' &&
    Number.isFinite(raw.totalSolved) &&
    raw.totalSolved >= 0
      ? Math.floor(raw.totalSolved)
      : 0;

  const streakDays =
    typeof raw.streakDays === 'number' &&
    Number.isFinite(raw.streakDays) &&
    raw.streakDays >= 0
      ? Math.floor(raw.streakDays)
      : 0;

  let lastReward: DailyPuzzleProgress['lastReward'] = null;
  if (isRecord(raw.lastReward)) {
    const rDate =
      typeof raw.lastReward.dateKey === 'string' &&
      datePattern.test(raw.lastReward.dateKey)
        ? raw.lastReward.dateKey
        : null;
    const bonusStars =
      typeof raw.lastReward.bonusStars === 'number' &&
      Number.isFinite(raw.lastReward.bonusStars) &&
      raw.lastReward.bonusStars >= 0
        ? Math.floor(raw.lastReward.bonusStars)
        : 0;
    const rareAccessoryId =
      typeof raw.lastReward.rareAccessoryId === 'string' &&
      AVATAR_ACCESSORY_BY_ID[raw.lastReward.rareAccessoryId]
        ? raw.lastReward.rareAccessoryId
        : null;

    if (rDate) {
      lastReward = {
        dateKey: rDate,
        bonusStars,
        rareAccessoryId,
      };
    }
  }

  return {
    lastSolvedDate,
    totalSolved,
    streakDays,
    lastReward,
  };
}

function sanitizeDailyActivity(
  raw: unknown,
  dailyPuzzle: DailyPuzzleProgress
): DailyActivityStats {
  if (!isRecord(raw)) {
    return seedDailyActivityFromLegacy(dailyPuzzle);
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const lastActiveDate =
    typeof raw.lastActiveDate === 'string' && datePattern.test(raw.lastActiveDate)
      ? raw.lastActiveDate
      : null;

  const currentStreakDays =
    typeof raw.currentStreakDays === 'number' &&
    Number.isFinite(raw.currentStreakDays) &&
    raw.currentStreakDays >= 0
      ? Math.floor(raw.currentStreakDays)
      : 0;

  const bestStreakDays = Math.max(
    currentStreakDays,
    typeof raw.bestStreakDays === 'number' &&
      Number.isFinite(raw.bestStreakDays) &&
      raw.bestStreakDays >= 0
      ? Math.floor(raw.bestStreakDays)
      : 0
  );

  const dateSet = new Set<string>();
  if (Array.isArray(raw.recentActiveDates)) {
    for (const item of raw.recentActiveDates) {
      if (typeof item === 'string' && datePattern.test(item)) {
        dateSet.add(item);
      }
    }
  }
  if (lastActiveDate) {
    dateSet.add(lastActiveDate);
  }

  const recentActiveDates = Array.from(dateSet).sort().slice(-30);

  if (!lastActiveDate && recentActiveDates.length === 0) {
    return createDefaultDailyActivity();
  }

  return {
    lastActiveDate: lastActiveDate ?? recentActiveDates[recentActiveDates.length - 1] ?? null,
    currentStreakDays,
    bestStreakDays,
    recentActiveDates,
  };
}

function sanitizeAvatarWardrobe(raw: unknown): AvatarWardrobeState {
  if (!isRecord(raw)) {
    return createDefaultAvatarWardrobe();
  }

  const ownedSet = new Set<string>();
  if (Array.isArray(raw.ownedIds)) {
    for (const id of raw.ownedIds) {
      if (typeof id === 'string' && AVATAR_ACCESSORY_BY_ID[id]) {
        ownedSet.add(id);
      }
    }
  }

  const rawEquipped = isRecord(raw.equipped) ? raw.equipped : {};
  const readSlot = (slot: 'hat' | 'glasses' | 'outfit'): string | null => {
    const val = rawEquipped[slot];
    if (typeof val !== 'string') return null;
    const meta = AVATAR_ACCESSORY_BY_ID[val];
    if (!meta || meta.slot !== slot || !ownedSet.has(val)) return null;
    return val;
  };

  return {
    ownedIds: Array.from(ownedSet),
    equipped: {
      hat: readSlot('hat'),
      glasses: readSlot('glasses'),
      outfit: readSlot('outfit'),
    },
  };
}

function sanitizeAvatarProgress(avatarId: AvatarId, raw: unknown): AvatarProgress {
  const defaults = createDefaultAvatarProgress(avatarId);
  if (!isRecord(raw)) return defaults;

  const totalStars =
    typeof raw.totalStars === 'number' && Number.isFinite(raw.totalStars) && raw.totalStars >= 0
      ? Math.floor(raw.totalStars)
      : 0;

  const spentStars =
    typeof raw.spentStars === 'number' && Number.isFinite(raw.spentStars) && raw.spentStars >= 0
      ? Math.min(totalStars, Math.floor(raw.spentStars))
      : 0;

  const completedSessionsCount =
    typeof raw.completedSessionsCount === 'number' &&
    Number.isFinite(raw.completedSessionsCount) &&
    raw.completedSessionsCount >= 0
      ? Math.floor(raw.completedSessionsCount)
      : 0;

  const existingStickers: Record<string, boolean> = {};
  if (isRecord(raw.starMapStickers)) {
    for (const [key, val] of Object.entries(raw.starMapStickers)) {
      if (typeof val === 'boolean') {
        existingStickers[key] = val;
      }
    }
  }

  const operationStats = sanitizeOperationStats(raw.operationStats);
  const rawPending = isRecord(raw.pendingSessions) ? raw.pendingSessions : {};

  const duelBadgesSet = new Set<string>();
  if (Array.isArray(raw.duelBadges)) {
    for (const id of raw.duelBadges) {
      if (typeof id === 'string' && DUEL_BADGE_BY_ID[id]) {
        duelBadgesSet.add(id);
      }
    }
  }

  const rawDuelStats = isRecord(raw.duelStats) ? raw.duelStats : {};
  const totalDuels =
    typeof rawDuelStats.totalDuels === 'number' &&
    Number.isFinite(rawDuelStats.totalDuels) &&
    rawDuelStats.totalDuels >= 0
      ? Math.floor(rawDuelStats.totalDuels)
      : 0;
  const rawWins =
    typeof rawDuelStats.wins === 'number' &&
    Number.isFinite(rawDuelStats.wins) &&
    rawDuelStats.wins >= 0
      ? Math.floor(rawDuelStats.wins)
      : 0;

  const lalaXp =
    typeof raw.lalaXp === 'number' && Number.isFinite(raw.lalaXp) && raw.lalaXp >= 0
      ? Math.floor(raw.lalaXp)
      : completedSessionsCount * 40;

  const currentLevel = getLalaLevelInfo(lalaXp).level;
  const lastCelebratedLalaLevel =
    typeof raw.lastCelebratedLalaLevel === 'number' &&
    Number.isFinite(raw.lastCelebratedLalaLevel) &&
    raw.lastCelebratedLalaLevel >= 1
      ? Math.min(currentLevel, Math.floor(raw.lastCelebratedLalaLevel))
      : currentLevel;

  const rawTimeChallenge = isRecord(raw.timeChallengeStats) ? raw.timeChallengeStats : {};
  const rawBestByDur = isRecord(rawTimeChallenge.bestScoreByDuration)
    ? rawTimeChallenge.bestScoreByDuration
    : {};
  const readNonNegInt = (val: unknown): number =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;

  const timeChallengeStats = {
    totalRuns: readNonNegInt(rawTimeChallenge.totalRuns),
    totalSolved: readNonNegInt(rawTimeChallenge.totalSolved),
    bestStreak: readNonNegInt(rawTimeChallenge.bestStreak),
    bestScoreByDuration: {
      30: readNonNegInt(rawBestByDur['30']),
      45: readNonNegInt(rawBestByDur['45']),
      60: readNonNegInt(rawBestByDur['60']),
    },
  };

  const rawKilat = isRecord(raw.kilatStats) ? raw.kilatStats : {};
  const fastestClearSeconds =
    typeof rawKilat.fastestClearSeconds === 'number' &&
    Number.isFinite(rawKilat.fastestClearSeconds) &&
    rawKilat.fastestClearSeconds > 0
      ? Math.round(rawKilat.fastestClearSeconds * 10) / 10
      : null;
  const kilatStats = {
    totalRuns: readNonNegInt(rawKilat.totalRuns),
    bestScore: readNonNegInt(rawKilat.bestScore),
    fastestClearSeconds,
    targetClears: readNonNegInt(rawKilat.targetClears),
  };

  const rawAchievementStats = isRecord(raw.achievementStats) ? raw.achievementStats : {};
  const inferredCorrectFromOps =
    operationStats.tambah.firstTryCorrect +
    operationStats.kurang.firstTryCorrect +
    operationStats.kali.firstTryCorrect +
    operationStats.bagi.firstTryCorrect;

  const totalCorrectAnswers =
    typeof rawAchievementStats.totalCorrectAnswers === 'number' &&
    Number.isFinite(rawAchievementStats.totalCorrectAnswers) &&
    rawAchievementStats.totalCorrectAnswers >= 0
      ? Math.floor(rawAchievementStats.totalCorrectAnswers)
      : Math.max(inferredCorrectFromOps, totalStars);

  const currentPerfectSessionStreak = readNonNegInt(
    rawAchievementStats.currentPerfectSessionStreak
  );
  const bestPerfectSessionStreak = Math.max(
    currentPerfectSessionStreak,
    readNonNegInt(rawAchievementStats.bestPerfectSessionStreak)
  );

  const achievementStats = {
    totalCorrectAnswers,
    currentPerfectSessionStreak,
    bestPerfectSessionStreak,
  };

  const rawUnlockedAchievements = Array.isArray(raw.unlockedAchievementBadges)
    ? raw.unlockedAchievementBadges.filter((id): id is string => typeof id === 'string')
    : [];
  const unlockedAchievementBadges = syncUnlockedAchievementBadges(rawUnlockedAchievements, {
    completedSessionsCount,
    achievementStats,
    operationStats,
  });

  const sanitizedDailyPuzzle = sanitizeDailyPuzzle(raw.dailyPuzzle);

  return {
    avatarId,
    totalStars,
    spentStars,
    completedSessionsCount,
    lalaXp,
    lastCelebratedLalaLevel,
    starMapStickers: syncStickersWithStars(existingStickers, totalStars),
    stickerBook: sanitizeStickerBook(raw.stickerBook, {
      totalStars,
      completedSessionsCount,
      operationStats,
    }),
    avatarWardrobe: sanitizeAvatarWardrobe(raw.avatarWardrobe),
    dailyPuzzle: sanitizedDailyPuzzle,
    dailyActivity: sanitizeDailyActivity(raw.dailyActivity, sanitizedDailyPuzzle),
    duelBadges: Array.from(duelBadgesSet),
    duelStats: {
      totalDuels,
      wins: Math.min(rawWins, totalDuels),
    },
    timeChallengeStats,
    kilatStats,
    achievementStats,
    unlockedAchievementBadges,
    learningLog: sanitizeLearningLog(raw.learningLog),
    activeMiniMission: computeMiniMissionForStars(totalStars),
    pendingSessions: {
      'tambah-kurang': sanitizePendingSession(rawPending['tambah-kurang'], 'tambah-kurang'),
      'kali-bagi': sanitizePendingSession(rawPending['kali-bagi'], 'kali-bagi'),
    },
    companionSettings: sanitizeCompanionSettings(raw.companionSettings),
    operationStats,
    operationHighScores: sanitizeOperationHighScores(raw.operationHighScores),
    reviewQueue: sanitizeReviewQueue(raw.reviewQueue),
  };
}

export function createInitialStorageState(): AppStorageState {
  const profiles = AVATAR_IDS.reduce<Record<AvatarId, AvatarProgress>>((acc, id) => {
    acc[id] = createDefaultAvatarProgress(id);
    return acc;
  }, {} as Record<AvatarId, AvatarProgress>);

  return {
    version: STORAGE_VERSION,
    activeAvatarId: 'kucing',
    profiles,
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      const initial = createInitialStorageState();
      saveStorageState(initial);
      return initial;
    }

    const parsed: unknown = JSON.parse(serialized);
    if (!isRecord(parsed)) {
      return createInitialStorageState();
    }

    const activeAvatarId: AvatarId = isAvatarId(parsed.activeAvatarId)
      ? parsed.activeAvatarId
      : 'kucing';

    const rawProfiles = isRecord(parsed.profiles) ? parsed.profiles : {};
    const profiles = AVATAR_IDS.reduce<Record<AvatarId, AvatarProgress>>((acc, id) => {
      acc[id] = sanitizeAvatarProgress(id, rawProfiles[id]);
      return acc;
    }, {} as Record<AvatarId, AvatarProgress>);

    return {
      version: STORAGE_VERSION,
      activeAvatarId,
      profiles,
    };
  } catch {
    return createInitialStorageState();
  }
}

export function saveStorageState(state: AppStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function exportStorageStateJson(state: AppStorageState): string {
  const payload = {
    app: 'Petualangan Angka',
    exportedAt: new Date().toISOString(),
    version: STORAGE_VERSION,
    activeAvatarId: state.activeAvatarId,
    profiles: state.profiles,
  };
  return JSON.stringify(payload, null, 2);
}

export type ImportValidationResult =
  | { ok: true; state: AppStorageState }
  | { ok: false; error: string };

export function parseAndValidateImportJson(rawText: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Format file JSON tidak dapat dibaca. Pastikan file cadangan tidak rusak.',
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Struktur file tidak valid. Pilih file cadangan dari Petualangan Angka.',
    };
  }

  if (parsed.version !== undefined && parsed.version !== STORAGE_VERSION) {
    return {
      ok: false,
      error: 'Versi cadangan tidak dikenali oleh aplikasi ini.',
    };
  }

  if (!isRecord(parsed.profiles)) {
    return {
      ok: false,
      error: 'Data profil avatar tidak ditemukan di dalam file cadangan.',
    };
  }

  const rawProfiles = parsed.profiles;
  const recognizedAvatarCount = AVATAR_IDS.filter((id) => isRecord(rawProfiles[id])).length;
  if (recognizedAvatarCount === 0) {
    return {
      ok: false,
      error: 'File tidak berisi profil Kucing, Beruang, Panda, atau Rubah yang valid.',
    };
  }

  for (const id of AVATAR_IDS) {
    const candidate = rawProfiles[id];
    if (candidate === undefined) continue;
    if (!isRecord(candidate)) {
      return {
        ok: false,
        error: `Data profil ${id} tidak valid.`,
      };
    }
    if (
      candidate.totalStars !== undefined &&
      (typeof candidate.totalStars !== 'number' ||
        !Number.isFinite(candidate.totalStars) ||
        candidate.totalStars < 0)
    ) {
      return {
        ok: false,
        error: `Jumlah bintang pada profil ${id} tidak valid.`,
      };
    }
  }

  const activeAvatarId: AvatarId = isAvatarId(parsed.activeAvatarId)
    ? parsed.activeAvatarId
    : 'kucing';

  const profiles = AVATAR_IDS.reduce<Record<AvatarId, AvatarProgress>>((acc, id) => {
    acc[id] = sanitizeAvatarProgress(id, rawProfiles[id]);
    return acc;
  }, {} as Record<AvatarId, AvatarProgress>);

  return {
    ok: true,
    state: {
      version: STORAGE_VERSION,
      activeAvatarId,
      profiles,
    },
  };
}

