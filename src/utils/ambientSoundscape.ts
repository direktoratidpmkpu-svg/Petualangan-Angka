import type { AmbientSoundMode } from '../types/app';

/**
 * 100% local, zero-API procedural Web Audio nature soundscape generator.
 * Designed specifically for calm children's study focus:
 * - 'birds': soft filtered morning breeze + occasional gentle songbird chirps
 * - 'stream': layered slow-breathing brook bed + sparkling stream trickle + soft droplets
 * Features smooth fade-in/out, tab-visibility pause, and automatic volume ducking
 * whenever Lala reads a math question aloud.
 */
class AmbientSoundscapeManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeMode: AmbientSoundMode = 'off';
  private desiredMode: AmbientSoundMode = 'off';
  private masterSoundEnabled = true;
  private baseVolume = 0.38;
  private isDucked = false;
  private isTabHidden = false;

  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private eventTimer: number | null = null;
  private stopCleanupTimer: number | null = null;
  private gestureListenerAttached = false;
  private visibilityListenerAttached = false;

  private ensureVisibilityListener(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    this.visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      this.isTabHidden = document.visibilityState === 'hidden';
      if (this.isTabHidden) {
        this.fadeOutAndStop(0.28);
      } else {
        this.syncPlayback();
      }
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
          // Ignore browser autoplay restrictions until next gesture
        });
      } else {
        this.ensureGestureResume();
      }
    }
    return this.ctx;
  }

  /**
   * Builds a seamless 6-second warm pink-like noise buffer for organic breeze and water flow.
   */
  private getWarmNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }

    const durationSec = 6;
    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.153852;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
        data[i] = Math.max(-0.95, Math.min(0.95, pink));
      }

      // Smooth crossfade loop seam over the last 0.18s so looping is completely seamless
      const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.18), Math.floor(length / 4));
      for (let i = 0; i < fadeSamples; i += 1) {
        const t = i / fadeSamples;
        const endIdx = length - fadeSamples + i;
        data[endIdx] = data[endIdx] * (1 - t) + data[i] * t;
      }
    }

    this.noiseBuffer = buffer;
    return buffer;
  }

  private getEffectiveGain(): number {
    const clampedVol = Math.max(0.1, Math.min(0.8, this.baseVolume));
    // Duck smoothly to 32% while Lala speaks so the child's focus stays on the math question
    const duckMultiplier = this.isDucked ? 0.32 : 1;
    return clampedVol * duckMultiplier;
  }

  private applyTargetGain(rampSec = 0.35): void {
    if (!this.ctx || !this.masterGain || this.activeMode === 'off') return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.getEffectiveGain(), now + rampSec);
    } catch {
      // Ignore audio scheduling edge cases
    }
  }

  private clearScheduledEvent(): void {
    if (this.eventTimer !== null) {
      window.clearTimeout(this.eventTimer);
      this.eventTimer = null;
    }
  }

  private teardownActiveGraph(): void {
    this.clearScheduledEvent();
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Already disconnected
      }
    }
    this.activeSources = [];

    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Already disconnected
      }
    }
    this.activeNodes = [];

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Already disconnected
      }
      this.masterGain = null;
    }
    this.activeMode = 'off';
  }

  private fadeOutAndStop(fadeSec = 0.45): void {
    this.clearScheduledEvent();
    if (this.stopCleanupTimer !== null) {
      window.clearTimeout(this.stopCleanupTimer);
      this.stopCleanupTimer = null;
    }

    if (!this.ctx || !this.masterGain || this.activeMode === 'off') {
      this.teardownActiveGraph();
      return;
    }

    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Fallback immediate teardown
    }

    this.stopCleanupTimer = window.setTimeout(() => {
      this.stopCleanupTimer = null;
      this.teardownActiveGraph();
    }, Math.round(fadeSec * 1000) + 40);
  }

  private createOptionalPanner(ctx: AudioContext, panValue: number, dest: AudioNode): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panValue, ctx.currentTime);
      panner.connect(dest);
      return panner;
    }
    return dest;
  }

  /**
   * Plays a soft, distant, natural 2- or 3-note songbird phrase.
   */
  private triggerGentleBirdChirp(): void {
    if (!this.ctx || !this.masterGain || this.activeMode !== 'birds' || this.isTabHidden) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.9;
    const out = this.createOptionalPanner(ctx, pan, this.masterGain);

    // Choose between 3 calm Indonesian-garden-inspired songbird phrases
    const phraseType = Math.floor(Math.random() * 3);
    const baseFreq = 2350 + Math.random() * 850; // Soft airy range (2.35k - 3.2k Hz)
    const peakGain = 0.032 + Math.random() * 0.018;

    const scheduleNote = (
      offset: number,
      duration: number,
      fStart: number,
      fPeak: number,
      fEnd: number,
      gainScale = 1
    ) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4200, now + offset);

      const t0 = now + offset;
      const tMid = t0 + duration * 0.45;
      const tEnd = t0 + duration;

      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fPeak, tMid);
      osc.frequency.exponentialRampToValueAtTime(fEnd, tEnd);

      const amp = peakGain * gainScale;
      noteGain.gain.setValueAtTime(0.0001, t0);
      noteGain.gain.linearRampToValueAtTime(amp, t0 + duration * 0.25);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      osc.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(out);

      osc.start(t0);
      osc.stop(tEnd + 0.02);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        noteGain.disconnect();
      };
    };

    if (phraseType === 0) {
      // Soft rising double chirp: "chuit - chuit"
      scheduleNote(0, 0.13, baseFreq * 0.9, baseFreq * 1.18, baseFreq * 1.02, 0.95);
      scheduleNote(0.2, 0.16, baseFreq * 0.96, baseFreq * 1.24, baseFreq * 1.06, 0.85);
    } else if (phraseType === 1) {
      // Gentle three-note garden trill: "ti - li - lit"
      scheduleNote(0, 0.1, baseFreq * 1.05, baseFreq * 1.2, baseFreq * 1.08, 0.8);
      scheduleNote(0.14, 0.1, baseFreq * 1.14, baseFreq * 1.28, baseFreq * 1.12, 0.9);
      scheduleNote(0.29, 0.18, baseFreq * 1.02, baseFreq * 1.22, baseFreq * 0.92, 0.78);
    } else {
      // Calm falling flute-like call
      scheduleNote(0, 0.22, baseFreq * 1.15, baseFreq * 1.22, baseFreq * 0.86, 0.9);
      scheduleNote(0.36, 0.15, baseFreq * 0.95, baseFreq * 1.1, baseFreq * 0.9, 0.65);
    }
  }

  /**
   * Plays a tiny, smooth water-droplet / brook-pebble plink to bring the stream gently to life.
   */
  private triggerWaterDroplet(): void {
    if (!this.ctx || !this.masterGain || this.activeMode !== 'stream' || this.isTabHidden) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.8;
    const out = this.createOptionalPanner(ctx, pan, this.masterGain);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const startFreq = 620 + Math.random() * 480;
    const endFreq = startFreq * (1.45 + Math.random() * 0.25);
    const dur = 0.065 + Math.random() * 0.04;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.012, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + dur + 0.02);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  private scheduleNextNatureEvent(mode: 'birds' | 'stream'): void {
    this.clearScheduledEvent();
    if (this.activeMode !== mode || this.isTabHidden) return;

    const delayMs =
      mode === 'birds'
        ? 2600 + Math.random() * 4000 // Calm spacing between distant bird phrases
        : 1300 + Math.random() * 2400; // Soft occasional brook droplets

    this.eventTimer = window.setTimeout(() => {
      if (this.activeMode !== mode || this.isTabHidden) return;
      if (mode === 'birds') {
        this.triggerGentleBirdChirp();
      } else {
        this.triggerWaterDroplet();
      }
      this.scheduleNextNatureEvent(mode);
    }, delayMs);
  }

  private startSoundscape(mode: 'birds' | 'stream', fromGesture = false): void {
    this.ensureVisibilityListener();
    if (this.stopCleanupTimer !== null) {
      window.clearTimeout(this.stopCleanupTimer);
      this.stopCleanupTimer = null;
    }

    const ctx = this.getAudioContext(fromGesture);
    if (!ctx) return;

    this.teardownActiveGraph();

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(this.getEffectiveGain(), now + 0.65);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;
    this.activeMode = mode;

    const noiseBuffer = this.getWarmNoiseBuffer(ctx);

    if (mode === 'birds') {
      // Layer 1: Gentle warm breeze through leaves
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;

      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.setValueAtTime(480, now);
      breezeFilter.Q.setValueAtTime(0.7, now);

      // Slow organic LFO gently swaying the breeze filter
      const breezeLfo = ctx.createOscillator();
      breezeLfo.type = 'sine';
      breezeLfo.frequency.setValueAtTime(0.11, now);
      const breezeLfoDepth = ctx.createGain();
      breezeLfoDepth.gain.setValueAtTime(140, now);
      breezeLfo.connect(breezeLfoDepth);
      breezeLfoDepth.connect(breezeFilter.frequency);

      const breezeGain = ctx.createGain();
      breezeGain.gain.setValueAtTime(0.11, now);

      breezeSrc.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(masterGain);

      breezeSrc.start(now);
      breezeLfo.start(now);

      this.activeSources.push(breezeSrc, breezeLfo);
      this.activeNodes.push(breezeFilter, breezeLfoDepth, breezeGain);

      // Greet softly with an initial gentle bird chirp ~0.55s after enabling
      this.eventTimer = window.setTimeout(() => {
        if (this.activeMode !== 'birds') return;
        this.triggerGentleBirdChirp();
        this.scheduleNextNatureEvent('birds');
      }, 550);
    } else {
      // Layer 1: Warm low-mid brook bed
      const bedSrc = ctx.createBufferSource();
      bedSrc.buffer = noiseBuffer;
      bedSrc.loop = true;

      const bedFilter = ctx.createBiquadFilter();
      bedFilter.type = 'bandpass';
      bedFilter.frequency.setValueAtTime(420, now);
      bedFilter.Q.setValueAtTime(0.85, now);

      const bedLfo = ctx.createOscillator();
      bedLfo.type = 'sine';
      bedLfo.frequency.setValueAtTime(0.16, now);
      const bedLfoDepth = ctx.createGain();
      bedLfoDepth.gain.setValueAtTime(110, now);
      bedLfo.connect(bedLfoDepth);
      bedLfoDepth.connect(bedFilter.frequency);

      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.28, now);

      bedSrc.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(masterGain);

      // Layer 2: Soft sparkling water surface trickle
      const trickleSrc = ctx.createBufferSource();
      trickleSrc.buffer = noiseBuffer;
      trickleSrc.loop = true;

      const trickleFilter = ctx.createBiquadFilter();
      trickleFilter.type = 'bandpass';
      trickleFilter.frequency.setValueAtTime(1450, now);
      trickleFilter.Q.setValueAtTime(1.4, now);

      const trickleLfo = ctx.createOscillator();
      trickleLfo.type = 'sine';
      trickleLfo.frequency.setValueAtTime(0.27, now);
      const trickleLfoDepth = ctx.createGain();
      trickleLfoDepth.gain.setValueAtTime(340, now);
      trickleLfo.connect(trickleLfoDepth);
      trickleLfoDepth.connect(trickleFilter.frequency);

      const trickleGain = ctx.createGain();
      trickleGain.gain.setValueAtTime(0.085, now);

      trickleSrc.connect(trickleFilter);
      trickleFilter.connect(trickleGain);
      trickleGain.connect(masterGain);

      bedSrc.start(now);
      bedLfo.start(now);
      trickleSrc.start(now + 0.15);
      trickleLfo.start(now);

      this.activeSources.push(bedSrc, bedLfo, trickleSrc, trickleLfo);
      this.activeNodes.push(
        bedFilter,
        bedLfoDepth,
        bedGain,
        trickleFilter,
        trickleLfoDepth,
        trickleGain
      );

      this.eventTimer = window.setTimeout(() => {
        if (this.activeMode !== 'stream') return;
        this.triggerWaterDroplet();
        this.scheduleNextNatureEvent('stream');
      }, 650);
    }
  }

  private syncPlayback(fromGesture = false): void {
    if (!this.masterSoundEnabled || this.isTabHidden || this.desiredMode === 'off') {
      if (this.activeMode !== 'off') {
        this.fadeOutAndStop(0.4);
      }
      return;
    }

    if (this.activeMode === this.desiredMode) {
      if (fromGesture && this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore resume errors
        });
      }
      this.applyTargetGain(0.25);
      return;
    }

    this.startSoundscape(this.desiredMode, fromGesture);
  }

  public configure(params: {
    mode: AmbientSoundMode;
    volume: number;
    soundEnabled: boolean;
    fromUserGesture?: boolean;
  }): void {
    this.desiredMode = params.mode;
    this.baseVolume = Math.max(0.1, Math.min(0.8, params.volume));
    this.masterSoundEnabled = params.soundEnabled;
    this.syncPlayback(Boolean(params.fromUserGesture));
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    this.applyTargetGain(ducked ? 0.18 : 0.45);
  }
}

export const ambientSoundscape = new AmbientSoundscapeManager();
