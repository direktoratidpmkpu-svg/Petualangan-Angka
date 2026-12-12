import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AVATARS,
  computeMiniMissionForStars,
  createDefaultAvatarProgress,
  createDefaultOperationHighScores,
  MAX_HIGH_SCORES_PER_OPERATION,
  MAX_LEARNING_LOG_SIZE,
  MAX_REVIEW_QUEUE_SIZE,
  syncStickersWithStars,
} from '../constants/avatars';
import { syncUnlockedAchievementBadges } from '../constants/achievements';
import {
  AVATAR_ACCESSORY_BY_ID,
  createDefaultAvatarWardrobe,
  getAvailableStars,
  getNextUnownedRareAccessory,
} from '../constants/avatarAccessories';
import { evaluateEarnedDuelBadges } from '../constants/duel';
import {
  calculateDuelSessionXp,
  calculateKilatXp,
  calculatePracticeSessionXp,
  calculateTimeChallengeXp,
  getLalaLevelInfo,
} from '../constants/lalaXp';
import { STICKER_BOOK_BY_ID, syncStickerBookWithProgress } from '../constants/stickers';
import { recordDailyActivity } from '../lib/dailyActivity';
import {
  createDefaultDailyPuzzleProgress,
  getPreviousDateKey,
  shouldAwardRareAccessoryToday,
} from '../lib/dailyPuzzleGenerator';
import { loadStorageState, saveStorageState } from '../lib/storage';
import { ambientSoundscape } from '../utils/ambientSoundscape';
import { audioManager } from '../utils/audioManager';
import { lalaSoundtrack } from '../utils/lalaSoundtrack';
import { useTheme } from './ThemeContext';
import type {
  AppStorageState,
  AvatarId,
  AvatarMeta,
  AvatarProgress,
  CompanionSettings,
  DuelDifficulty,
  DuelOperation,
  GameMode,
  LearningLogEntry,
  LearningLogMode,
  MiniMission,
  OperationCategory,
  OperationTimeRecord,
  OperationTimeRecordResult,
  PendingSession,
  ReviewQueueItem,
  SessionXpGainResult,
  TimeChallengeDuration,
} from '../types/app';

export type EnqueueReviewPayload = Omit<ReviewQueueItem, 'id' | 'addedAt'>;
export type LearningLogPayload = Omit<LearningLogEntry, 'id' | 'timestamp'>;

interface ProgressContextValue {
  state: AppStorageState;
  activeAvatarId: AvatarId;
  activeAvatarMeta: AvatarMeta;
  activeProfile: AvatarProgress;
  availableStars: number;
  selectAvatar: (avatarId: AvatarId) => void;
  updateCompanionSettings: (patch: Partial<CompanionSettings>) => void;
  savePendingSession: (mode: GameMode, session: PendingSession | null) => void;
  clearPendingSession: (mode: GameMode) => void;
  clearAllPendingSessions: () => void;
  addStars: (amount: number) => void;
  recordOperationResult: (
    operation: OperationCategory,
    firstTryCorrect: boolean,
    solvedByChild?: boolean
  ) => void;
  recordOperationTimeRecord: (params: {
    operation: OperationCategory;
    elapsedSeconds: number;
    questionCount: number;
    mode: LearningLogMode;
  }) => OperationTimeRecordResult;
  recordLearningLog: (entry: LearningLogPayload) => void;
  clearLearningLog: () => void;
  enqueueReviewItem: (item: EnqueueReviewPayload) => void;
  resolveReviewItem: (match: {
    reviewId?: string;
    mode: GameMode;
    operator: ReviewQueueItem['operator'];
    left: number;
    right: number;
  }) => void;
  incrementCompletedSessions: (options?: {
    starsEarned?: number;
    totalQuestions?: number;
    isPerfectSession?: boolean;
    correctAnswersCount?: number;
  }) => SessionXpGainResult;
  unlockSticker: (stickerId: string) => void;
  placeStickerInBook: (stickerId: string) => void;
  unplaceStickerInBook: (stickerId: string) => void;
  buyAvatarAccessory: (accessoryId: string) => {
    ok: boolean;
    reason?: 'not-found' | 'already-owned' | 'insufficient-stars' | 'rare-only';
  };
  toggleEquipAvatarAccessory: (accessoryId: string) => void;
  completeDailyPuzzle: (params: {
    dateKey: string;
    seedValue: number;
  }) => {
    alreadySolved: boolean;
    bonusStars: number;
    rareAccessoryId: string | null;
    xpEarned: number;
    streakDays: number;
  };
  recordDuelResult: (params: {
    operation: DuelOperation;
    difficulty: DuelDifficulty;
    playerScore: number;
    lalaScore: number;
    isPerfectSession?: boolean;
  }) => {
    newlyUnlockedBadges: string[];
    starsEarned: number;
    xpGain: SessionXpGainResult;
  };
  recordTimeChallengeResult: (params: {
    duration: TimeChallengeDuration;
    solvedCount: number;
    bestStreak: number;
    isPerfectSession?: boolean;
  }) => {
    starsEarned: number;
    xpGain: SessionXpGainResult;
    isNewBest: boolean;
    previousBest: number;
  };
  recordKilatResult: (params: {
    score: number;
    correctCount: number;
    elapsedSeconds: number;
    beatTargetTime: boolean;
    isPerfectSession?: boolean;
  }) => {
    starsEarned: number;
    xpGain: SessionXpGainResult;
    isNewBestScore: boolean;
    previousBestScore: number;
    isNewFastest: boolean;
  };
  markLalaLevelCelebrated: (level: number) => void;
  updateMiniMission: (mission: MiniMission) => void;
  resetActiveAvatarProgress: () => void;
  resetAvatarProgress: (avatarId: AvatarId) => void;
  importProgressState: (nextState: AppStorageState) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStorageState>(() => loadStorageState());
  const { syncColorTheme } = useTheme();

