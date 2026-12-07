import { LALA_AUDIO_CLIPS } from 'virtual:lala-audio-manifest';
import { ambientSoundscape } from './ambientSoundscape';
import { lalaSoundtrack } from './lalaSoundtrack';

export const LALA_AUDIO_BASE_PATH = '/audio/lala';
export const MAX_SUPPORTED_NUMBER_CLIP = 50;
export const COMPANION_READ_NOTE =
  'Yuk, boleh juga baca pelan-pelan bersama pendamping.';

export type OperationClipKey = 'tambah' | 'kurang' | 'kali' | 'bagi';

export type PhraseClipKey =
  | 'sama-dengan-berapa'
  | 'berapa-semuanya'
  | 'berapa-tersisa';

export type LalaVoiceKey =
  | 'lala-sapa'
  | 'lala-temani'
  | 'lala-salah'
  | 'lala-benar'
  | 'lala-selesai';

export type MathOperatorSymbol = '+' | '-' | '×' | '÷';

export type LalaSpeechPace = 'slow' | 'normal';

export interface SpeakCallbacks {
  onStart?: (source: 'mp3' | 'speech') => void;
  onEnd?: () => void;
}

export interface SpeakPlaybackResult {
  started: boolean;
  source: 'mp3' | 'speech' | 'none';
  reason?: 'muted' | 'unsupported' | 'cancelled' | 'error';
  showCompanionNote?: boolean;
}

export interface DirectMathSpeechRequest {
  left: number;
  operator: MathOperatorSymbol;
  right: number;
  endingPhrase?: PhraseClipKey;
  fallbackText: string;
}

export interface AudioPackStatus {
  hasStaticMp3Pack: boolean;
  isFullCorePack: boolean;
  installedClipsCount: number;
  installedCoreCount: number;
  expectedCoreClipsCount: number;
  speechSupported: boolean;
}

const CORE_EXPECTED_CLIPS: readonly string[] = [
  ...Array.from({ length: 21 }, (_, i) => String(i)),
  'tambah',
  'kurang',
  'kali',
  'bagi',
  'sama-dengan-berapa',
  'berapa-semuanya',
  'berapa-tersisa',
  'lala-sapa',
  'lala-temani',
  'lala-salah',
  'lala-benar',
  'lala-selesai',
];

const OPERATOR_CLIP_MAP: Record<MathOperatorSymbol, OperationClipKey> = {
  '+': 'tambah',
  '-': 'kurang',
  '×': 'kali',
  '÷': 'bagi',
};

const DEFAULT_LALA_FALLBACK_TEXT: Record<LalaVoiceKey, string> = {
  'lala-sapa': 'Hai! Aku Lala. Siap bermain hitung?',
  'lala-temani': 'Aku temani kamu. Yuk, hitung bersama!',
  'lala-salah': 'Tidak apa-apa. Yuk, kita periksa pelan-pelan!',
  'lala-benar': 'Hore, betul! Kamu dapat satu bintang!',
  'lala-selesai': 'Tos! Semua bintang sudah terkumpul!',
};

const HTML_AUDIO_FALLBACK_GAP_MS = 0;
const WEB_AUDIO_INTER_CLIP_GAP_SEC = 0.05;
const WEB_AUDIO_PRE_QUESTION_GAP_SEC = 0.08;
const SILENCE_AMPLITUDE_THRESHOLD = 0.008; // ~ -42 dB
const TRIM_PRE_PAD_SEC = 0.018;
const TRIM_POST_PAD_SEC = 0.032;
const SPEECH_RATE_NORMAL = 0.94;
const SPEECH_RATE_SLOW = 0.78;
const SPEECH_PITCH_CHILD_FRIENDLY = 1.12;
const SPEECH_PACE_STORAGE_KEY = 'petualangan-angka:lala-speech-pace';

interface ActiveWebAudioVoice {
  osc: OscillatorNode;
  gain: GainNode;
}

interface ActiveBufferVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export interface TrimBounds {
  trimStart: number;
  trimEnd: number;
  trimmedDuration: number;
}

interface DecodedClipEntry extends TrimBounds {
  buffer: AudioBuffer;
}

/**
 * Detects leading and trailing dead silence in decoded PCM audio so consecutive
 * spoken clips flow naturally without awkward baked-in TTS pauses.
 */
export function detectTrimBounds(
  channels: readonly Float32Array[],
  sampleRate: number,
  duration: number
): TrimBounds {
  if (channels.length === 0 || sampleRate <= 0 || duration <= 0) {
    return { trimStart: 0, trimEnd: Math.max(0, duration), trimmedDuration: Math.max(0, duration) };
  }

  const length = channels[0]?.length ?? 0;
  if (length === 0) {
    return { trimStart: 0, trimEnd: duration, trimmedDuration: duration };
  }

  let firstActive = -1;
  let lastActive = -1;

  for (let i = 0; i < length; i += 1) {
    let peak = 0;
    for (let c = 0; c < channels.length; c += 1) {
      const val = Math.abs(channels[c][i] ?? 0);
      if (val > peak) peak = val;
    }
    if (peak > SILENCE_AMPLITUDE_THRESHOLD) {
      firstActive = i;
      break;
    }
  }

  if (firstActive === -1) {
    return { trimStart: 0, trimEnd: duration, trimmedDuration: duration };
  }

  for (let i = length - 1; i >= firstActive; i -= 1) {
    let peak = 0;
    for (let c = 0; c < channels.length; c += 1) {
      const val = Math.abs(channels[c][i] ?? 0);
      if (val > peak) peak = val;
    }
    if (peak > SILENCE_AMPLITUDE_THRESHOLD) {
      lastActive = i;
      break;
    }
  }

  const trimStart = Math.max(0, firstActive / sampleRate - TRIM_PRE_PAD_SEC);
  const trimEnd = Math.min(duration, (lastActive + 1) / sampleRate + TRIM_POST_PAD_SEC);
  const trimmedDuration = trimEnd - trimStart;

  if (trimmedDuration < 0.05) {
    return { trimStart: 0, trimEnd: duration, trimmedDuration: duration };
  }

  return { trimStart, trimEnd, trimmedDuration };
}

