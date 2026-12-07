import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getColorThemeOption, isColorThemeId } from '../constants/themes';
import type { ColorThemeId } from '../types/app';

export type ThemePreference = 'auto' | 'day' | 'night';
export type ResolvedTheme = 'day' | 'night';

export const THEME_STORAGE_KEY = 'petualangan-angka:theme-pref:v1';
export const PALETTE_STORAGE_KEY = 'petualangan-angka:palette:v1';
export const NIGHT_START_HOUR = 18;
export const NIGHT_END_HOUR = 6;

/**
 * Returns true during bedtime/evening hours (18:00 through 05:59 local device time).
 */
export function isNightTime(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

function loadThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'auto' || raw === 'day' || raw === 'night') {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'auto';
}

function saveThemePreference(pref: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Ignore storage write errors
  }
}

function loadSavedPalette(): ColorThemeId {
  if (typeof window === 'undefined') return 'langit';
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    if (isColorThemeId(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'langit';
}

function savePalette(palette: ColorThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // Ignore storage write errors
  }
}

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isNight: boolean;
  isSystemNightHour: boolean;
  colorTheme: ColorThemeId;
  setPreference: (next: ThemePreference) => void;
  toggleQuickTheme: () => void;
  syncColorTheme: (next: ColorThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => loadThemePreference());
  const [colorTheme, setColorThemeState] = useState<ColorThemeId>(() => loadSavedPalette());
  const [isSystemNightHour, setIsSystemNightHour] = useState<boolean>(() => isNightTime());
  const hasMountedRef = useRef(false);

  // Re-check local clock every minute and whenever the tab becomes visible again
  useEffect(() => {
    const checkClock = () => {
      setIsSystemNightHour(isNightTime());
    };

    checkClock();
    const intervalId = window.setInterval(checkClock, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkClock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const resolvedTheme: ResolvedTheme =
    preference === 'auto' ? (isSystemNightHour ? 'night' : 'day') : preference;
  const isNight = resolvedTheme === 'night';

  // Apply data-theme, data-palette, colorScheme, and mobile theme-color meta cleanly,
  // with a smooth cross-fade transition whenever day/night or color palette changes
  useEffect(() => {
    const root = document.documentElement;
    let transitionTimer: number | undefined;

    if (hasMountedRef.current) {
      root.classList.add('theme-transitioning');
      transitionTimer = window.setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 380);
    } else {
      hasMountedRef.current = true;
    }

    const paletteMeta = getColorThemeOption(colorTheme);
    const usesDarkSurface = isNight || colorTheme === 'angkasa';

    root.dataset.theme = resolvedTheme;
    root.dataset.palette = colorTheme;
    root.style.colorScheme = usesDarkSurface ? 'dark' : 'light';

    const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.content = isNight ? paletteMeta.nightMetaColor : paletteMeta.dayMetaColor;
    }

    return () => {
      if (transitionTimer !== undefined) {
        window.clearTimeout(transitionTimer);
      }
    };
  }, [resolvedTheme, isNight, colorTheme]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    saveThemePreference(next);
  }, []);

  const syncColorTheme = useCallback((next: ColorThemeId) => {
    setColorThemeState((prev) => (prev === next ? prev : next));
    savePalette(next);
  }, []);

  /**
   * Smart 1-tap toggle: switches immediately between Mode Siang and Mode Malam,
   * and returns to 'auto' automatically when switching back to the clock's natural mode.
   */
  const toggleQuickTheme = useCallback(() => {
    const currentlyNightHour = isNightTime();
    setIsSystemNightHour(currentlyNightHour);

    if (resolvedTheme === 'day') {
      const next: ThemePreference = currentlyNightHour ? 'auto' : 'night';
      setPreference(next);
    } else {
      const next: ThemePreference = !currentlyNightHour ? 'auto' : 'day';
      setPreference(next);
    }
  }, [resolvedTheme, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isNight,
      isSystemNightHour,
      colorTheme,
      setPreference,
      toggleQuickTheme,
      syncColorTheme,
    }),
    [
      preference,
      resolvedTheme,
      isNight,
      isSystemNightHour,
      colorTheme,
      setPreference,
      toggleQuickTheme,
      syncColorTheme,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return ctx;
}