  useEffect(() => {
    saveStorageState(state);
  }, [state]);

  const activeCompanionSettings = state.profiles[state.activeAvatarId].companionSettings;
  const activeSoundEnabled = activeCompanionSettings.soundEnabled;
  const activeAmbientSound = activeCompanionSettings.ambientSound;
  const activeAmbientVolume = activeCompanionSettings.ambientVolume;
  const activeSoundtrackEnabled = activeCompanionSettings.soundtrackEnabled ?? false;
  const activeSoundtrackVolume = activeCompanionSettings.soundtrackVolume ?? 0.36;
  const activeSoundtrackTempoMode = activeCompanionSettings.soundtrackTempoMode ?? 'auto';
  const activeColorTheme = activeCompanionSettings.colorTheme ?? 'langit';

  useEffect(() => {
    audioManager.setEnabled(activeSoundEnabled);
  }, [activeSoundEnabled]);

  useEffect(() => {
    ambientSoundscape.configure({
      mode: activeAmbientSound,
      volume: activeAmbientVolume,
      soundEnabled: activeSoundEnabled,
    });
  }, [activeAmbientSound, activeAmbientVolume, activeSoundEnabled]);

  useEffect(() => {
    lalaSoundtrack.configure({
      enabled: activeSoundtrackEnabled,
      volume: activeSoundtrackVolume,
      soundEnabled: activeSoundEnabled,
      colorTheme: activeColorTheme,
      tempoMode: activeSoundtrackTempoMode,
    });
  }, [
    activeColorTheme,
    activeSoundEnabled,
    activeSoundtrackEnabled,
    activeSoundtrackTempoMode,
    activeSoundtrackVolume,
  ]);

  useEffect(() => {
    syncColorTheme(activeColorTheme);
  }, [activeColorTheme, syncColorTheme]);

  const selectAvatar = useCallback((avatarId: AvatarId) => {
    audioManager.stopAll();
    setState((prev) => {
      if (prev.activeAvatarId === avatarId) return prev;
      return {
        ...prev,
        activeAvatarId: avatarId,
      };
    });
  }, []);

