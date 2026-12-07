import { useEffect, useState } from 'react';
import type {
  ColorThemeId,
  SoundtrackIntensity,
  SoundtrackTempoMode,
} from '../types/app';

export interface SoundtrackThemeProfile {
  theme: ColorThemeId;
  title: string;
  instrumentLabel: string;
  emoji: string;
  bpmByIntensity: Record<SoundtrackIntensity, number>;
  /** 2-bar (16 eighth-note steps) A-phrase MIDI notes (null = rest) */
  melodyA: readonly (number | null)[];
  /** 2-bar (16 eighth-note steps) B-phrase MIDI notes (null = rest) */
  melodyB: readonly (number | null)[];
  /** Harmony counter-notes layered in 'seru' & 'tangkas' */
  harmony: readonly (number | null)[];
  /** Root bass line on every 4th step (quarter/half anchor) */
  bass: readonly (number | null)[];
  /** Timbre recipe for the theme */
  melodyWave: OscillatorType;
  harmonyWave: OscillatorType;
  bassWave: OscillatorType;
  filterCutoffHz: number;
  noteReleaseSec: number;
  bellOvertoneGain: number;
}

export const SOUNDTRACK_THEME_PROFILES: Record<ColorThemeId, SoundtrackThemeProfile> = {
  // Langit Cerah: C major pentatonic kalimba & glockenspiel, bright & airy
  langit: {
    theme: 'langit',
    title: 'Langit Ceria',
    instrumentLabel: 'Kalimba & Lonceng Pagi',
    emoji: '☀️',
    bpmByIntensity: { santai: 96, seru: 114, tangkas: 134 },
    melodyA: [72, null, 76, 79, 81, null, 79, null, 76, null, 74, 72, 74, null, null, null],
    melodyB: [72, null, 76, 79, 84, null, 81, 79, 76, null, 79, 74, 72, null, null, null],
    harmony: [null, 67, null, null, null, 72, null, 71, null, 69, null, null, null, 67, null, 71],
    bass: [48, null, null, null, 57, null, null, null, 53, null, null, null, 55, null, null, null],
    melodyWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'sine',
    filterCutoffHz: 2600,
    noteReleaseSec: 0.42,
    bellOvertoneGain: 0.22,
  },
  // Hutan Hijau: G major folk marimba & gentle flute, woody & cozy
  hutan: {
    theme: 'hutan',
    title: 'Hutan Rimba',
    instrumentLabel: 'Marimba Kayu & Seruling',
    emoji: '🌲',
    bpmByIntensity: { santai: 90, seru: 108, tangkas: 128 },
    melodyA: [67, null, 71, 74, 76, null, 74, 71, 69, null, 71, 74, 67, null, null, null],
    melodyB: [74, null, 76, 79, 76, null, 74, 71, 69, null, 71, 69, 67, null, null, null],
    harmony: [null, 62, null, 67, null, 64, null, null, null, 60, null, 64, null, 62, null, null],
    bass: [43, null, null, null, 52, null, null, null, 48, null, null, null, 50, null, null, null],
    melodyWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    filterCutoffHz: 1850,
    noteReleaseSec: 0.34,
    bellOvertoneGain: 0.08,
  },
  // Laut Biru: F major flowing harp & gentle steel-pan waves
  laut: {
    theme: 'laut',
    title: 'Ombak Laut',
    instrumentLabel: 'Harpa & Steel-Pan',
    emoji: '🌊',
    bpmByIntensity: { santai: 86, seru: 104, tangkas: 124 },
    melodyA: [65, 69, 72, null, 74, 72, 69, null, 67, 72, 74, null, 72, null, null, null],
    melodyB: [65, 69, 72, 77, 74, null, 72, 69, 70, 69, 67, null, 65, null, null, null],
    harmony: [null, null, 60, 65, null, null, 62, 65, null, null, 58, 62, null, null, 60, 64],
    bass: [41, null, null, null, 50, null, null, null, 46, null, null, null, 48, null, null, null],
    melodyWave: 'sine',
    harmonyWave: 'triangle',
    bassWave: 'sine',
    filterCutoffHz: 2200,
    noteReleaseSec: 0.56,
    bellOvertoneGain: 0.16,
  },
  // Ruang Angkasa: D Lydian dreamy celesta & twinkling stardust synth
  angkasa: {
    theme: 'angkasa',
    title: 'Galaksi Bintang',
    instrumentLabel: 'Celesta & Synth Bintang',
    emoji: '🚀',
    bpmByIntensity: { santai: 84, seru: 104, tangkas: 126 },
    melodyA: [74, null, 78, null, 81, 85, 81, null, 76, null, 78, 81, 74, null, null, null],
    melodyB: [74, null, 81, null, 86, 85, 81, 78, 79, null, 81, 78, 74, null, null, null],
    harmony: [null, 69, null, 73, null, null, 74, null, null, 67, null, 71, null, 69, null, 73],
    bass: [50, null, null, null, 47, null, null, null, 43, null, null, null, 45, null, null, null],
    melodyWave: 'sine',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    filterCutoffHz: 3200,
    noteReleaseSec: 0.68,
    bellOvertoneGain: 0.3,
  },
};

