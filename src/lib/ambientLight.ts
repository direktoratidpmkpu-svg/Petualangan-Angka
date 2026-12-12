import type { ResolvedTheme } from '../context/ThemeContext';

export type AdaptiveBrightnessMode = 'auto' | 'gentle' | 'off';

export type AmbientLightSource = 'sensor' | 'time';

export type LightPhase =
  | 'cerah'
  | 'sore'
  | 'petang'
  | 'malam-larut'
  | 'fajar'
  | 'ruang-nyaman'
  | 'ruang-teduh'
  | 'ruang-redup';

export interface AmbientLightReading {
  source: AmbientLightSource;
  /** Ambient illuminance in lux when hardware AmbientLightSensor is active, otherwise null */
  lux: number | null;
  phase: LightPhase;
  /** Short friendly Indonesian label for parent settings / tooltip */
  label: string;
  /** Effective perceived brightness percentage (80–100) */
  brightnessPercent: number;
  /** Viewport dimming veil opacity (0–0.20) */
  dimOpacity: number;
  /** Subtle warm amber blue-light comfort tint opacity (0–0.08) */
  warmTintOpacity: number;
  /** Suggested Day/Night theme when theme preference is 'auto' */
  suggestedTheme: ResolvedTheme;
}

const MIN_BRIGHTNESS = 0.8;
const MAX_BRIGHTNESS = 1.0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(start: number, end: number, t: number): number {
  const ratio = clamp(t, 0, 1);
  return start + (end - start) * ratio;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Computes a smooth, child-safe brightness & eye-comfort profile from local device time.
 * Keeps minimum perceived brightness >= 80% so text contrast always remains crisp and legible.
 */
export function evaluateTimeBasedLight(date: Date = new Date()): AmbientLightReading {
  const minutesOfDay = date.getHours() * 60 + date.getMinutes();

  // 07:00 – 16:29: Bright daytime
  if (minutesOfDay >= 7 * 60 && minutesOfDay < 16 * 60 + 30) {
    return {
      source: 'time',
      lux: null,
      phase: 'cerah',
      label: 'Cerah siang hari',
      brightnessPercent: 100,
      dimOpacity: 0,
      warmTintOpacity: 0,
      suggestedTheme: 'day',
    };
  }

  // 16:30 – 17:59: Golden afternoon gentle ramp down
  if (minutesOfDay >= 16 * 60 + 30 && minutesOfDay < 18 * 60) {
    const t = (minutesOfDay - (16 * 60 + 30)) / 90;
    const brightness = clamp(lerp(0.98, 0.93, t), MIN_BRIGHTNESS, MAX_BRIGHTNESS);
    const warmTint = lerp(0.015, 0.04, t);
    return {
      source: 'time',
      lux: null,
      phase: 'sore',
      label: 'Sore teduh · layar mulai lembut',
      brightnessPercent: Math.round(brightness * 100),
      dimOpacity: round3(1 - brightness),
      warmTintOpacity: round3(warmTint),
      suggestedTheme: 'day',
    };
  }

  // 18:00 – 20:29: Early evening night comfort
  if (minutesOfDay >= 18 * 60 && minutesOfDay < 20 * 60 + 30) {
    const t = (minutesOfDay - 18 * 60) / 150;
    const brightness = clamp(lerp(0.93, 0.87, t), MIN_BRIGHTNESS, MAX_BRIGHTNESS);
    const warmTint = lerp(0.045, 0.065, t);
    return {
      source: 'time',
      lux: null,
      phase: 'petang',
      label: 'Malam lembut · ramah mata',
      brightnessPercent: Math.round(brightness * 100),
      dimOpacity: round3(1 - brightness),
      warmTintOpacity: round3(warmTint),
      suggestedTheme: 'night',
    };
  }

  // 05:00 – 06:59: Early dawn gentle wake-up ramp
  if (minutesOfDay >= 5 * 60 && minutesOfDay < 7 * 60) {
    const t = (minutesOfDay - 5 * 60) / 120;
    const brightness = clamp(lerp(0.85, 1.0, t), MIN_BRIGHTNESS, MAX_BRIGHTNESS);
    const warmTint = lerp(0.06, 0, t);
    return {
      source: 'time',
      lux: null,
      phase: 'fajar',
      label: 'Pagi fajar · kecerahan menyesuaikan',
      brightnessPercent: Math.round(brightness * 100),
      dimOpacity: round3(1 - brightness),
      warmTintOpacity: round3(warmTint),
      suggestedTheme: minutesOfDay < 6 * 60 ? 'night' : 'day',
    };
  }

  // 20:30 – 04:59: Late evening / bedtime low-glare comfort
  return {
    source: 'time',
    lux: null,
    phase: 'malam-larut',
    label: 'Malam tenang · redup nyaman sebelum tidur',
    brightnessPercent: 84,
    dimOpacity: 0.16,
    warmTintOpacity: 0.075,
    suggestedTheme: 'night',
  };
}

/**
 * Computes dynamic UI brightness & eye-comfort profile from a live hardware AmbientLightSensor lux reading.
 * Accepts previousSuggestedTheme to apply gentle hysteresis around the 45 lux boundary and prevent flicker.
 */
export function evaluateSensorLux(
  rawLux: number,
  previousSuggestedTheme?: ResolvedTheme
): AmbientLightReading {
  const lux = Math.max(0, Math.round(rawLux));

  // Hysteresis band: 38 lux -> night, 55 lux -> day
  const isDimEnoughForNight =
    previousSuggestedTheme === 'night' ? lux < 55 : lux < 38;

  if (lux < 15) {
    return {
      source: 'sensor',
      lux,
      phase: 'ruang-redup',
      label: 'Sensor cahaya · ruangan sangat redup',
      brightnessPercent: 82,
      dimOpacity: 0.18,
      warmTintOpacity: 0.08,
      suggestedTheme: 'night',
    };
  }

  if (lux < 55) {
    const t = (lux - 15) / 40;
    const brightness = clamp(lerp(0.84, 0.91, t), MIN_BRIGHTNESS, MAX_BRIGHTNESS);
    const warmTint = lerp(0.07, 0.04, t);
    return {
      source: 'sensor',
      lux,
      phase: 'ruang-teduh',
      label: 'Sensor cahaya · ruangan teduh',
      brightnessPercent: Math.round(brightness * 100),
      dimOpacity: round3(1 - brightness),
      warmTintOpacity: round3(warmTint),
      suggestedTheme: isDimEnoughForNight ? 'night' : 'day',
    };
  }

  if (lux < 160) {
    const t = (lux - 55) / 105;
    const brightness = clamp(lerp(0.93, 0.99, t), MIN_BRIGHTNESS, MAX_BRIGHTNESS);
    const warmTint = lerp(0.025, 0, t);
    return {
      source: 'sensor',
      lux,
      phase: 'ruang-nyaman',
      label: 'Sensor cahaya · ruangan terang nyaman',
      brightnessPercent: Math.round(brightness * 100),
      dimOpacity: round3(1 - brightness),
      warmTintOpacity: round3(warmTint),
      suggestedTheme: 'day',
    };
  }

  return {
    source: 'sensor',
    lux,
    phase: 'cerah',
    label: 'Sensor cahaya · cahaya terang',
    brightnessPercent: 100,
    dimOpacity: 0,
    warmTintOpacity: 0,
    suggestedTheme: 'day',
  };
}

/**
 * Resolves the final viewport overlay intensities given the parent's brightness preference
 * and the current active Day/Night theme.
 */
export function resolveAdaptiveOverlay(params: {
  mode: AdaptiveBrightnessMode;
  reading: AmbientLightReading;
  resolvedTheme: ResolvedTheme;
}): { dimOpacity: number; warmTintOpacity: number; brightnessPercent: number } {
  const { mode, reading, resolvedTheme } = params;

  if (mode === 'off') {
    return { dimOpacity: 0, warmTintOpacity: 0, brightnessPercent: 100 };
  }

  if (mode === 'gentle') {
    // Always-on soft eye comfort (slightly softer when in night mode)
    const dimOpacity = resolvedTheme === 'night' ? 0.16 : 0.08;
    const warmTintOpacity = resolvedTheme === 'night' ? 0.075 : 0.04;
    return {
      dimOpacity,
      warmTintOpacity,
      brightnessPercent: Math.round((1 - dimOpacity) * 100),
    };
  }

  // 'auto': combine live reading with gentle floor if user manually toggled Mode Malam during daytime
  if (resolvedTheme === 'night' && reading.dimOpacity < 0.08) {
    return {
      dimOpacity: 0.1,
      warmTintOpacity: 0.05,
      brightnessPercent: 90,
    };
  }

  return {
    dimOpacity: reading.dimOpacity,
    warmTintOpacity: reading.warmTintOpacity,
    brightnessPercent: reading.brightnessPercent,
  };
}

/** Minimal typed interface for the Generic Sensor API AmbientLightSensor */
interface BrowserAmbientLightSensor extends EventTarget {
  illuminance: number | null;
  start: () => void;
  stop: () => void;
  onreading: ((event: Event) => void) | null;
  onerror: ((event: Event) => void) | null;
}

type AmbientLightSensorConstructor = new (options?: {
  frequency?: number;
}) => BrowserAmbientLightSensor;

/**
 * Safely subscribes to hardware AmbientLightSensor (or legacy devicelight event) when available.
 * Returns a cleanup function. Never throws or triggers permission dialogs on unsupported browsers.
 */
export function subscribeToHardwareLightSensor(
  onLux: (lux: number) => void,
  onUnavailable?: () => void
): () => void {
  if (typeof window === 'undefined') {
    onUnavailable?.();
    return () => {};
  }

  let disposed = false;
  let activeSensor: BrowserAmbientLightSensor | null = null;
  let smoothedLux: number | null = null;

  const emitSmoothed = (raw: number) => {
    if (disposed || !Number.isFinite(raw) || raw < 0) return;
    // Exponential moving average prevents sudden flashes from flickering the UI
    smoothedLux = smoothedLux === null ? raw : smoothedLux * 0.7 + raw * 0.3;
    onLux(smoothedLux);
  };

  const win = window as unknown as {
    AmbientLightSensor?: AmbientLightSensorConstructor;
  };

  if (typeof win.AmbientLightSensor === 'function') {
    const startSensor = () => {
      if (disposed || typeof win.AmbientLightSensor !== 'function') return;
      try {
        const sensor = new win.AmbientLightSensor({ frequency: 0.5 });
        activeSensor = sensor;
        sensor.onreading = () => {
          if (typeof sensor.illuminance === 'number') {
            emitSmoothed(sensor.illuminance);
          }
        };
        sensor.onerror = () => {
          onUnavailable?.();
        };
        sensor.start();
      } catch {
        onUnavailable?.();
      }
    };

    // Check permissions quietly first so we never cause console errors if blocked
    const permissions = navigator.permissions;
    if (permissions && typeof permissions.query === 'function') {
      permissions
        .query({ name: 'ambient-light-sensor' as PermissionName })
        .then((status) => {
          if (disposed) return;
          if (status.state === 'denied') {
            onUnavailable?.();
          } else {
            startSensor();
          }
        })
        .catch(() => {
          // Some browsers don't recognize 'ambient-light-sensor' in permissions.query; try gently
          startSensor();
        });
    } else {
      startSensor();
    }

    return () => {
      disposed = true;
      if (activeSensor) {
        try {
          activeSensor.stop();
        } catch {
          // Ignore stop errors
        }
        activeSensor = null;
      }
    };
  }

  // Legacy Firefox/mobile devicelight fallback
  const handleDeviceLight = (event: Event) => {
    const value = (event as Event & { value?: number }).value;
    if (typeof value === 'number') {
      emitSmoothed(value);
    }
  };

  if ('ondevicelight' in window) {
    window.addEventListener('devicelight', handleDeviceLight);
    return () => {
      disposed = true;
      window.removeEventListener('devicelight', handleDeviceLight);
    };
  }

  onUnavailable?.();
  return () => {
    disposed = true;
  };
}