  const updateActiveProfile = useCallback(
    (updater: (current: AvatarProgress) => AvatarProgress) => {
      setState((prev) => {
        const id = prev.activeAvatarId;
        const current = prev.profiles[id];
        const next = updater(current);
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [id]: next,
          },
        };
      });
    },
    []
  );

  const updateCompanionSettings = useCallback(
    (patch: Partial<CompanionSettings>) => {
      if (typeof patch.soundEnabled === 'boolean') {
        audioManager.setEnabled(patch.soundEnabled);
      }
      setState((prev) => {
        const id = prev.activeAvatarId;
        const current = prev.profiles[id];
        const nextSettings: CompanionSettings = {
          ...current.companionSettings,
          ...patch,
        };
        if (
          patch.ambientSound !== undefined ||
          patch.ambientVolume !== undefined ||
          patch.soundEnabled !== undefined
        ) {
          ambientSoundscape.configure({
            mode: nextSettings.ambientSound,
            volume: nextSettings.ambientVolume,
            soundEnabled: nextSettings.soundEnabled,
            fromUserGesture: true,
          });
        }
        if (
          patch.soundtrackEnabled !== undefined ||
          patch.soundtrackVolume !== undefined ||
          patch.soundtrackTempoMode !== undefined ||
          patch.colorTheme !== undefined ||
          patch.soundEnabled !== undefined
        ) {
          lalaSoundtrack.configure({
            enabled: nextSettings.soundtrackEnabled ?? false,
            volume: nextSettings.soundtrackVolume ?? 0.36,
            soundEnabled: nextSettings.soundEnabled,
            colorTheme: nextSettings.colorTheme ?? 'langit',
            tempoMode: nextSettings.soundtrackTempoMode ?? 'auto',
            fromUserGesture: true,
          });
        }
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [id]: {
              ...current,
              companionSettings: nextSettings,
            },
          },
        };
      });
    },
    []
  );

  const savePendingSession = useCallback(
    (mode: GameMode, session: PendingSession | null) => {
      updateActiveProfile((profile) => ({
        ...profile,
        pendingSessions: {
          ...profile.pendingSessions,
          [mode]: session,
        },
      }));
    },
    [updateActiveProfile]
  );

  const clearPendingSession = useCallback(
    (mode: GameMode) => {
      savePendingSession(mode, null);
    },
    [savePendingSession]
  );

  const clearAllPendingSessions = useCallback(() => {
    updateActiveProfile((profile) => ({
      ...profile,
      pendingSessions: {
        'tambah-kurang': null,
        'kali-bagi': null,
      },
    }));
  }, [updateActiveProfile]);

  const addStars = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      updateActiveProfile((profile) => {
        const nextTotal = profile.totalStars + Math.floor(amount);
        return {
          ...profile,
          totalStars: nextTotal,
          starMapStickers: syncStickersWithStars(profile.starMapStickers, nextTotal),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: nextTotal,
            completedSessionsCount: profile.completedSessionsCount,
            operationStats: profile.operationStats,
          }),
          activeMiniMission: computeMiniMissionForStars(nextTotal),
        };
      });
    },
    [updateActiveProfile]
  );

  const recordOperationResult = useCallback(
    (operation: OperationCategory, firstTryCorrect: boolean, solvedByChild = true) => {
      updateActiveProfile((profile) => {
        const current = profile.operationStats[operation] ?? {
          firstTryCorrect: 0,
          totalAttempts: 0,
        };
        const nextStats = {
          ...profile.operationStats,
          [operation]: {
            firstTryCorrect: current.firstTryCorrect + (firstTryCorrect ? 1 : 0),
            totalAttempts: current.totalAttempts + 1,
          },
        };
        const prevAch = profile.achievementStats ?? {
          totalCorrectAnswers: 0,
          currentPerfectSessionStreak: 0,
          bestPerfectSessionStreak: 0,
        };
        const nextAchievementStats = {
          ...prevAch,
          totalCorrectAnswers: prevAch.totalCorrectAnswers + (solvedByChild ? 1 : 0),
        };
        return {
          ...profile,
          operationStats: nextStats,
          achievementStats: nextAchievementStats,
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: profile.completedSessionsCount,
              achievementStats: nextAchievementStats,
              operationStats: nextStats,
            }
          ),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: profile.totalStars,
            completedSessionsCount: profile.completedSessionsCount,
            operationStats: nextStats,
          }),
        };
      });
    },
    [updateActiveProfile]
  );

  const recordLearningLog = useCallback(
    (entry: LearningLogPayload) => {
      updateActiveProfile((profile) => {
        const nextEntry: LearningLogEntry = {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
        };
        const existing = profile.learningLog ?? [];
        const nextLog = [nextEntry, ...existing].slice(0, MAX_LEARNING_LOG_SIZE);
        return {
          ...profile,
          learningLog: nextLog,
        };
      });
    },
    [updateActiveProfile]
  );

  const recordOperationTimeRecord = useCallback(
    (params: {
      operation: OperationCategory;
      elapsedSeconds: number;
      questionCount: number;
      mode: LearningLogMode;
    }): OperationTimeRecordResult => {
      const safeQuestions = Math.max(1, Math.floor(params.questionCount));
      const safeElapsed = Math.max(0.5, Math.round(params.elapsedSeconds * 10) / 10);
      const avgSecondsPerQuestion = Math.max(
        0.2,
        Math.round((safeElapsed / safeQuestions) * 10) / 10
      );

      const currentProfile = state.profiles[state.activeAvatarId];
      const existingScores =
        currentProfile?.operationHighScores ?? createDefaultOperationHighScores();
      const existingList = existingScores[params.operation] ?? [];
      const currentBest = existingList[0] ?? null;

      const isNewPersonalBest =
        currentBest === null ||
        avgSecondsPerQuestion < currentBest.avgSecondsPerQuestion ||
        (avgSecondsPerQuestion === currentBest.avgSecondsPerQuestion &&
          safeElapsed < currentBest.elapsedSeconds);

      const newRecord: OperationTimeRecord = {
        id: `hs-${params.operation}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        elapsedSeconds: safeElapsed,
        avgSecondsPerQuestion,
        questionCount: safeQuestions,
        mode: params.mode,
        recordedAt: new Date().toISOString(),
      };

      updateActiveProfile((profile) => {
        const prevScores = profile.operationHighScores ?? createDefaultOperationHighScores();
        const prevList = prevScores[params.operation] ?? [];
        const nextList = [...prevList, newRecord]
          .sort(
            (a, b) =>
              a.avgSecondsPerQuestion - b.avgSecondsPerQuestion ||
              a.elapsedSeconds - b.elapsedSeconds
          )
          .slice(0, MAX_HIGH_SCORES_PER_OPERATION);

        return {
          ...profile,
          operationHighScores: {
            ...prevScores,
            [params.operation]: nextList,
          },
        };
      });

      return {
        operation: params.operation,
        record: newRecord,
        isNewPersonalBest,
        previousBestAvgSeconds: currentBest ? currentBest.avgSecondsPerQuestion : null,
        previousBestElapsedSeconds: currentBest ? currentBest.elapsedSeconds : null,
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const clearLearningLog = useCallback(() => {
    updateActiveProfile((profile) => {
      if ((profile.learningLog ?? []).length === 0) return profile;
      return {
        ...profile,
        learningLog: [],
      };
    });
  }, [updateActiveProfile]);

  const enqueueReviewItem = useCallback(
    (item: EnqueueReviewPayload) => {
      updateActiveProfile((profile) => {
        const existing = profile.reviewQueue ?? [];
        const filtered = existing.filter(
          (entry) =>
            !(
              entry.mode === item.mode &&
              entry.operator === item.operator &&
              entry.left === item.left &&
              entry.right === item.right &&
              (entry.unknownSlot ?? 'result') === (item.unknownSlot ?? 'result')
            )
        );
        const nextEntry: ReviewQueueItem = {
          ...item,
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          addedAt: new Date().toISOString(),
        };
        const nextQueue = [...filtered, nextEntry].slice(-MAX_REVIEW_QUEUE_SIZE);
        return {
          ...profile,
          reviewQueue: nextQueue,
        };
      });
    },
    [updateActiveProfile]
  );

  const resolveReviewItem = useCallback(
    (match: {
      reviewId?: string;
      mode: GameMode;
      operator: ReviewQueueItem['operator'];
      left: number;
      right: number;
    }) => {
      updateActiveProfile((profile) => {
        const existing = profile.reviewQueue ?? [];
        if (existing.length === 0) return profile;

        const nextQueue = existing.filter((entry) => {
          if (match.reviewId && entry.id === match.reviewId) {
            return false;
          }
          if (entry.mode !== match.mode || entry.operator !== match.operator) {
            return true;
          }
          if (entry.operator === '+' || entry.operator === '×') {
            const sameUnordered =
              (entry.left === match.left && entry.right === match.right) ||
              (entry.left === match.right && entry.right === match.left);
            return !sameUnordered;
          }
          return !(entry.left === match.left && entry.right === match.right);
        });

        if (nextQueue.length === existing.length) return profile;
        return {
          ...profile,
          reviewQueue: nextQueue,
        };
      });
    },
    [updateActiveProfile]
  );

  const incrementCompletedSessions = useCallback(
    (options?: {
      starsEarned?: number;
      totalQuestions?: number;
      isPerfectSession?: boolean;
      correctAnswersCount?: number;
    }): SessionXpGainResult => {
      const xpEarned = calculatePracticeSessionXp(options);
      const currentProfile = state.profiles[state.activeAvatarId];
      const currentXp = currentProfile?.lalaXp ?? 0;
      const previousLevel = getLalaLevelInfo(currentXp).level;
      const totalXp = currentXp + xpEarned;
      const newLevel = getLalaLevelInfo(totalXp).level;
      const extraCorrect =
        typeof options?.correctAnswersCount === 'number' && options.correctAnswersCount > 0
          ? Math.floor(options.correctAnswersCount)
          : 0;

      updateActiveProfile((profile) => {
        const nextCompleted = profile.completedSessionsCount + 1;
        const nextXp = (profile.lalaXp ?? 0) + xpEarned;
        const prevAch = profile.achievementStats ?? {
          totalCorrectAnswers: 0,
          currentPerfectSessionStreak: 0,
          bestPerfectSessionStreak: 0,
        };
        const nextPerfectStreak = options?.isPerfectSession
          ? prevAch.currentPerfectSessionStreak + 1
          : 0;
        const nextAchievementStats = {
          ...prevAch,
          totalCorrectAnswers: prevAch.totalCorrectAnswers + extraCorrect,
          currentPerfectSessionStreak: nextPerfectStreak,
          bestPerfectSessionStreak: Math.max(prevAch.bestPerfectSessionStreak, nextPerfectStreak),
        };
        return {
          ...profile,
          completedSessionsCount: nextCompleted,
          lalaXp: nextXp,
          achievementStats: nextAchievementStats,
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: nextCompleted,
              achievementStats: nextAchievementStats,
              operationStats: profile.operationStats,
            }
          ),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: profile.totalStars,
            completedSessionsCount: nextCompleted,
            operationStats: profile.operationStats,
          }),
        };
      });

      return {
        xpEarned,
        totalXp,
        previousLevel,
        newLevel,
        leveledUp: newLevel > previousLevel,
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const unlockSticker = useCallback(
    (stickerId: string) => {
      updateActiveProfile((profile) => ({
        ...profile,
        starMapStickers: {
          ...profile.starMapStickers,
          [stickerId]: true,
        },
      }));
    },
    [updateActiveProfile]
  );

  const placeStickerInBook = useCallback(
    (stickerId: string) => {
      const item = STICKER_BOOK_BY_ID[stickerId];
      if (!item) return;
      updateActiveProfile((profile) => {
        const synced = syncStickerBookWithProgress(profile.stickerBook, {
          totalStars: profile.totalStars,
          completedSessionsCount: profile.completedSessionsCount,
          operationStats: profile.operationStats,
        });
        if (!synced.unlockedIds.includes(stickerId)) {
          return profile;
        }
        return {
          ...profile,
          stickerBook: {
            ...synced,
            placed: {
              ...synced.placed,
              [stickerId]: {
                stickerId,
                placedAt: new Date().toISOString(),
                tiltDeg: item.defaultTiltDeg,
              },
            },
          },
        };
      });
    },
    [updateActiveProfile]
  );

  const unplaceStickerInBook = useCallback(
    (stickerId: string) => {
      updateActiveProfile((profile) => {
        if (!profile.stickerBook?.placed?.[stickerId]) return profile;
        const nextPlaced = { ...profile.stickerBook.placed };
        delete nextPlaced[stickerId];
        return {
          ...profile,
          stickerBook: {
            ...profile.stickerBook,
            placed: nextPlaced,
          },
        };
      });
    },
    [updateActiveProfile]
  );

  const buyAvatarAccessory = useCallback(
    (
      accessoryId: string
    ): {
      ok: boolean;
      reason?: 'not-found' | 'already-owned' | 'insufficient-stars' | 'rare-only';
    } => {
      const item = AVATAR_ACCESSORY_BY_ID[accessoryId];
      if (!item) return { ok: false, reason: 'not-found' };
      if (item.rarity === 'langka') return { ok: false, reason: 'rare-only' };

      const currentProfile = state.profiles[state.activeAvatarId];
      const currentWardrobe = currentProfile?.avatarWardrobe ?? createDefaultAvatarWardrobe();
      if (currentWardrobe.ownedIds.includes(accessoryId)) {
        return { ok: false, reason: 'already-owned' };
      }

      const spendable = getAvailableStars(
        currentProfile?.totalStars ?? 0,
        currentProfile?.spentStars ?? 0
      );
      if (spendable < item.priceStars) {
        return { ok: false, reason: 'insufficient-stars' };
      }

      updateActiveProfile((profile) => {
        const wardrobe = profile.avatarWardrobe ?? createDefaultAvatarWardrobe();
        if (wardrobe.ownedIds.includes(accessoryId)) return profile;
        const nextAvailable = getAvailableStars(profile.totalStars, profile.spentStars ?? 0);
        if (nextAvailable < item.priceStars) return profile;

        return {
          ...profile,
          spentStars: (profile.spentStars ?? 0) + item.priceStars,
          avatarWardrobe: {
            ownedIds: [...wardrobe.ownedIds, accessoryId],
            equipped: {
              ...wardrobe.equipped,
              [item.slot]: accessoryId,
            },
          },
        };
      });

      return { ok: true };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const toggleEquipAvatarAccessory = useCallback(
    (accessoryId: string) => {
      const item = AVATAR_ACCESSORY_BY_ID[accessoryId];
      if (!item) return;

      updateActiveProfile((profile) => {
        const wardrobe = profile.avatarWardrobe ?? createDefaultAvatarWardrobe();
        if (!wardrobe.ownedIds.includes(accessoryId)) return profile;
        const isEquipped = wardrobe.equipped[item.slot] === accessoryId;

        return {
          ...profile,
          avatarWardrobe: {
            ...wardrobe,
            equipped: {
              ...wardrobe.equipped,
              [item.slot]: isEquipped ? null : accessoryId,
            },
          },
        };
      });
    },
    [updateActiveProfile]
  );

  const completeDailyPuzzle = useCallback(
    (params: { dateKey: string; seedValue: number }) => {
      const currentProfile = state.profiles[state.activeAvatarId];
      const currentDaily = currentProfile?.dailyPuzzle ?? createDefaultDailyPuzzleProgress();

      if (currentDaily.lastSolvedDate === params.dateKey) {
        return {
          alreadySolved: true,
          bonusStars: currentDaily.lastReward?.bonusStars ?? 0,
          rareAccessoryId: currentDaily.lastReward?.rareAccessoryId ?? null,
          xpEarned: 0,
          streakDays: currentDaily.streakDays,
        };
      }

      const currentWardrobe = currentProfile?.avatarWardrobe ?? createDefaultAvatarWardrobe();
      const nextTotalSolved = currentDaily.totalSolved + 1;
      const yesterdayKey = getPreviousDateKey();
      const nextStreak =
        currentDaily.lastSolvedDate === yesterdayKey ? currentDaily.streakDays + 1 : 1;

      const candidateRare = getNextUnownedRareAccessory(
        currentWardrobe.ownedIds,
        params.seedValue
      );
      const awardRare = shouldAwardRareAccessoryToday(
        nextTotalSolved,
        Boolean(candidateRare)
      );
      const rareAccessoryId = awardRare && candidateRare ? candidateRare.id : null;
      const bonusStars = rareAccessoryId ? 2 : 5;
      const xpEarned = 25;

      updateActiveProfile((profile) => {
        const daily = profile.dailyPuzzle ?? createDefaultDailyPuzzleProgress();
        if (daily.lastSolvedDate === params.dateKey) return profile;

        const wardrobe = profile.avatarWardrobe ?? createDefaultAvatarWardrobe();
        const nextTotalStars = profile.totalStars + bonusStars;
        const nextLalaXp = (profile.lalaXp ?? 0) + xpEarned;
        const nextAchievementStats = {
          ...profile.achievementStats,
          totalCorrectAnswers: (profile.achievementStats?.totalCorrectAnswers ?? 0) + 1,
        };

        const nextOwnedIds =
          rareAccessoryId && !wardrobe.ownedIds.includes(rareAccessoryId)
            ? [...wardrobe.ownedIds, rareAccessoryId]
            : wardrobe.ownedIds;

        return {
          ...profile,
          totalStars: nextTotalStars,
          lalaXp: nextLalaXp,
          starMapStickers: syncStickersWithStars(profile.starMapStickers, nextTotalStars),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: nextTotalStars,
            completedSessionsCount: profile.completedSessionsCount,
            operationStats: profile.operationStats,
          }),
          avatarWardrobe: {
            ...wardrobe,
            ownedIds: nextOwnedIds,
          },
          dailyPuzzle: {
            lastSolvedDate: params.dateKey,
            totalSolved: nextTotalSolved,
            streakDays: nextStreak,
            lastReward: {
              dateKey: params.dateKey,
              bonusStars,
              rareAccessoryId,
            },
          },
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          achievementStats: nextAchievementStats,
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: profile.completedSessionsCount,
              achievementStats: nextAchievementStats,
              operationStats: profile.operationStats,
            }
          ),
          activeMiniMission: computeMiniMissionForStars(nextTotalStars),
        };
      });

      return {
        alreadySolved: false,
        bonusStars,
        rareAccessoryId,
        xpEarned,
        streakDays: nextStreak,
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const recordDuelResult = useCallback(
    (params: {
      operation: DuelOperation;
      difficulty: DuelDifficulty;
      playerScore: number;
      lalaScore: number;
      isPerfectSession?: boolean;
    }): {
      newlyUnlockedBadges: string[];
      starsEarned: number;
      xpGain: SessionXpGainResult;
    } => {
      const won = params.playerScore > params.lalaScore;
      const earnedBadges = evaluateEarnedDuelBadges(params);
      // Warm child-friendly star reward: 3 stars for win, 2 for tie, 1 for completing all 10 rounds
      const starsEarned = won ? 3 : params.playerScore === params.lalaScore ? 2 : 1;
      const xpEarned = calculateDuelSessionXp({
        playerScore: params.playerScore,
        lalaScore: params.lalaScore,
      });

      const currentProfile = state.profiles[state.activeAvatarId];
      const currentBadges = currentProfile?.duelBadges ?? [];
      const newlyUnlockedBadges = earnedBadges.filter((id) => !currentBadges.includes(id));

      const currentXp = currentProfile?.lalaXp ?? 0;
      const previousLevel = getLalaLevelInfo(currentXp).level;
      const totalXp = currentXp + xpEarned;
      const newLevel = getLalaLevelInfo(totalXp).level;

      updateActiveProfile((profile) => {
        const nextTotalStars = profile.totalStars + starsEarned;
        const nextCompletedSessions = profile.completedSessionsCount + 1;
        const nextXp = (profile.lalaXp ?? 0) + xpEarned;
        const mergedBadges = Array.from(new Set([...(profile.duelBadges ?? []), ...earnedBadges]));
        const nextDuelStats = {
          totalDuels: (profile.duelStats?.totalDuels ?? 0) + 1,
          wins: (profile.duelStats?.wins ?? 0) + (won ? 1 : 0),
        };
        const prevAch = profile.achievementStats ?? {
          totalCorrectAnswers: 0,
          currentPerfectSessionStreak: 0,
          bestPerfectSessionStreak: 0,
        };
        const nextPerfectStreak = params.isPerfectSession
          ? prevAch.currentPerfectSessionStreak + 1
          : 0;
        const nextAchievementStats = {
          ...prevAch,
          currentPerfectSessionStreak: nextPerfectStreak,
          bestPerfectSessionStreak: Math.max(prevAch.bestPerfectSessionStreak, nextPerfectStreak),
        };

        return {
          ...profile,
          totalStars: nextTotalStars,
          completedSessionsCount: nextCompletedSessions,
          lalaXp: nextXp,
          achievementStats: nextAchievementStats,
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: nextCompletedSessions,
              achievementStats: nextAchievementStats,
              operationStats: profile.operationStats,
            }
          ),
          starMapStickers: syncStickersWithStars(profile.starMapStickers, nextTotalStars),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: nextTotalStars,
            completedSessionsCount: nextCompletedSessions,
            operationStats: profile.operationStats,
          }),
          duelBadges: mergedBadges,
          duelStats: nextDuelStats,
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          activeMiniMission: computeMiniMissionForStars(nextTotalStars),
        };
      });

      return {
        newlyUnlockedBadges,
        starsEarned,
        xpGain: {
          xpEarned,
          totalXp,
          previousLevel,
          newLevel,
          leveledUp: newLevel > previousLevel,
        },
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const recordTimeChallengeResult = useCallback(
    (params: {
      duration: TimeChallengeDuration;
      solvedCount: number;
      bestStreak: number;
      isPerfectSession?: boolean;
    }): {
      starsEarned: number;
      xpGain: SessionXpGainResult;
      isNewBest: boolean;
      previousBest: number;
    } => {
      const solved = Math.max(0, Math.floor(params.solvedCount));
      const streak = Math.max(0, Math.floor(params.bestStreak));
      // Warm reward: always at least 1 star for participating, up to 4 stars for energetic streaks
      const starsEarned = solved >= 12 ? 4 : solved >= 7 ? 3 : solved >= 3 ? 2 : 1;
      const xpEarned = calculateTimeChallengeXp({
        solvedCount: solved,
        bestStreak: streak,
      });

      const currentProfile = state.profiles[state.activeAvatarId];
      const previousBest =
        currentProfile?.timeChallengeStats?.bestScoreByDuration?.[params.duration] ?? 0;
      const isNewBest = solved > 0 && solved > previousBest;

      const currentXp = currentProfile?.lalaXp ?? 0;
      const previousLevel = getLalaLevelInfo(currentXp).level;
      const totalXp = currentXp + xpEarned;
      const newLevel = getLalaLevelInfo(totalXp).level;

      updateActiveProfile((profile) => {
        const nextTotalStars = profile.totalStars + starsEarned;
        const nextCompletedSessions = profile.completedSessionsCount + 1;
        const nextXp = (profile.lalaXp ?? 0) + xpEarned;
        const prevStats = profile.timeChallengeStats ?? {
          totalRuns: 0,
          totalSolved: 0,
          bestStreak: 0,
          bestScoreByDuration: { 30: 0, 45: 0, 60: 0 },
        };
        const prevAch = profile.achievementStats ?? {
          totalCorrectAnswers: 0,
          currentPerfectSessionStreak: 0,
          bestPerfectSessionStreak: 0,
        };
        const nextPerfectStreak = params.isPerfectSession
          ? prevAch.currentPerfectSessionStreak + 1
          : 0;
        const nextAchievementStats = {
          ...prevAch,
          currentPerfectSessionStreak: nextPerfectStreak,
          bestPerfectSessionStreak: Math.max(prevAch.bestPerfectSessionStreak, nextPerfectStreak),
        };

        return {
          ...profile,
          totalStars: nextTotalStars,
          completedSessionsCount: nextCompletedSessions,
          lalaXp: nextXp,
          achievementStats: nextAchievementStats,
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: nextCompletedSessions,
              achievementStats: nextAchievementStats,
              operationStats: profile.operationStats,
            }
          ),
          starMapStickers: syncStickersWithStars(profile.starMapStickers, nextTotalStars),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: nextTotalStars,
            completedSessionsCount: nextCompletedSessions,
            operationStats: profile.operationStats,
          }),
          timeChallengeStats: {
            totalRuns: prevStats.totalRuns + 1,
            totalSolved: prevStats.totalSolved + solved,
            bestStreak: Math.max(prevStats.bestStreak, streak),
            bestScoreByDuration: {
              ...prevStats.bestScoreByDuration,
              [params.duration]: Math.max(
                prevStats.bestScoreByDuration[params.duration] ?? 0,
                solved
              ),
            },
          },
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          activeMiniMission: computeMiniMissionForStars(nextTotalStars),
        };
      });

      return {
        starsEarned,
        xpGain: {
          xpEarned,
          totalXp,
          previousLevel,
          newLevel,
          leveledUp: newLevel > previousLevel,
        },
        isNewBest,
        previousBest,
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const recordKilatResult = useCallback(
    (params: {
      score: number;
      correctCount: number;
      elapsedSeconds: number;
      beatTargetTime: boolean;
      isPerfectSession?: boolean;
    }): {
      starsEarned: number;
      xpGain: SessionXpGainResult;
      isNewBestScore: boolean;
      previousBestScore: number;
      isNewFastest: boolean;
    } => {
      const safeScore = Math.max(0, Math.floor(params.score));
      const safeCorrect = Math.max(0, Math.min(10, Math.floor(params.correctCount)));
      const safeElapsed = Math.max(1, Math.round(params.elapsedSeconds * 10) / 10);

      // Warm star reward: 4 stars for beating target with 10/10, 3 for beating target, 2 for >=6 correct, 1 for participating
      const starsEarned =
        params.beatTargetTime && safeCorrect === 10
          ? 4
          : params.beatTargetTime
            ? 3
            : safeCorrect >= 6
              ? 2
              : 1;
      const xpEarned = calculateKilatXp({
        correctCount: safeCorrect,
        beatTargetTime: params.beatTargetTime,
      });

      const currentProfile = state.profiles[state.activeAvatarId];
      const prevKilat = currentProfile?.kilatStats ?? {
        totalRuns: 0,
        bestScore: 0,
        fastestClearSeconds: null,
        targetClears: 0,
      };
      const previousBestScore = prevKilat.bestScore;
      const isNewBestScore = safeScore > 0 && safeScore > previousBestScore;
      const isNewFastest =
        params.beatTargetTime &&
        safeCorrect === 10 &&
        (prevKilat.fastestClearSeconds === null || safeElapsed < prevKilat.fastestClearSeconds);

      const currentXp = currentProfile?.lalaXp ?? 0;
      const previousLevel = getLalaLevelInfo(currentXp).level;
      const totalXp = currentXp + xpEarned;
      const newLevel = getLalaLevelInfo(totalXp).level;

      updateActiveProfile((profile) => {
        const nextTotalStars = profile.totalStars + starsEarned;
        const nextCompletedSessions = profile.completedSessionsCount + 1;
        const nextXp = (profile.lalaXp ?? 0) + xpEarned;
        const existingKilat = profile.kilatStats ?? {
          totalRuns: 0,
          bestScore: 0,
          fastestClearSeconds: null,
          targetClears: 0,
        };
        const prevAch = profile.achievementStats ?? {
          totalCorrectAnswers: 0,
          currentPerfectSessionStreak: 0,
          bestPerfectSessionStreak: 0,
        };
        const nextPerfectStreak = params.isPerfectSession
          ? prevAch.currentPerfectSessionStreak + 1
          : 0;
        const nextAchievementStats = {
          ...prevAch,
          currentPerfectSessionStreak: nextPerfectStreak,
          bestPerfectSessionStreak: Math.max(prevAch.bestPerfectSessionStreak, nextPerfectStreak),
        };

        const nextFastest =
          params.beatTargetTime && safeCorrect === 10
            ? existingKilat.fastestClearSeconds === null
              ? safeElapsed
              : Math.min(existingKilat.fastestClearSeconds, safeElapsed)
            : existingKilat.fastestClearSeconds;

        return {
          ...profile,
          totalStars: nextTotalStars,
          completedSessionsCount: nextCompletedSessions,
          lalaXp: nextXp,
          achievementStats: nextAchievementStats,
          unlockedAchievementBadges: syncUnlockedAchievementBadges(
            profile.unlockedAchievementBadges,
            {
              completedSessionsCount: nextCompletedSessions,
              achievementStats: nextAchievementStats,
              operationStats: profile.operationStats,
            }
          ),
          starMapStickers: syncStickersWithStars(profile.starMapStickers, nextTotalStars),
          stickerBook: syncStickerBookWithProgress(profile.stickerBook, {
            totalStars: nextTotalStars,
            completedSessionsCount: nextCompletedSessions,
            operationStats: profile.operationStats,
          }),
          kilatStats: {
            totalRuns: existingKilat.totalRuns + 1,
            bestScore: Math.max(existingKilat.bestScore, safeScore),
            fastestClearSeconds: nextFastest,
            targetClears: existingKilat.targetClears + (params.beatTargetTime ? 1 : 0),
          },
          dailyActivity: recordDailyActivity(profile.dailyActivity),
          activeMiniMission: computeMiniMissionForStars(nextTotalStars),
        };
      });

      return {
        starsEarned,
        xpGain: {
          xpEarned,
          totalXp,
          previousLevel,
          newLevel,
          leveledUp: newLevel > previousLevel,
        },
        isNewBestScore,
        previousBestScore,
        isNewFastest,
      };
    },
    [state.activeAvatarId, state.profiles, updateActiveProfile]
  );

  const markLalaLevelCelebrated = useCallback(
    (level: number) => {
      updateActiveProfile((profile) => {
        if ((profile.lastCelebratedLalaLevel ?? 1) >= level) return profile;
        return {
          ...profile,
          lastCelebratedLalaLevel: level,
        };
      });
    },
    [updateActiveProfile]
  );

  const updateMiniMission = useCallback(
    (mission: MiniMission) => {
      updateActiveProfile((profile) => ({
        ...profile,
        activeMiniMission: mission,
      }));
    },
    [updateActiveProfile]
  );

  const resetAvatarProgress = useCallback((avatarId: AvatarId) => {
    audioManager.stopAll();
    setState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [avatarId]: createDefaultAvatarProgress(avatarId),
      },
    }));
  }, []);

  const resetActiveAvatarProgress = useCallback(() => {
    audioManager.stopAll();
    setState((prev) => {
      const id = prev.activeAvatarId;
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [id]: createDefaultAvatarProgress(id),
        },
      };
    });
  }, []);

  const importProgressState = useCallback((nextState: AppStorageState) => {
    audioManager.stopAll();
    setState(nextState);
  }, []);

  const activeAvatarMeta = useMemo(
    () => AVATARS.find((a) => a.id === state.activeAvatarId) ?? AVATARS[0],
    [state.activeAvatarId]
  );

  const activeProfile = state.profiles[state.activeAvatarId];
  const availableStars = useMemo(
    () => getAvailableStars(activeProfile.totalStars, activeProfile.spentStars ?? 0),
    [activeProfile.totalStars, activeProfile.spentStars]
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      activeAvatarId: state.activeAvatarId,
      activeAvatarMeta,
      activeProfile,
      availableStars,
      selectAvatar,
      updateCompanionSettings,
      savePendingSession,
      clearPendingSession,
      clearAllPendingSessions,
      addStars,
      recordOperationResult,
      recordOperationTimeRecord,
      recordLearningLog,
      clearLearningLog,
      enqueueReviewItem,
      resolveReviewItem,
      incrementCompletedSessions,
      unlockSticker,
      placeStickerInBook,
      unplaceStickerInBook,
      buyAvatarAccessory,
      toggleEquipAvatarAccessory,
      completeDailyPuzzle,
      recordDuelResult,
      recordTimeChallengeResult,
      recordKilatResult,
      markLalaLevelCelebrated,
      updateMiniMission,
      resetActiveAvatarProgress,
      resetAvatarProgress,
      importProgressState,
    }),
    [
      state,
      activeAvatarMeta,
      activeProfile,
      availableStars,
      selectAvatar,
      updateCompanionSettings,
      savePendingSession,
      clearPendingSession,
      clearAllPendingSessions,
      addStars,
      recordOperationResult,
      recordOperationTimeRecord,
      recordLearningLog,
      clearLearningLog,
      enqueueReviewItem,
      resolveReviewItem,
      incrementCompletedSessions,
      unlockSticker,
      placeStickerInBook,
      unplaceStickerInBook,
      buyAvatarAccessory,
      toggleEquipAvatarAccessory,
      completeDailyPuzzle,
      recordDuelResult,
      recordTimeChallengeResult,
      recordKilatResult,
      markLalaLevelCelebrated,
      updateMiniMission,
      resetActiveAvatarProgress,
      resetAvatarProgress,
      importProgressState,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress harus digunakan di dalam ProgressProvider');
  }
  return ctx;
}