export const SOUNDTRACK_INTENSITY_META: Record<
  SoundtrackIntensity,
  { label: string; badge: string; description: string }
> = {
  santai: {
    label: 'Santai',
    badge: 'Tempo Tenang',
    description: 'Irama lembut & fokus untuk belajar pelan-pelan',
  },
  seru: {
    label: 'Seru',
    badge: 'Tempo Lincah',
    description: 'Irama lebih ceria dengan harmoni tambahan',
  },
  tangkas: {
    label: 'Tangkas',
    badge: 'Tempo Cepat',
    description: 'Irama bersemangat dengan ketukan ritmis ringan',
  },
};

export interface SoundtrackSnapshot {
  enabled: boolean;
  isPlaying: boolean;
  theme: ColorThemeId;
  tempoMode: SoundtrackTempoMode;
  autoIntensity: SoundtrackIntensity;
  effectiveIntensity: SoundtrackIntensity;
  currentBpm: number;
  volume: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * 100% client-side, zero-API procedural Web Audio music engine ("Lala's Soundtrack").
 * Dynamically adapts scale, instrument timbre, arrangement density, and tempo (BPM)
 * in real time based on the active color theme (Langit/Hutan/Laut/Angkasa) and
 * the active quiz difficulty level (Santai/Seru/Tangkas).
 */
class LalaSoundtrackManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = false;
  private masterSoundEnabled = true;
  private volume = 0.36;
  private theme: ColorThemeId = 'langit';
  private tempoMode: SoundtrackTempoMode = 'auto';
  private autoIntensity: SoundtrackIntensity = 'santai';
  private isDucked = false;
  private isTabHidden = false;
  private isRunning = false;

  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private currentPhrase = 0; // toggles between melodyA (0) and melodyB (1)
  private currentBpm = 96;

  private gestureListenerAttached = false;
  private visibilityListenerAttached = false;
  private listeners = new Set<() => void>();

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getEffectiveIntensity(): SoundtrackIntensity {
    return this.tempoMode === 'auto' ? this.autoIntensity : this.tempoMode;
  }

  public getTargetBpm(): number {
    const profile = SOUNDTRACK_THEME_PROFILES[this.theme] ?? SOUNDTRACK_THEME_PROFILES.langit;
    return profile.bpmByIntensity[this.getEffectiveIntensity()];
  }

  public getSnapshot(): SoundtrackSnapshot {
    const effectiveIntensity = this.getEffectiveIntensity();
    const profile = SOUNDTRACK_THEME_PROFILES[this.theme] ?? SOUNDTRACK_THEME_PROFILES.langit;
    return {
      enabled: this.enabled,
      isPlaying: this.enabled && this.masterSoundEnabled && this.isRunning && !this.isTabHidden,
      theme: this.theme,
      tempoMode: this.tempoMode,
      autoIntensity: this.autoIntensity,
      effectiveIntensity,
      currentBpm: profile.bpmByIntensity[effectiveIntensity],
      volume: this.volume,
    };
  }