function getInterClipGapSec(nextClipId: string): number {
  if (
    nextClipId === 'sama-dengan-berapa' ||
    nextClipId === 'berapa-semuanya' ||
    nextClipId === 'berapa-tersisa'
  ) {
    return WEB_AUDIO_PRE_QUESTION_GAP_SEC;
  }
  return WEB_AUDIO_INTER_CLIP_GAP_SEC;
}

function isAudioContentType(contentType: string | null): boolean {
  if (!contentType) return true;
  const lower = contentType.toLowerCase();
  if (lower.includes('text/html') || lower.includes('application/xhtml')) {
    return false;
  }
  return (
    lower.startsWith('audio/') ||
    lower.includes('mpeg') ||
    lower.includes('mp3') ||
    lower.includes('octet-stream')
  );
}

/** Normalize Indonesian math symbols so Web Speech API reads equations naturally */
export function formatSpokenIndonesianMath(rawText: string): string {
  return rawText
    .replace(/\s*\+\s*/g, ' tambah ')
    .replace(/\s*[−-]\s*/g, ' kurang ')
    .replace(/\s*[×x]\s*/g, ' dikali ')
    .replace(/\s*÷\s*/g, ' dibagi ')
    .replace(/\s*=\s*/g, ' sama dengan ')
    .replace(/\?/g, ' berapa ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getClipUrl(clipId: string): string {
  return `${LALA_AUDIO_BASE_PATH}/${clipId}.mp3`;
}

export function buildDirectMathClipSequence(
  left: number,
  operator: MathOperatorSymbol,
  right: number,
  endingPhrase: PhraseClipKey = 'sama-dengan-berapa'
): string[] | null {
  if (
    !Number.isInteger(left) ||
    !Number.isInteger(right) ||
    left < 0 ||
    left > MAX_SUPPORTED_NUMBER_CLIP ||
    right < 0 ||
    right > MAX_SUPPORTED_NUMBER_CLIP
  ) {
    return null;
  }

  const opClip = OPERATOR_CLIP_MAP[operator];
  return [String(left), opClip, String(right), endingPhrase];
}

class LocalAudioManager {
  private enabled = true;
  private audioCtx: AudioContext | null = null;
  private activeWebAudioVoices = new Set<ActiveWebAudioVoice>();
  private activeBufferVoices = new Set<ActiveBufferVoice>();

  private decodedClipCache = new Map<string, DecodedClipEntry>();
  private decodedClipInFlight = new Map<string, Promise<DecodedClipEntry | null>>();

  private currentHtmlAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private sequenceGapTimer: number | null = null;
  private sequenceGapResolve: (() => void) | null = null;
  private bufferSequenceTimer: number | null = null;
  private bufferSequenceResolve: ((completed: boolean) => void) | null = null;
  private delayedVoiceTimer: number | null = null;
  private delayedVoiceResolve: (() => void) | null = null;
  private speechWatchdogTimer: number | null = null;
  private playbackToken = 0;
  private activeOnEnd: (() => void) | null = null;

  private clipAvailabilityCache = new Map<string, boolean>();
  private clipProbeInFlight = new Map<string, Promise<boolean>>();

  private cachedIndonesianVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerAttached = false;
  private lastAnswerPopAt = 0;
  private speechPace: LalaSpeechPace = this.loadInitialSpeechPace();

  private loadInitialSpeechPace(): LalaSpeechPace {
    if (typeof window === 'undefined') return 'normal';
    try {
      const saved = window.localStorage.getItem(SPEECH_PACE_STORAGE_KEY);
      return saved === 'slow' ? 'slow' : 'normal';
    } catch {
      return 'normal';
    }
  }

  public getSpeechPace(): LalaSpeechPace {
    return this.speechPace;
  }

  public setSpeechPace(pace: LalaSpeechPace): void {
    this.speechPace = pace;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SPEECH_PACE_STORAGE_KEY, pace);
      } catch {
        // Ignore private-mode storage restrictions
      }
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /** Reports whether static MP3 clips in public/audio/lala/ are installed or Web Speech fallback is active */
  public getAudioPackStatus(): AudioPackStatus {
    const bundled = this.getBundledClipsSet();
    const installedClipsCount = bundled ? bundled.size : 0;
    const installedCoreCount = bundled
      ? CORE_EXPECTED_CLIPS.filter((clip) => bundled.has(clip)).length
      : 0;

    return {
      hasStaticMp3Pack: installedClipsCount > 0,
      isFullCorePack: installedCoreCount >= CORE_EXPECTED_CLIPS.length,
      installedClipsCount,
      installedCoreCount,
      expectedCoreClipsCount: CORE_EXPECTED_CLIPS.length,
      speechSupported: isSpeechSynthesisSupported(),
    };
  }

  /** Stops all static MP3 clips, Web Speech utterances, and active Web Audio effects immediately */
  public stopAll(): void {
    this.stopVoicePlayback();
    this.stopWebAudioEffects();
  }

  /** Stops static MP3 sequences and Web Speech playback without cutting short UI clicks if not needed */
  public stopVoicePlayback(): void {
    this.playbackToken += 1;

    if (this.sequenceGapTimer !== null) {
      window.clearTimeout(this.sequenceGapTimer);
      this.sequenceGapTimer = null;
    }
    if (this.sequenceGapResolve) {
      const resolveGap = this.sequenceGapResolve;
      this.sequenceGapResolve = null;
      resolveGap();
    }

    if (this.bufferSequenceTimer !== null) {
      window.clearTimeout(this.bufferSequenceTimer);
      this.bufferSequenceTimer = null;
    }
    if (this.bufferSequenceResolve) {
      const resolveBufferSeq = this.bufferSequenceResolve;
      this.bufferSequenceResolve = null;
      resolveBufferSeq(false);
    }
    this.stopActiveBufferVoices();

    if (this.delayedVoiceTimer !== null) {
      window.clearTimeout(this.delayedVoiceTimer);
      this.delayedVoiceTimer = null;
    }
    if (this.delayedVoiceResolve) {
      const resolveDelay = this.delayedVoiceResolve;
      this.delayedVoiceResolve = null;
      resolveDelay();
    }

    if (this.speechWatchdogTimer !== null) {
      window.clearTimeout(this.speechWatchdogTimer);
      this.speechWatchdogTimer = null;
    }

    if (this.currentHtmlAudio) {
      try {
        this.currentHtmlAudio.onended = null;
        this.currentHtmlAudio.onerror = null;
        this.currentHtmlAudio.pause();
        this.currentHtmlAudio.currentTime = 0;
      } catch {
        // Ignore browser media cleanup errors
      }
      this.currentHtmlAudio = null;
    }

    this.currentUtterance = null;

    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }

    ambientSoundscape.setDucked(false);
    lalaSoundtrack.setDucked(false);

    if (this.activeOnEnd) {
      const endCb = this.activeOnEnd;
      this.activeOnEnd = null;
      endCb();
    }
  }

  private stopActiveBufferVoices(): void {
    if (this.activeBufferVoices.size === 0) return;

    const now = this.audioCtx?.currentTime ?? 0;
    for (const voice of this.activeBufferVoices) {
      try {
        voice.source.onended = null;
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(0.0001, now);
        voice.gain.disconnect();
        voice.source.stop();
      } catch {
        // Ignore already-stopped or unstarted buffer sources; gain is already disconnected
      }
    }
    this.activeBufferVoices.clear();
  }

  private stopWebAudioEffects(): void {
    const ctx = this.audioCtx;
    if (!ctx || this.activeWebAudioVoices.size === 0) return;

    const now = ctx.currentTime;
    for (const voice of this.activeWebAudioVoices) {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(0.0001, now);
        voice.gain.disconnect();
        voice.osc.stop(now);
      } catch {
        // Ignore already-stopped or unstarted oscillators; gain is already disconnected
      }
    }
    this.activeWebAudioVoices.clear();
  }

  // ---------------------------------------------------------------------------
  // 1. STATIC MP3 CLIP PLAYER (public/audio/lala/*.mp3)
  // ---------------------------------------------------------------------------

  private getBundledClipsSet(): Set<string> | null {
    if (!Array.isArray(LALA_AUDIO_CLIPS)) {
      return null;
    }
    return new Set(LALA_AUDIO_CLIPS);
  }

  private async isClipAvailable(clipId: string): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    const cached = this.clipAvailabilityCache.get(clipId);
    if (cached !== undefined) return cached;

    // When built/served via Vite, consult the exact list of MP3 files inside public/audio/lala/
    // so missing optional MP3 packs never trigger browser 404 console errors.
    const bundled = this.getBundledClipsSet();
    if (bundled !== null) {
      const exists = bundled.has(clipId);
      this.clipAvailabilityCache.set(clipId, exists);
      return exists;
    }

    const inFlight = this.clipProbeInFlight.get(clipId);
    if (inFlight) return inFlight;

    const probe = (async () => {
      try {
        const response = await fetch(getClipUrl(clipId), {
          method: 'HEAD',
          cache: 'no-cache',
        });
        const available =
          response.ok && isAudioContentType(response.headers.get('content-type'));
        this.clipAvailabilityCache.set(clipId, available);
        return available;
      } catch {
        this.clipAvailabilityCache.set(clipId, false);
        return false;
      } finally {
        this.clipProbeInFlight.delete(clipId);
      }
    })();

    this.clipProbeInFlight.set(clipId, probe);
    return probe;
  }

  /**
   * Checks whether every clip in a sequence exists before starting playback,
   * prioritizing shared operation/phrase clips first so missing packs short-circuit cleanly.
   */
  private async areAllClipsAvailable(clipIds: string[]): Promise<boolean> {
    if (clipIds.length === 0) return false;

    const uniqueIds = Array.from(new Set(clipIds));
    // Probe non-numeric shared clips first (e.g., tambah.mp3) so missing packs fail fast
    uniqueIds.sort((a, b) => {
      const aIsNum = /^\d+$/.test(a) ? 1 : 0;
      const bIsNum = /^\d+$/.test(b) ? 1 : 0;
      return aIsNum - bIsNum;
    });

    for (const id of uniqueIds) {
      const ok = await this.isClipAvailable(id);
      if (!ok) return false;
    }
    return true;
  }

  private async loadDecodedClip(
    clipId: string,
    ctx: AudioContext
  ): Promise<DecodedClipEntry | null> {
    const cached = this.decodedClipCache.get(clipId);
    if (cached) return cached;

    const inFlight = this.decodedClipInFlight.get(clipId);
    if (inFlight) return inFlight;

    const loader = (async (): Promise<DecodedClipEntry | null> => {
      try {
        const response = await fetch(getClipUrl(clipId), { cache: 'force-cache' });
        if (!response.ok || !isAudioContentType(response.headers.get('content-type'))) {
          this.clipAvailabilityCache.set(clipId, false);
          return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const channels: Float32Array[] = [];
        for (let c = 0; c < buffer.numberOfChannels; c += 1) {
          channels.push(buffer.getChannelData(c));
        }
        const bounds = detectTrimBounds(channels, buffer.sampleRate, buffer.duration);
        const entry: DecodedClipEntry = { buffer, ...bounds };
        this.decodedClipCache.set(clipId, entry);
        return entry;
      } catch {
        return null;
      } finally {
        this.decodedClipInFlight.delete(clipId);
      }
    })();

    this.decodedClipInFlight.set(clipId, loader);
    return loader;
  }

  private async playMp3SequenceViaWebAudio(
    clipIds: string[],
    token: number,
    callbacks?: SpeakCallbacks
  ): Promise<boolean> {
    const ctx = this.getAudioContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state !== 'running' || token !== this.playbackToken || !this.enabled) {
      return false;
    }

    const uniqueIds = Array.from(new Set(clipIds));
    const decodedUnique = await Promise.all(
      uniqueIds.map((id) => this.loadDecodedClip(id, ctx))
    );

    if (token !== this.playbackToken || !this.enabled) {
      return false;
    }

    const entryMap = new Map<string, DecodedClipEntry>();
    for (let i = 0; i < uniqueIds.length; i += 1) {
      const entry = decodedUnique[i];
      if (!entry) return false;
      entryMap.set(uniqueIds[i], entry);
    }

    const entries = clipIds.map((id) => entryMap.get(id)!);
    ambientSoundscape.setDucked(true);
    lalaSoundtrack.setDucked(true);
    callbacks?.onStart?.('mp3');

    const startTime = ctx.currentTime + 0.015;
    let cursor = startTime;
    let lastSource: AudioBufferSourceNode | null = null;

    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = entry.buffer;

      const dur = entry.trimmedDuration;
      const fadeIn = Math.min(0.008, dur * 0.25);
      const fadeOut = Math.min(0.015, dur * 0.25);
      const sustainEnd = Math.max(cursor + fadeIn, cursor + dur - fadeOut);

      gain.gain.setValueAtTime(0.0001, cursor);
      gain.gain.linearRampToValueAtTime(1.0, cursor + fadeIn);
      gain.gain.setValueAtTime(1.0, sustainEnd);
      gain.gain.linearRampToValueAtTime(0.0001, cursor + dur);

      source.connect(gain);
      gain.connect(ctx.destination);

      const voice: ActiveBufferVoice = { source, gain };
      this.activeBufferVoices.add(voice);

      const isLast = i === entries.length - 1;
      source.onended = () => {
        this.activeBufferVoices.delete(voice);
        try {
          gain.disconnect();
        } catch {
          // Ignore already disconnected gain
        }
        if (isLast && this.bufferSequenceResolve) {
          if (this.bufferSequenceTimer !== null) {
            window.clearTimeout(this.bufferSequenceTimer);
            this.bufferSequenceTimer = null;
          }
          const resolveDone = this.bufferSequenceResolve;
          this.bufferSequenceResolve = null;
          resolveDone(true);
        }
      };

      source.start(cursor, entry.trimStart, dur);
      lastSource = source;

      cursor += dur;
      if (!isLast) {
        cursor += getInterClipGapSec(clipIds[i + 1]);
      }
    }

    if (!lastSource) return false;

    const totalScheduledSec = Math.max(0.1, cursor - startTime);
    const completed = await new Promise<boolean>((resolve) => {
      this.bufferSequenceResolve = resolve;
      this.bufferSequenceTimer = window.setTimeout(() => {
        this.bufferSequenceTimer = null;
        if (this.bufferSequenceResolve === resolve) {
          this.bufferSequenceResolve = null;
          resolve(true);
        }
      }, Math.ceil((totalScheduledSec + 0.6) * 1000));
    });

    if (!completed || token !== this.playbackToken || !this.enabled) {
      return false;
    }

    ambientSoundscape.setDucked(false);
    lalaSoundtrack.setDucked(false);
    const endCb = this.activeOnEnd;
    this.activeOnEnd = null;
    endCb?.();
    return true;
  }

  private playSingleMp3Clip(
    clipId: string,
    token: number,
    preloaded?: HTMLAudioElement
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (token !== this.playbackToken || !this.enabled || typeof Audio === 'undefined') {
        resolve(false);
        return;
      }

      const audio = preloaded ?? new Audio(getClipUrl(clipId));
      audio.preload = 'auto';
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if not yet seekable
      }
      this.currentHtmlAudio = audio;

      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.currentHtmlAudio === audio) {
          this.currentHtmlAudio = null;
        }
        resolve(ok);
      };

      audio.onended = () => finish(true);
      audio.onerror = () => {
        this.clipAvailabilityCache.set(clipId, false);
        finish(false);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          finish(false);
        });
      }
    });
  }

  private async playMp3SequenceViaHtmlAudio(
    clipIds: string[],
    token: number,
    callbacks?: SpeakCallbacks
  ): Promise<boolean> {
    // Preload all clips in the sequence upfront for seamless chaining
    const preloadedClips =
      typeof Audio !== 'undefined'
        ? clipIds.map((id) => {
            const el = new Audio(getClipUrl(id));
            el.preload = 'auto';
            return el;
          })
        : [];

    ambientSoundscape.setDucked(true);
    lalaSoundtrack.setDucked(true);
    callbacks?.onStart?.('mp3');

    for (let i = 0; i < clipIds.length; i += 1) {
      if (token !== this.playbackToken || !this.enabled) {
        return false;
      }

      const played = await this.playSingleMp3Clip(clipIds[i], token, preloadedClips[i]);
      if (!played || token !== this.playbackToken || !this.enabled) {
        return false;
      }

      if (i < clipIds.length - 1 && HTML_AUDIO_FALLBACK_GAP_MS > 0) {
        await new Promise<void>((resolve) => {
          this.sequenceGapResolve = resolve;
          this.sequenceGapTimer = window.setTimeout(() => {
            this.sequenceGapTimer = null;
            this.sequenceGapResolve = null;
            resolve();
          }, HTML_AUDIO_FALLBACK_GAP_MS);
        });
      }
    }

    if (token === this.playbackToken) {
      ambientSoundscape.setDucked(false);
      lalaSoundtrack.setDucked(false);
      const endCb = this.activeOnEnd;
      this.activeOnEnd = null;
      endCb?.();
    }
    return true;
  }

  private async playMp3Sequence(
    clipIds: string[],
    token: number,
    callbacks?: SpeakCallbacks
  ): Promise<boolean> {
    const allAvailable = await this.areAllClipsAvailable(clipIds);
    if (!allAvailable || token !== this.playbackToken || !this.enabled) {
      return false;
    }

    // Prefer sample-accurate Web Audio playback with automatic silence trimming
    // so consecutive words flow naturally without baked-in TTS gaps.
    const playedWebAudio = await this.playMp3SequenceViaWebAudio(clipIds, token, callbacks);
    if (playedWebAudio || token !== this.playbackToken || !this.enabled) {
      return playedWebAudio;
    }

    return this.playMp3SequenceViaHtmlAudio(clipIds, token, callbacks);
  }

  // ---------------------------------------------------------------------------
  // 2. WEB SPEECH API FALLBACK (id-ID, rate 0.9, pitch 1.08)
  // ---------------------------------------------------------------------------

  private resolveBestIndonesianVoice(): SpeechSynthesisVoice | null {
    if (!isSpeechSynthesisSupported()) return null;

    const pick = (): SpeechSynthesisVoice | null => {
      try {
        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return null;

        const exactId = voices.filter(
          (v) => v.lang.toLowerCase().replace('_', '-') === 'id-id'
        );
        const prefixId = voices.filter((v) => v.lang.toLowerCase().startsWith('id'));
        const pool = exactId.length > 0 ? exactId : prefixId;
        if (pool.length === 0) return null;

        const ranked = [...pool].sort((a, b) => {
          const score = (v: SpeechSynthesisVoice) => {
            let pts = 0;
            if (v.lang.toLowerCase().replace('_', '-') === 'id-id') pts += 4;
            if (/gadis|damayanti|putri|siti|female|google bahasa indonesia/i.test(v.name)) pts += 4;
            if (/natural|neural|google|ardi|andika/i.test(v.name)) pts += 3;
            if (v.localService) pts += 2;
            if (v.default) pts += 1;
            return pts;
          };
          return score(b) - score(a);
        });

        this.cachedIndonesianVoice = ranked[0] ?? null;
        return this.cachedIndonesianVoice;
      } catch {
        return null;
      }
    };

    if (
      !this.voicesListenerAttached &&
      typeof window.speechSynthesis.addEventListener === 'function'
    ) {
      this.voicesListenerAttached = true;
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        pick();
      });
    }

    return this.cachedIndonesianVoice ?? pick();
  }

  private speakViaWebSpeech(
    rawText: string,
    token: number,
    callbacks?: SpeakCallbacks,
    showCompanionNote = false,
    paceOverride?: LalaSpeechPace
  ): SpeakPlaybackResult {
    if (!this.enabled) {
      return { started: false, source: 'none', reason: 'muted' };
    }

    if (token !== this.playbackToken) {
      return { started: false, source: 'none', reason: 'cancelled' };
    }

    if (!isSpeechSynthesisSupported()) {
      const endCb = this.activeOnEnd;
      this.activeOnEnd = null;
      endCb?.();
      return {
        started: false,
        source: 'none',
        reason: 'unsupported',
        showCompanionNote,
      };
    }

    try {
      const spoken = formatSpokenIndonesianMath(rawText);
      const utterance = new SpeechSynthesisUtterance(spoken);
      const effectivePace = paceOverride ?? this.speechPace;
      utterance.lang = 'id-ID';
      utterance.rate = effectivePace === 'slow' ? SPEECH_RATE_SLOW : SPEECH_RATE_NORMAL;
      utterance.pitch = SPEECH_PITCH_CHILD_FRIENDLY;
      utterance.volume = 1;

      const voice = this.resolveBestIndonesianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      // Hold a strong reference so Chrome/Safari does not garbage-collect mid-speech
      this.currentUtterance = utterance;

      let startedNotified = false;
      const notifyStart = () => {
        if (startedNotified || token !== this.playbackToken) return;
        startedNotified = true;
        ambientSoundscape.setDucked(true);
        lalaSoundtrack.setDucked(true);
        callbacks?.onStart?.('speech');
      };

      let finished = false;
      const handleDone = () => {
        if (finished) return;
        finished = true;
        if (this.speechWatchdogTimer !== null) {
          window.clearTimeout(this.speechWatchdogTimer);
          this.speechWatchdogTimer = null;
        }
        if (this.currentUtterance === utterance) {
          this.currentUtterance = null;
        }
        if (token === this.playbackToken) {
          ambientSoundscape.setDucked(false);
          lalaSoundtrack.setDucked(false);
          const endCb = this.activeOnEnd;
          this.activeOnEnd = null;
          endCb?.();
        }
      };

      utterance.onstart = notifyStart;
      utterance.onend = handleDone;
      utterance.onerror = handleDone;

      // Cancel any residual browser speech queue right before enqueueing to guarantee zero overlap
      window.speechSynthesis.cancel();
      notifyStart();
      window.speechSynthesis.speak(utterance);

      // Safety watchdog in case a browser never fires onend/onerror
      const maxDurationMs = Math.max(8500, spoken.length * 160);
      this.speechWatchdogTimer = window.setTimeout(() => {
        this.speechWatchdogTimer = null;
        handleDone();
      }, maxDurationMs);

      return {
        started: true,
        source: 'speech',
        showCompanionNote,
      };
    } catch {
      this.currentUtterance = null;
      const endCb = this.activeOnEnd;
      this.activeOnEnd = null;
      endCb?.();
      return {
        started: false,
        source: 'none',
        reason: 'error',
        showCompanionNote,
      };
    }
  }

  // ---------------------------------------------------------------------------
  // PUBLIC HIGH-LEVEL VOICE METHODS
  // ---------------------------------------------------------------------------

  /**
   * Reads a direct calculation question (e.g., 2 + 1 = ?):
   * 1. Tries static MP3 sequence: [left, op, right, sama-dengan-berapa]
   * 2. Seamlessly falls back to Indonesian Web Speech API if any MP3 is unavailable
   */
  public async speakDirectMathQuestion(
    request: DirectMathSpeechRequest,
    callbacks?: SpeakCallbacks
  ): Promise<SpeakPlaybackResult> {
    if (!this.enabled) {
      this.stopVoicePlayback();
      return { started: false, source: 'none', reason: 'muted' };
    }

    this.stopVoicePlayback();
    const token = this.playbackToken;
    this.activeOnEnd = callbacks?.onEnd ?? null;

    const clipIds = buildDirectMathClipSequence(
      request.left,
      request.operator,
      request.right,
      request.endingPhrase ?? 'sama-dengan-berapa'
    );

    if (clipIds) {
      const playedMp3 = await this.playMp3Sequence(clipIds, token, callbacks);
      if (playedMp3) {
        return { started: true, source: 'mp3', showCompanionNote: false };
      }
      if (token !== this.playbackToken || !this.enabled) {
        return { started: false, source: 'none', reason: 'cancelled' };
      }
    }

    return this.speakViaWebSpeech(request.fallbackText, token, callbacks, false);
  }

  /**
   * Reads dynamic story questions or missing-number questions via Indonesian Web Speech API,
   * flagging showCompanionNote = true so UI shows the gentle companion reading note.
   */
  public async speakStoryOrMissingQuestion(
    text: string,
    callbacks?: SpeakCallbacks
  ): Promise<SpeakPlaybackResult> {
    if (!this.enabled) {
      this.stopVoicePlayback();
      return { started: false, source: 'none', reason: 'muted' };
    }

    this.stopVoicePlayback();
    const token = this.playbackToken;
    this.activeOnEnd = callbacks?.onEnd ?? null;

    return this.speakViaWebSpeech(text, token, callbacks, true);
  }

  /**
   * Unified 'Lala Berbicara' reader for all quiz pages:
   * - In 'slow' pace or story/emoji/missing-number questions, speaks directly via
   *   child-friendly Indonesian Web Speech synthesis at a calm, clear tempo.
   * - In 'normal' pace with a direct equation, tries static MP3 clips first and
   *   falls back seamlessly to Web Speech synthesis.
   */
  public async speakLalaQuestion(
    spokenText: string,
    options?: {
      directMath?: DirectMathSpeechRequest;
      pace?: LalaSpeechPace;
      callbacks?: SpeakCallbacks;
    }
  ): Promise<SpeakPlaybackResult> {
    if (!this.enabled) {
      this.stopVoicePlayback();
      return { started: false, source: 'none', reason: 'muted' };
    }

    const pace = options?.pace ?? this.speechPace;

    this.stopVoicePlayback();
    const token = this.playbackToken;
    this.activeOnEnd = options?.callbacks?.onEnd ?? null;

    if (options?.directMath && pace === 'normal') {
      const clipIds = buildDirectMathClipSequence(
        options.directMath.left,
        options.directMath.operator,
        options.directMath.right,
        options.directMath.endingPhrase ?? 'sama-dengan-berapa'
      );
      if (clipIds) {
        const playedMp3 = await this.playMp3Sequence(clipIds, token, options.callbacks);
        if (playedMp3) {
          return { started: true, source: 'mp3', showCompanionNote: false };
        }
        if (token !== this.playbackToken || !this.enabled) {
          return { started: false, source: 'none', reason: 'cancelled' };
        }
      }
    }

    return this.speakViaWebSpeech(spokenText, token, options?.callbacks, false, pace);
  }

  /**
   * Reads an open-ended exploration statement (e.g. "3 dikali 4 sama dengan 12")
   * via Indonesian Web Speech API, honoring mute state and cancelling prior voice playback.
   */
  public async speakExplorationEquation(
    text: string,
    callbacks?: SpeakCallbacks
  ): Promise<SpeakPlaybackResult> {
    if (!this.enabled) {
      this.stopVoicePlayback();
      return { started: false, source: 'none', reason: 'muted' };
    }

    this.stopVoicePlayback();
    const token = this.playbackToken;
    this.activeOnEnd = callbacks?.onEnd ?? null;

    return this.speakViaWebSpeech(text, token, callbacks, false);
  }

  /**
   * Plays one of Lala's voice lines (lala-sapa, lala-temani, lala-salah, lala-benar, lala-selesai).
   * Tries public/audio/lala/<key>.mp3 first; falls back to Web Speech API if allowSpeechFallback is true.
   */
  public async playLalaVoice(
    key: LalaVoiceKey,
    options?: {
      fallbackText?: string;
      allowSpeechFallback?: boolean;
      delayMs?: number;
      callbacks?: SpeakCallbacks;
    }
  ): Promise<SpeakPlaybackResult> {
    if (!this.enabled) {
      return { started: false, source: 'none', reason: 'muted' };
    }

    const allowSpeechFallback = options?.allowSpeechFallback ?? true;
    const delayMs = options?.delayMs ?? 0;

    if (delayMs > 0) {
      if (this.delayedVoiceTimer !== null) {
        window.clearTimeout(this.delayedVoiceTimer);
        this.delayedVoiceTimer = null;
      }
      if (this.delayedVoiceResolve) {
        const prevResolve = this.delayedVoiceResolve;
        this.delayedVoiceResolve = null;
        prevResolve();
      }
      const scheduledToken = this.playbackToken;
      await new Promise<void>((resolve) => {
        this.delayedVoiceResolve = resolve;
        this.delayedVoiceTimer = window.setTimeout(() => {
          this.delayedVoiceTimer = null;
          this.delayedVoiceResolve = null;
          resolve();
        }, delayMs);
      });
      if (!this.enabled || scheduledToken !== this.playbackToken) {
        return { started: false, source: 'none', reason: 'cancelled' };
      }
    }

    // If only MP3 is requested (e.g., automatic reaction after chime), probe first before interrupting
    if (!allowSpeechFallback) {
      const hasClip = await this.isClipAvailable(key);
      if (!hasClip || !this.enabled) {
        return { started: false, source: 'none', reason: 'unsupported' };
      }
    }

    this.stopVoicePlayback();
    const token = this.playbackToken;
    this.activeOnEnd = options?.callbacks?.onEnd ?? null;

    const playedMp3 = await this.playMp3Sequence([key], token, options?.callbacks);
    if (playedMp3) {
      return { started: true, source: 'mp3', showCompanionNote: false };
    }

    if (!allowSpeechFallback || token !== this.playbackToken || !this.enabled) {
      return { started: false, source: 'none', reason: 'cancelled' };
    }

    const text = options?.fallbackText ?? DEFAULT_LALA_FALLBACK_TEXT[key];
    return this.speakViaWebSpeech(text, token, options?.callbacks, false);
  }

  /**
   * Plays a phrase clip sequence if available (e.g. ['berapa-semuanya'] or ['berapa-tersisa'])
   */
  public async playPhraseClipIfAvailable(phrase: PhraseClipKey): Promise<boolean> {
    if (!this.enabled) return false;
    const hasClip = await this.isClipAvailable(phrase);
    if (!hasClip || !this.enabled) return false;

    this.stopVoicePlayback();
    const token = this.playbackToken;
    return this.playMp3Sequence([phrase], token);
  }

  // ---------------------------------------------------------------------------
  // 3. CHEERFUL WEB AUDIO API SOUND EFFECTS (100% SYNTHETIC, CHILD-FRIENDLY)
  // ---------------------------------------------------------------------------

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private scheduleTone(
    ctx: AudioContext,
    frequency: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
    endFrequency?: number,
    attackSec = 0.016
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const safeAttack = Math.min(attackSec, duration * 0.45);

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + safeAttack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    const entry: ActiveWebAudioVoice = { osc, gain };
    this.activeWebAudioVoices.add(entry);
    osc.onended = () => {
      this.activeWebAudioVoices.delete(entry);
    };

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  /** Returns a tiny delay (in seconds) if an answer pop just fired so chimes follow cleanly */
  private getPostPopLeadOffsetSec(): number {
    const elapsedMs = Date.now() - this.lastAnswerPopAt;
    if (elapsedMs >= 0 && elapsedMs < 55) {
      return (55 - elapsedMs) / 1000;
    }
    return 0;
  }

  /** Soft, rounded tactile blip/pop when pressing an answer choice button */
  public playAnswerPop(
    choiceIndex = 0,
    options?: { fromClickFallback?: boolean }
  ): void {
    if (!this.enabled) return;
    const nowMs = Date.now();
    if (options?.fromClickFallback && nowMs - this.lastAnswerPopAt < 220) {
      return;
    }
    this.lastAnswerPopAt = nowMs;

    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const basePitches = [420, 480, 540];
      const baseFreq = basePitches[Math.abs(choiceIndex) % basePitches.length];
      // Rounded bubble-pop sweep (warm, velvety, non-startling)
      this.scheduleTone(ctx, baseFreq, 0, 0.062, 0.085, 'sine', baseFreq * 1.48, 0.007);
      // Subtle airy overtone sparkle for crisp tactile satisfaction
      this.scheduleTone(ctx, baseFreq * 1.5, 0, 0.036, 0.02, 'triangle', baseFreq * 1.92, 0.006);
    } catch {
      // Optional Web Audio
    }
  }

  /** Soft marimba pop when clicking objects (Benda) or groups (Kali & Bagi) */
  public playItemClick(stepIndex = 0): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const pentatonic = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      const baseFreq = pentatonic[Math.abs(stepIndex) % pentatonic.length];
      this.scheduleTone(ctx, baseFreq, 0, 0.09, 0.085, 'triangle');
      this.scheduleTone(ctx, baseFreq * 2, 0, 0.045, 0.025, 'sine');
    } catch {
      // Optional Web Audio
    }
  }

  /** Playful gentle upward hop sound for Lala jumping on Garis Bilangan */
  public playNumberLineHop(direction: 1 | -1 = 1, stepIndex = 0): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const offset = (Math.abs(stepIndex) % 5) * 22;
      const startFreq = direction > 0 ? 330 + offset : 460 - offset * 0.5;
      const endFreq = direction > 0 ? startFreq * 1.48 : Math.max(220, startFreq * 0.78);
      this.scheduleTone(ctx, startFreq, 0, 0.11, 0.09, 'sine', endFreq);
      this.scheduleTone(ctx, startFreq * 1.5, 0.015, 0.07, 0.03, 'triangle', endFreq * 1.25);
    } catch {
      // Optional Web Audio
    }
  }

  /** Cheerful ascending triad chime when answering correctly */
  public playCorrectChime(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const lead = this.getPostPopLeadOffsetSec();
      this.scheduleTone(ctx, 523.25, lead + 0, 0.15, 0.11, 'triangle'); // C5
      this.scheduleTone(ctx, 659.25, lead + 0.085, 0.17, 0.11, 'triangle'); // E5
      this.scheduleTone(ctx, 783.99, lead + 0.17, 0.24, 0.12, 'sine'); // G5
      this.scheduleTone(ctx, 1046.5, lead + 0.25, 0.28, 0.08, 'sine'); // C6 soft sparkle
    } catch {
      // Optional Web Audio
    }
  }

  /** Soft, warm, non-harsh nudge when an answer is not quite right yet */
  public playGentleNudge(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const lead = this.getPostPopLeadOffsetSec();
      this.scheduleTone(ctx, 329.63, lead + 0, 0.12, 0.065, 'sine'); // E4
      this.scheduleTone(ctx, 293.66, lead + 0.08, 0.15, 0.055, 'sine'); // D4
    } catch {
      // Optional Web Audio
    }
  }

  /** Short gentle celebratory fanfare on the session complete screen */
  public playSessionCompleteFanfare(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      this.scheduleTone(ctx, 523.25, 0, 0.14, 0.11, 'triangle'); // C5
      this.scheduleTone(ctx, 659.25, 0.09, 0.14, 0.11, 'triangle'); // E5
      this.scheduleTone(ctx, 783.99, 0.18, 0.16, 0.12, 'triangle'); // G5
      this.scheduleTone(ctx, 987.77, 0.27, 0.14, 0.1, 'triangle'); // B5
      this.scheduleTone(ctx, 1046.5, 0.36, 0.45, 0.13, 'sine'); // C6
      this.scheduleTone(ctx, 523.25, 0.36, 0.42, 0.055, 'sine'); // Warm C5 harmony
    } catch {
      // Optional Web Audio
    }
  }

  /** Playful musical chime unique to each unlocked Star Map sticker (100% local Web Audio) */
  public playStickerChime(variant = 0): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const mode = Math.abs(variant) % 3;
      if (mode === 0) {
        // Kebun Apel: warm marimba bounce
        this.scheduleTone(ctx, 523.25, 0, 0.11, 0.1, 'triangle'); // C5
        this.scheduleTone(ctx, 659.25, 0.075, 0.12, 0.1, 'triangle'); // E5
        this.scheduleTone(ctx, 783.99, 0.15, 0.18, 0.11, 'sine'); // G5
        this.scheduleTone(ctx, 1046.5, 0.22, 0.2, 0.075, 'sine'); // C6
      } else if (mode === 1) {
        // Hutan Ceria: airy forest xylophone trill
        this.scheduleTone(ctx, 587.33, 0, 0.1, 0.095, 'sine'); // D5
        this.scheduleTone(ctx, 739.99, 0.07, 0.11, 0.1, 'triangle'); // F#5
        this.scheduleTone(ctx, 880.0, 0.14, 0.13, 0.105, 'sine'); // A5
        this.scheduleTone(ctx, 1174.66, 0.21, 0.22, 0.08, 'sine'); // D6
      } else {
        // Taman Bintang: magical music-box sparkle arpeggio
        this.scheduleTone(ctx, 659.25, 0, 0.12, 0.09, 'sine'); // E5
        this.scheduleTone(ctx, 783.99, 0.065, 0.12, 0.095, 'sine'); // G5
        this.scheduleTone(ctx, 987.77, 0.13, 0.14, 0.1, 'triangle'); // B5
        this.scheduleTone(ctx, 1318.51, 0.2, 0.28, 0.085, 'sine'); // E6
      }
    } catch {
      // Optional Web Audio
    }
  }

  /** Tiny friendly wood-tap when a child taps a still-locked sticker */
  public playLockedStickerTap(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      this.scheduleTone(ctx, 392.0, 0, 0.07, 0.06, 'sine'); // G4
      this.scheduleTone(ctx, 329.63, 0.055, 0.08, 0.05, 'sine'); // E4
    } catch {
      // Optional Web Audio
    }
  }

  /** Tactile soft peel-slap pop followed by bright sparkle chime when sticking a sticker into the album */
  public playStickerStick(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      // Soft suction/pop slap onto the paper
      this.scheduleTone(ctx, 260, 0, 0.065, 0.1, 'sine', 520);
      // Warm celebratory sparkle triad right on press impact
      this.scheduleTone(ctx, 587.33, 0.06, 0.12, 0.1, 'triangle'); // D5
      this.scheduleTone(ctx, 783.99, 0.12, 0.14, 0.105, 'triangle'); // G5
      this.scheduleTone(ctx, 1174.66, 0.18, 0.24, 0.085, 'sine'); // D6
    } catch {
      // Optional Web Audio
    }
  }

  /** Playful mini fireworks sparkle arpeggio when Lala levels up on the profile screen */
  public playLevelUpFireworks(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      // Soft upward whistle launch
      this.scheduleTone(ctx, 360, 0, 0.11, 0.055, 'sine', 760, 0.012);
      // Burst 1: bright major chord sparkle
      this.scheduleTone(ctx, 523.25, 0.11, 0.15, 0.1, 'triangle'); // C5
      this.scheduleTone(ctx, 659.25, 0.18, 0.15, 0.1, 'triangle'); // E5
      this.scheduleTone(ctx, 783.99, 0.25, 0.18, 0.105, 'triangle'); // G5
      this.scheduleTone(ctx, 1046.5, 0.33, 0.26, 0.11, 'sine'); // C6
      // Burst 2: high twinkling firework pops
      this.scheduleTone(ctx, 1318.51, 0.43, 0.22, 0.075, 'sine'); // E6
      this.scheduleTone(ctx, 1567.98, 0.51, 0.3, 0.07, 'sine'); // G6
      this.scheduleTone(ctx, 1046.5, 0.56, 0.34, 0.06, 'triangle'); // Warm C6 sustain
    } catch {
      // Optional Web Audio
    }
  }
}

export const audioManager = new LocalAudioManager();
