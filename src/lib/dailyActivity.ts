import { getLocalDateKey, getPreviousDateKey } from './dailyPuzzleGenerator';
import type { DailyActivityStats, DailyPuzzleProgress } from '../types/app';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RECENT_ACTIVE_DATES = 30;

const SHORT_INDONESIAN_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

export interface WeeklyActivityDay {
  dateKey: string;
  shortDayLabel: string;
  dayNumber: number;
  isToday: boolean;
  active: boolean;
}

export function createDefaultDailyActivity(): DailyActivityStats {
  return {
    lastActiveDate: null,
    currentStreakDays: 0,
    bestStreakDays: 0,
    recentActiveDates: [],
  };
}

/**
 * Records that the child practiced today (local calendar date).
 * Increments streak if lastActiveDate was yesterday, keeps streak if already active today,
 * and restarts cleanly at 1 if there was a break > 1 day while preserving bestStreakDays.
 */
export function recordDailyActivity(
  existing: DailyActivityStats | undefined,
  now: Date = new Date()
): DailyActivityStats {
  const prev = existing ?? createDefaultDailyActivity();
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousDateKey(now);

  const dateSet = new Set(
    (prev.recentActiveDates ?? []).filter((d) => DATE_KEY_PATTERN.test(d))
  );
  dateSet.add(todayKey);

  const recentActiveDates = Array.from(dateSet)
    .sort()
    .slice(-MAX_RECENT_ACTIVE_DATES);

  let nextCurrentStreak: number;
  if (prev.lastActiveDate === todayKey) {
    nextCurrentStreak = Math.max(1, prev.currentStreakDays);
  } else if (prev.lastActiveDate === yesterdayKey) {
    nextCurrentStreak = Math.max(1, prev.currentStreakDays) + 1;
  } else {
    nextCurrentStreak = 1;
  }

  const nextBestStreak = Math.max(prev.bestStreakDays, nextCurrentStreak);

  return {
    lastActiveDate: todayKey,
    currentStreakDays: nextCurrentStreak,
    bestStreakDays: nextBestStreak,
    recentActiveDates,
  };
}

/**
 * Returns the live active streak count for display.
 * A streak remains active if the child practiced today OR yesterday (giving today to continue it).
 */
export function getEffectiveDailyStreak(
  activity: DailyActivityStats | undefined,
  now: Date = new Date()
): number {
  if (!activity || !activity.lastActiveDate || activity.currentStreakDays <= 0) {
    return 0;
  }
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousDateKey(now);
  if (activity.lastActiveDate === todayKey || activity.lastActiveDate === yesterdayKey) {
    return activity.currentStreakDays;
  }
  return 0;
}

export function hasPracticedToday(
  activity: DailyActivityStats | undefined,
  now: Date = new Date()
): boolean {
  if (!activity) return false;
  const todayKey = getLocalDateKey(now);
  return (
    activity.lastActiveDate === todayKey ||
    (activity.recentActiveDates ?? []).includes(todayKey)
  );
}

/**
 * Builds a 7-day rolling calendar ending today for the child-friendly streak ribbon.
 */
export function getLast7DaysActivity(
  activity: DailyActivityStats | undefined,
  now: Date = new Date()
): WeeklyActivityDay[] {
  const activeSet = new Set(activity?.recentActiveDates ?? []);
  if (activity?.lastActiveDate && DATE_KEY_PATTERN.test(activity.lastActiveDate)) {
    activeSet.add(activity.lastActiveDate);
  }

  const days: WeeklyActivityDay[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const dateKey = getLocalDateKey(d);
    days.push({
      dateKey,
      shortDayLabel: SHORT_INDONESIAN_DAYS[d.getDay()] ?? '',
      dayNumber: d.getDate(),
      isToday: offset === 0,
      active: activeSet.has(dateKey),
    });
  }
  return days;
}

/**
 * Migration helper for existing profiles saved before unified dailyActivity existed:
 * preserves any existing dailyPuzzle streak so returning children keep their progress.
 */
export function seedDailyActivityFromLegacy(
  dailyPuzzle: DailyPuzzleProgress
): DailyActivityStats {
  if (!dailyPuzzle.lastSolvedDate || !DATE_KEY_PATTERN.test(dailyPuzzle.lastSolvedDate)) {
    return createDefaultDailyActivity();
  }
  const streak = Math.max(1, dailyPuzzle.streakDays);
  const recentDates: string[] = [];
  const [yStr, mStr, dStr] = dailyPuzzle.lastSolvedDate.split('-');
  const baseDate = new Date(Number(yStr), Number(mStr) - 1, Number(dStr));
  const backtrackDays = Math.min(streak, 7);
  for (let i = backtrackDays - 1; i >= 0; i -= 1) {
    const day = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - i);
    recentDates.push(getLocalDateKey(day));
  }
  return {
    lastActiveDate: dailyPuzzle.lastSolvedDate,
    currentStreakDays: streak,
    bestStreakDays: streak,
    recentActiveDates: recentDates,
  };
}