  private ensureVisibilityListener(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    this.visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      this.isTabHidden = document.visibilityState === 'hidden';
      if (this.isTabHidden) {
        this.stopScheduler(true);
      } else {
        this.syncPlayback(false);
      }
      this.emit();
    });
  }

  private ensureGestureResume(): void {
    if (this.gestureListenerAttached || typeof window === 'undefined') return;
    this.gestureListenerAttached = true;

    const handleFirstGesture = () => {
      this.gestureListenerAttached = false;
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      this.syncPlayback(true);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
  }

  private getAudioContext(fromGesture = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      if (fromGesture) {
        void this.ctx.resume().catch(() => {
          // Wait for next gesture
        });
      } else {
        this.ensureGestureResume();
      }
    }
    return this.ctx;
  }

  private getShakerNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getEffectiveGain(): number {
    const clamped = Math.max(0.1, Math.min(0.8, this.volume));
    // Duck cleanly to 24% when Lala reads a math question or explanation aloud
    const duck = this.isDucked ? 0.24 : 1;
    // Keep music gentle & comfortable beneath sound effects and voice
    return clamped * 0.42 * duck;
  }

  private applyTargetGain(rampSec = 0.28): void {
    if (!this.ctx || !this.masterGain || !this.isRunning) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.getEffectiveGain(), now + rampSec);
    } catch {
      // Ignore audio automation edge cases
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    freq: number,
    wave: OscillatorType,
    peakGain: number,
    attackSec: number,
    releaseSec: number,
    cutoffHz: number,
    overtoneGain = 0
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);
    filter.Q.setValueAtTime(0.8, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attackSec + releaseSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + attackSec + releaseSec + 0.03);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    // Optional delicate bell/celesta harmonic overtone (octave shimmer)
    if (overtoneGain > 0.01) {
      const bellOsc = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bellOsc.type = 'sine';
      bellOsc.frequency.setValueAtTime(freq * 2, time);
      bellGain.gain.setValueAtTime(0.0001, time);
      bellGain.gain.linearRampToValueAtTime(peakGain * overtoneGain, time + 0.008);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, time + releaseSec * 0.55);

      bellOsc.connect(bellGain);
      bellGain.connect(dest);
      bellOsc.start(time);
      bellOsc.stop(time + releaseSec * 0.6 + 0.02);
      bellOsc.onended = () => {
        bellOsc.disconnect();
        bellGain.disconnect();
      };
    }
  }

  private scheduleSoftPulse(ctx: AudioContext, dest: AudioNode, time: number, accent: boolean): void {
    // Gentle child-friendly soft shaker / wooden brush click for 'tangkas' energy
    const src = ctx.createBufferSource();
    src.buffer = this.getShakerNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(accent ? 3600 : 2800, time);
    filter.Q.setValueAtTime(1.8, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.11 : 0.055, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(time);
    src.stop(time + 0.07);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const dest = this.masterGain;
    const profile = SOUNDTRACK_THEME_PROFILES[this.theme] ?? SOUNDTRACK_THEME_PROFILES.langit;
    const intensity = this.getEffectiveIntensity();

    // Smoothly glide currentBpm toward targetBpm on every step for seamless tempo transitions
    const targetBpm = profile.bpmByIntensity[intensity];
    this.currentBpm += (targetBpm - this.currentBpm) * 0.25;
    if (Math.abs(targetBpm - this.currentBpm) < 0.5) {
      this.currentBpm = targetBpm;
    }

    const melodyLine = this.currentPhrase === 0 ? profile.melodyA : profile.melodyB;
    const melodyMidi = melodyLine[step];
    const harmonyMidi = profile.harmony[step];
    const bassMidi = profile.bass[step];

    // 1. Melody voice (always present, slightly crisper at higher tempo)
    if (melodyMidi !== null && melodyMidi !== undefined) {
      const releaseScale = intensity === 'tangkas' ? 0.78 : intensity === 'seru' ? 0.9 : 1;
      this.scheduleTone(
        ctx,
        dest,
        time,
        midiToFreq(melodyMidi),
        profile.melodyWave,
        0.34,
        0.012,
        profile.noteReleaseSec * releaseScale,
        profile.filterCutoffHz,
        profile.bellOvertoneGain
      );
    }

    // 2. Warm Bass anchor (every 4 steps in santai; adds upbeat bounce in seru/tangkas)
    if (bassMidi !== null && bassMidi !== undefined) {
      this.scheduleTone(
        ctx,
        dest,
        time,
        midiToFreq(bassMidi),
        profile.bassWave,
        0.26,
        0.018,
        intensity === 'tangkas' ? 0.48 : 0.72,
        920,
        0
      );
    } else if (intensity !== 'santai' && step % 4 === 2) {
      // Soft fifth/octave bounce bass on off-quarter beats in seru & tangkas
      const anchorStep = Math.floor(step / 4) * 4;
      const anchorMidi = profile.bass[anchorStep];
      if (anchorMidi !== null && anchorMidi !== undefined) {
        this.scheduleTone(
          ctx,
          dest,
          time,
          midiToFreq(anchorMidi + 7),
          profile.bassWave,
          0.14,
          0.015,
          0.26,
          820,
          0
        );
      }
    }

    // 3. Harmony shimmer (layered in 'seru' and 'tangkas')
    if (intensity !== 'santai' && harmonyMidi !== null && harmonyMidi !== undefined) {
      this.scheduleTone(
        ctx,
        dest,
        time,
        midiToFreq(harmonyMidi),
        profile.harmonyWave,
        intensity === 'tangkas' ? 0.19 : 0.15,
        0.014,
        0.32,
        profile.filterCutoffHz * 0.9,
        profile.bellOvertoneGain * 0.5
      );
    }

    // 4. Space pad glow on bar downbeats for 'angkasa' or gentle sparkle in 'tangkas'
    if (this.theme === 'angkasa' && step % 8 === 0 && bassMidi) {
      this.scheduleTone(
        ctx,
        dest,
        time,
        midiToFreq(bassMidi + 12),
        'sine',
        0.11,
        0.18,
        1.15,
        1600,
        0
      );
    }

    // 5. Soft rhythmic pulse in 'tangkas' (gentle child-safe brushed shaker on 8th beats)
    if (intensity === 'tangkas' && step % 2 === 1) {
      this.scheduleSoftPulse(ctx, dest, time, step % 4 === 3);
    }
  }

  private runSchedulerTick(): void {
    if (!this.ctx || !this.isRunning || this.ctx.state !== 'running') return;
    const lookaheadSec = 0.15;

    // Guard against burst catch-up after AudioContext resume or background tab throttling
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookaheadSec) {
      this.scheduleStep(this.currentStep, this.nextNoteTime);
      // Each step is an eighth note (half a beat)
      const secondsPerEighth = 60 / Math.max(60, this.currentBpm) / 2;
      this.nextNoteTime += secondsPerEighth;
      this.currentStep += 1;
      if (this.currentStep >= 16) {
        this.currentStep = 0;
        this.currentPhrase = this.currentPhrase === 0 ? 1 : 0;
      }
    }
  }

  private startScheduler(fromGesture = false): void {
    this.ensureVisibilityListener();
    const ctx = this.getAudioContext(fromGesture);
    if (!ctx) return;

    if (!this.masterGain) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.connect(ctx.destination);
      this.masterGain = gain;
    }

    this.currentBpm = this.getTargetBpm();
    this.isRunning = true;
    this.nextNoteTime = ctx.currentTime + 0.06;

    // Fade in smoothly
    this.applyTargetGain(0.45);

    if (this.schedulerTimer === null) {
      this.schedulerTimer = window.setInterval(() => {
        this.runSchedulerTick();
      }, 55);
    }
    this.emit();
  }

  private stopScheduler(fadeOut = true): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.isRunning = false;

    if (this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        if (fadeOut) {
          this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
        } else {
          this.masterGain.gain.setValueAtTime(0.0001, now);
        }
      } catch {
        // Ignore fade-out scheduling errors
      }
    }
    this.emit();
  }

  private syncPlayback(fromGesture = false): void {
    const shouldPlay = this.enabled && this.masterSoundEnabled && !this.isTabHidden;
    if (!shouldPlay) {
      if (this.isRunning) {
        this.stopScheduler(true);
      } else {
        this.emit();
      }
      return;
    }

    if (this.isRunning) {
      if (fromGesture && this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore resume failures
        });
      }
      this.applyTargetGain(0.25);
      this.emit();
      return;
    }

    this.startScheduler(fromGesture);
  }

  public configure(params: {
    enabled: boolean;
    volume: number;
    soundEnabled: boolean;
    colorTheme: ColorThemeId;
    tempoMode?: SoundtrackTempoMode;
    fromUserGesture?: boolean;
  }): void {
    this.enabled = params.enabled;
    this.volume = Math.max(0.1, Math.min(0.8, params.volume));
    this.masterSoundEnabled = params.soundEnabled;
    this.theme = params.colorTheme;
    if (params.tempoMode) {
      this.tempoMode = params.tempoMode;
    }
    this.syncPlayback(Boolean(params.fromUserGesture));
  }

  public setAutoIntensity(intensity: SoundtrackIntensity): void {
    if (this.autoIntensity === intensity) return;
    this.autoIntensity = intensity;
    this.emit();
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    this.applyTargetGain(ducked ? 0.16 : 0.42);
  }
}

export const lalaSoundtrack = new LalaSoundtrackManager();

/**
 * React hook for pages to broadcast their active difficulty/energy level
 * so Lala's Soundtrack smoothly adjusts its tempo & arrangement in real time.
 */
export function useSoundtrackIntensity(intensity: SoundtrackIntensity): void {
  useEffect(() => {
    lalaSoundtrack.setAutoIntensity(intensity);
  }, [intensity]);
}

/**
 * React hook to observe live soundtrack metadata (theme mood, effective tempo & BPM).
 */
export function useSoundtrackSnapshot(): SoundtrackSnapshot {
  const [snapshot, setSnapshot] = useState<SoundtrackSnapshot>(() =>
    lalaSoundtrack.getSnapshot()
  );

  useEffect(() => {
    setSnapshot(lalaSoundtrack.getSnapshot());
    return lalaSoundtrack.subscribe(() => {
      setSnapshot(lalaSoundtrack.getSnapshot());
    });
  }, []);

  return snapshot;
}
