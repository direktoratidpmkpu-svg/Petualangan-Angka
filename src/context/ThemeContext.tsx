import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getColorThemeOption, isColorThemeId } from '../constants/themes';
import {
  evaluateSensorLux,
  evaluateTimeBasedLight,
  resolveAdaptiveOverlay,
  subscribeToHardwareLightSensor,
  type AdaptiveBrightnessMode,
  type AmbientLightReading,
} from '../lib/ambientLight';
import type { ColorThemeId } from '../types/app';

export type ThemePreference = 'auto' | 'day' | 'night';
export type ResolvedTheme = 'day' | 'night';
export type { AdaptiveBrightnessMode, AmbientLightReading };

export const THEME_STORAGE_KEY = 'petualangan-angka:theme-pref:v1';
export const PALETTE_STORAGE_KEY = 'petualangan-angka:palette:v1';
export const ADAPTIVE_BRIGHTNESS_STORAGE_KEY = 'petualangan-angka:adaptive-brightness:v1';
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

function loadAdaptiveBrightnessMode(): AdaptiveBrightnessMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(ADAPTIVE_BRIGHTNESS_STORAGE_KEY);
    if (raw === 'auto' || raw === 'gentle' || raw === 'off') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

function saveAdaptiveBrightnessMode(mode: AdaptiveBrightnessMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADAPTIVE_BRIGHTNESS_STORAGE_KEY, mode);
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
  adaptiveBrightnessMode: AdaptiveBrightnessMode;
  lightReading: AmbientLightReading;
  effectiveBrightnessPercent: number;
  setPreference: (next: ThemePreference) => void;
  setAdaptiveBrightnessMode: (next: AdaptiveBrightnessMode) => void;
  toggleQuickTheme: () => void;
  syncColorTheme: (next: ColorThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => loadThemePreference());
  const [colorTheme, setColorThemeState] = useState<ColorThemeId>(() => loadSavedPalette());
  const [adaptiveBrightnessMode, setAdaptiveBrightnessModeState] =
    useState<AdaptiveBrightnessMode>(() => loadAdaptiveBrightnessMode());
  const [isSystemNightHour, setIsSystemNightHour] = useState<boolean>(() => isNightTime());
  const [timeReading, setTimeReading] = useState<AmbientLightReading>(() =>
    evaluateTimeBasedLight()
  );
  const [sensorReading, setSensorReading] = useState<AmbientLightReading | null>(null);
  const lastSensorSuggestedThemeRef = useRef<ResolvedTheme | undefined>(undefined);
  const hasMountedRef = useRef(false);

  // Re-check local clock every minute and whenever the tab becomes visible again
  useEffect(() => {
    const checkClock = () => {
      const now = new Date();
      setIsSystemNightHour(isNightTime(now));
      setTimeReading(evaluateTimeBasedLight(now));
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

  // Optionally listen to hardware AmbientLightSensor (when device & browser allow it)
  useEffect(() => {
    return subscribeToHardwareLightSensor((lux) => {
      const next = evaluateSensorLux(lux, lastSensorSuggestedThemeRef.current);
      lastSensorSuggestedThemeRef.current = next.suggestedTheme;
      setSensorReading((prev) => {
        if (
          prev &&
          prev.phase === next.phase &&
          prev.suggestedTheme === next.suggestedTheme &&
          Math.abs(prev.brightnessPercent - next.brightnessPercent) < 2
        ) {
          return prev;
        }
        return next;
      });
    });
  }, []);

  const lightReading = sensorReading ?? timeReading;

  const resolvedTheme: ResolvedTheme =
    preference === 'auto' ? lightReading.suggestedTheme : preference;
  const isNight = resolvedTheme === 'night';

  const overlay = useMemo(
    () =>
      resolveAdaptiveOverlay({
        mode: adaptiveBrightnessMode,
        reading: lightReading,
        resolvedTheme,
      }),
    [adaptiveBrightnessMode, lightReading, resolvedTheme]
  );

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
    root.dataset.lightPhase = lightReading.phase;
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
  }, [resolvedTheme, isNight, colorTheme, lightReading.phase]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    saveThemePreference(next);
  }, []);

  const setAdaptiveBrightnessMode = useCallback((next: AdaptiveBrightnessMode) => {
    setAdaptiveBrightnessModeState(next);
    saveAdaptiveBrightnessMode(next);
  }, []);

  const syncColorTheme = useCallback((next: ColorThemeId) => {
    setColorThemeState((prev) => (prev === next ? prev : next));
    savePalette(next);
  }, []);

  /**
   * Smart 1-tap toggle: switches immediately between Mode Siang and Mode Malam,
   * and returns to 'auto' automatically when switching back to the detected ambient mode.
   */
  const toggleQuickTheme = useCallback(() => {
    const now = new Date();
    const freshTimeReading = evaluateTimeBasedLight(now);
    setIsSystemNightHour(isNightTime(now));
    setTimeReading(freshTimeReading);

    const naturalTheme = (sensorReading ?? freshTimeReading).suggestedTheme;

    if (resolvedTheme === 'day') {
      const next: ThemePreference = naturalTheme === 'night' ? 'auto' : 'night';
      setPreference(next);
    } else {
      const next: ThemePreference = naturalTheme === 'day' ? 'auto' : 'day';
      setPreference(next);
    }
  }, [resolvedTheme, sensorReading, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isNight,
      isSystemNightHour,
      colorTheme,
      adaptiveBrightnessMode,
      lightReading,
      effectiveBrightnessPercent: overlay.brightnessPercent,
      setPreference,
      setAdaptiveBrightnessMode,
      toggleQuickTheme,
      syncColorTheme,
    }),
    [
      preference,
      resolvedTheme,
      isNight,
      isSystemNightHour,
      colorTheme,
      adaptiveBrightnessMode,
      lightReading,
      overlay.brightnessPercent,
      setPreference,
      setAdaptiveBrightnessMode,
      toggleQuickTheme,
      syncColorTheme,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}

      {/* Lapisan penyesuaian kecerahan & cahaya hangat ramah mata (non-interaktif & tidak memengaruhi cetak) */}
      <div
        aria-hidden="true"
        data-adaptive-brightness={adaptiveBrightnessMode}
        className="pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-700 ease-out print:hidden"
        style={{
          backgroundColor: '#080C18',
          opacity: overlay.dimOpacity,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9999] mix-blend-multiply transition-opacity duration-700 ease-out print:hidden"
        style={{
          backgroundColor: '#FFB25C',
          opacity: overlay.warmTintOpacity,
        }}
      />
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return ctx;
}
