import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Bird,
  Check,
  Clock,
  Download,
  Lock,
  Moon,
  Music,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  SunDim,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  AMBIENT_SOUND_OPTIONS,
  AVATARS,
  MAX_NUMBER_OPTIONS,
  OPERATION_CATEGORIES,
  QUESTION_COUNT_OPTIONS,
  STAR_MAP_MILESTONES,
} from '../constants/avatars';
import { COLOR_THEME_OPTIONS } from '../constants/themes';
import { useProgress } from '../context/ProgressContext';
import {
  useTheme,
  type AdaptiveBrightnessMode,
  type ThemePreference,
} from '../context/ThemeContext';
import {
  exportStorageStateJson,
  parseAndValidateImportJson,
} from '../lib/storage';
import type { AmbientSoundMode, AvatarId, SoundtrackTempoMode } from '../types/app';
import { audioManager } from '../utils/audioManager';
import { SOUNDTRACK_THEME_PROFILES } from '../utils/lalaSoundtrack';
import { LearningLogPanel } from './LearningLogPanel';

interface ParentalGateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HOLD_DURATION_MS = 2000;
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function ParentalGateModal({ isOpen, onClose }: ParentalGateModalProps) {
  const {
    state,
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    selectAvatar,
    updateCompanionSettings,
    clearAllPendingSessions,
    clearLearningLog,
    resetAvatarProgress,
    importProgressState,
  } = useProgress();
  const {
    preference: themePreference,
    isNight,
    adaptiveBrightnessMode,
    lightReading,
    effectiveBrightnessPercent,
    setPreference: setThemePreference,
    setAdaptiveBrightnessMode,
  } = useTheme();

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0..1
  const [isHolding, setIsHolding] = useState(false);
  const [reachedFullHold, setReachedFullHold] = useState(false);

  const [confirmResetId, setConfirmResetId] = useState<AvatarId | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const holdStartRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const autoOpenTimerRef = useRef<number | null>(null);
  const reachedFullRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const audioStatus = useMemo(() => audioManager.getAudioPackStatus(), []);

  const clearHoldTimers = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (autoOpenTimerRef.current !== null) {
      window.clearTimeout(autoOpenTimerRef.current);
      autoOpenTimerRef.current = null;
    }
    holdStartRef.current = null;
  }, []);

  const resetGateState = useCallback(() => {
    clearHoldTimers();
    reachedFullRef.current = false;
    setIsUnlocked(false);
    setHoldProgress(0);
    setIsHolding(false);
    setReachedFullHold(false);
    setConfirmResetId(null);
    setBackupNotice(null);
  }, [clearHoldTimers]);

  // Reset modal internal state whenever opened/closed and lock background scroll
  useEffect(() => {
    if (!isOpen) {
      resetGateState();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      clearHoldTimers();
    };
  }, [isOpen, onClose, resetGateState, clearHoldTimers]);

  const unlockPanel = useCallback(() => {
    clearHoldTimers();
    reachedFullRef.current = false;
    setIsHolding(false);
    setHoldProgress(1);
    setIsUnlocked(true);
    audioManager.playItemClick(4);
  }, [clearHoldTimers]);

  const startHolding = useCallback(() => {
    if (isUnlocked || holdStartRef.current !== null) return;

    clearHoldTimers();
    reachedFullRef.current = false;
    setReachedFullHold(false);
    setIsHolding(true);
    setHoldProgress(0);
    holdStartRef.current = performance.now();

    const tick = (now: number) => {
      if (holdStartRef.current === null) return;
      const elapsed = now - holdStartRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(ratio);

      if (ratio >= 1) {
        rafRef.current = null;
        reachedFullRef.current = true;
        setReachedFullHold(true);
        // Gentle fallback auto-open if user keeps holding past 2 seconds
        autoOpenTimerRef.current = window.setTimeout(() => {
          unlockPanel();
        }, 380);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [isUnlocked, clearHoldTimers, unlockPanel]);

  const endHolding = useCallback(
    (cancelled = false) => {
      if (isUnlocked) return;

      if (!cancelled && reachedFullRef.current) {
        unlockPanel();
        return;
      }

      clearHoldTimers();
      reachedFullRef.current = false;
      setIsHolding(false);
      setReachedFullHold(false);
      setHoldProgress(0);
    },
    [isUnlocked, unlockPanel, clearHoldTimers]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Optional pointer capture
    }
    startHolding();
  };

  const handlePointerUp = () => {
    endHolding(false);
  };

  const handlePointerCancel = () => {
    endHolding(true);
  };

  const handleHoldKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      startHolding();
    }
  };

  const handleHoldKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      endHolding(false);
    }
  };

  const handleExportJson = () => {
    try {
      const jsonString = exportStorageStateJson(state);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const today = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `petualangan-angka-progres-${today}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setBackupNotice({
        type: 'success',
        text: 'File cadangan progres (JSON) berhasil diunduh ke perangkat ini.',
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'Gagal mengunduh file cadangan. Coba ulangi beberapa saat lagi.',
      });
    }
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setBackupNotice({
        type: 'error',
        text: 'Ukuran file terlalu besar. Pilih file cadangan JSON dari Petualangan Angka.',
      });
      return;
    }

    try {
      const rawText = await file.text();
      const validation = parseAndValidateImportJson(rawText);
      if (!validation.ok) {
        setBackupNotice({ type: 'error', text: validation.error });
        return;
      }

      importProgressState(validation.state);
      setConfirmResetId(null);
      setBackupNotice({
        type: 'success',
        text: 'Progres berhasil diimpor! Seluruh bintang, stiker, dan pengaturan telah diperbarui.',
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'File tidak dapat dibaca. Pastikan file cadangan berformat JSON yang valid.',
      });
    }
  };

  if (!isOpen) return null;

  const { companionSettings, pendingSessions } = activeProfile;
  const hasAnyPending =
    Boolean(pendingSessions['tambah-kurang']) || Boolean(pendingSessions['kali-bagi']);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - holdProgress);
  const remainingSeconds = Math.max(0, ((1 - holdProgress) * HOLD_DURATION_MS) / 1000);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="parental-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {!isUnlocked ? (
        /* STEP 1: PARENTAL GATE (HOLD 2 SECONDS) */
        <div className="w-full max-w-md rounded-[28px] border border-[#D7E2F0] bg-white p-6 text-center shadow-xl sm:p-7">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF4FF] text-[#3B66F5]">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>

          <h2
            id="parental-gate-title"
            className="mt-4 text-xl font-black leading-snug text-[#1E2B48] sm:text-2xl"
          >
            Area untuk orang tua dan pendamping.
          </h2>

          <p className="mt-2 text-sm font-semibold leading-relaxed text-[#5B6B84]">
            Tahan tombol selama 2 detik, lalu lepaskan.
          </p>

          {/* Circular Progress Ring + Hold Button */}
          <div className="mt-6 flex flex-col items-center gap-4">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <svg
                className="h-16 w-16 -rotate-90"
                viewBox="0 0 64 64"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#E2ECFC"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={reachedFullHold ? '#15803D' : '#3B66F5'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <span className="absolute text-xs font-black text-[#1E2B48] tabular-nums">
                {reachedFullHold
                  ? '✓'
                  : isHolding
                    ? `${remainingSeconds.toFixed(1)}d`
                    : '2d'}
              </span>
            </div>

            <button
              type="button"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                if (isHolding && !reachedFullRef.current) endHolding(true);
              }}
              onPointerCancel={handlePointerCancel}
              onKeyDown={handleHoldKeyDown}
              onKeyUp={handleHoldKeyUp}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Tahan 2 detik untuk membuka Pengaturan dan Kemajuan"
              className={`relative flex min-h-[56px] w-full items-center justify-center overflow-hidden rounded-2xl border-2 px-5 py-3.5 text-base font-extrabold transition-colors select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer ${
                reachedFullHold
                  ? 'border-[#15803D] bg-[#EFFAF3] text-[#15803D]'
                  : 'border-[#3B66F5] bg-[#EFF4FF] text-[#1E3A8A]'
              }`}
            >
              {/* Horizontal progress fill inside button */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 transition-none ${
                  reachedFullHold ? 'bg-[#86EFAC]/55' : 'bg-[#3B66F5]/22'
                }`}
                style={{ width: `${Math.round(holdProgress * 100)}%` }}
              />
              <span className="relative z-10">
                {reachedFullHold
                  ? '✓ Siap! Lepaskan sekarang'
                  : isHolding
                    ? 'Terus tahan...'
                    : 'Tahan 2 detik'}
              </span>
            </button>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-[#D7E2F0] bg-white px-5 py-2.5 text-sm font-extrabold text-[#475569] transition-colors hover:border-[#93B4F7] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
            >
              Kembali bermain
            </button>
          </div>
        </div>
      ) : (
        /* STEP 2: UNLOCKED PANEL PENGATURAN & KEMAJUAN */
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[#D7E2F0] bg-white shadow-2xl">
          {/* Sticky Modal Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E6EEF8] bg-[#F8FBFF] px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Area orang tua &amp; pendamping</span>
              </div>
              <h2
                id="parental-gate-title"
                className="mt-0.5 text-lg font-black text-[#1E2B48] sm:text-xl"
              >
                Pengaturan &amp; Kemajuan
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dan kembali bermain"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D7E2F0] bg-white text-[#475569] transition-colors hover:border-[#3B66F5] hover:text-[#1E2B48] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-6">
            {/* 1. PENGATURAN LATIHAN */}
            <section aria-labelledby="settings-section-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="settings-section-heading"
                  className="text-sm font-extrabold text-[#1E2B48] sm:text-base"
                >
                  Pengaturan Latihan ({activeAvatarMeta.emoji} {activeAvatarMeta.name})
                </h3>
                <span className="text-xs font-bold text-[#64748B]">
                  Berlaku pada sesi berikutnya
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 rounded-2xl border border-[#E2ECFC] bg-[#F8FBFF] p-4 sm:grid-cols-2">
                {/* Jumlah soal per sesi (3, 5, 8, 10) */}
                <div>
                  <span className="block text-xs font-extrabold text-[#1E2B48]">
                    Jumlah soal per sesi
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUESTION_COUNT_OPTIONS.map((count) => {
                      const active = companionSettings.questionsPerSession === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => updateCompanionSettings({ questionsPerSession: count })}
                          aria-pressed={active}
                          className={`min-h-[44px] min-w-[48px] rounded-xl px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors touch-manipulation cursor-pointer ${
                            active
                              ? 'bg-[#3B66F5] text-white shadow-xs'
                              : 'border border-[#D7E2F0] bg-white text-[#475569] hover:border-[#93B4F7] hover:text-[#1E2B48]'
                          }`}
                        >
                          {count}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Batas angka maksimal (10, 20, 50) */}
                <div>
                  <span className="block text-xs font-extrabold text-[#1E2B48]">
                    Batas angka maksimal
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {MAX_NUMBER_OPTIONS.map((limit) => {
                      const active = companionSettings.maxNumber === limit;
                      return (
                        <button
                          key={limit}
                          type="button"
                          onClick={() => updateCompanionSettings({ maxNumber: limit })}
                          aria-pressed={active}
                          className={`min-h-[44px] min-w-[50px] rounded-xl px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors touch-manipulation cursor-pointer ${
                            active
                              ? 'bg-[#3B66F5] text-white shadow-xs'
                              : 'border border-[#D7E2F0] bg-white text-[#475569] hover:border-[#93B4F7] hover:text-[#1E2B48]'
                          }`}
                        >
                          {limit}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Efek bunyi */}
                <div>
                  <span className="block text-xs font-extrabold text-[#1E2B48]">
                    Bunyi &amp; suara
                  </span>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateCompanionSettings({
                          soundEnabled: !companionSettings.soundEnabled,
                        })
                      }
                      aria-pressed={companionSettings.soundEnabled}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                        companionSettings.soundEnabled
                          ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D]'
                          : 'border-slate-200 bg-white text-[#64748B]'
                      }`}
                    >
                      {companionSettings.soundEnabled ? (
                        <>
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                          <span>Bunyi aktif</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                          <span>Bunyi mati</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Bacakan soal otomatis */}
                <div>
                  <span className="block text-xs font-extrabold text-[#1E2B48]">
                    Bacakan soal otomatis
                  </span>
                  <div className="mt-2 flex flex-col items-start gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateCompanionSettings({
                          autoReadQuestion: !companionSettings.autoReadQuestion,
                        })
                      }
                      aria-pressed={companionSettings.autoReadQuestion}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                        companionSettings.autoReadQuestion
                          ? 'border-[#93B4F7] bg-[#EFF4FF] text-[#1D4ED8]'
                          : 'border-slate-200 bg-white text-[#64748B]'
                      }`}
                    >
                      <AudioLines className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {companionSettings.autoReadQuestion
                          ? 'Otomatis aktif'
                          : 'Otomatis mati'}
                      </span>
                    </button>
                    {companionSettings.autoReadQuestion && !companionSettings.soundEnabled && (
                      <span className="text-[11px] font-semibold text-[#92400E]">
                        Aktifkan bunyi agar soal langsung terdengar.
                      </span>
                    )}
                  </div>
                </div>

                {/* Suara latar alam (tenang & otomatis mengecil saat Lala berbicara) */}
                <div className="sm:col-span-2 border-t border-[#E6EEF8] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="block text-xs font-extrabold text-[#1E2B48]">
                      Suara latar alam (saat belajar)
                    </span>
                    <span className="text-[11px] font-bold text-[#5B6B84]">
                      Otomatis mengecil saat Lala membacakan soal
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Pilih suara latar alam"
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {AMBIENT_SOUND_OPTIONS.map((opt) => {
                      const active =
                        (opt.id === 'off' &&
                          (!companionSettings.soundEnabled ||
                            companionSettings.ambientSound === 'off')) ||
                        (opt.id !== 'off' &&
                          companionSettings.soundEnabled &&
                          companionSettings.ambientSound === opt.id);
                      const Icon =
                        opt.id === 'birds' ? Bird : opt.id === 'stream' ? Waves : VolumeX;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const nextMode: AmbientSoundMode = opt.id;
                            if (nextMode !== 'off' && !companionSettings.soundEnabled) {
                              updateCompanionSettings({
                                soundEnabled: true,
                                ambientSound: nextMode,
                              });
                            } else {
                              updateCompanionSettings({ ambientSound: nextMode });
                            }
                          }}
                          aria-pressed={active}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                            active
                              ? opt.id === 'off'
                                ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-2xs'
                                : 'border-[#15803D] bg-[#15803D] text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-[#1E2B48] hover:border-[#93B4F7]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {companionSettings.soundEnabled && companionSettings.ambientSound !== 'off' && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="parental-ambient-volume"
                        className="text-[11px] font-bold text-[#5B6B84]"
                      >
                        Volume suara latar
                      </label>
                      <input
                        id="parental-ambient-volume"
                        type="range"
                        min={0.1}
                        max={0.8}
                        step={0.05}
                        value={companionSettings.ambientVolume}
                        onChange={(e) =>
                          updateCompanionSettings({ ambientVolume: Number(e.target.value) })
                        }
                        className="h-2 w-40 cursor-pointer accent-[#15803D]"
                      />
                      <span className="text-[11px] font-extrabold text-[#1E2B48] tabular-nums">
                        {Math.round(((companionSettings.ambientVolume - 0.1) / 0.7) * 100)}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Musik Latar Dinamis: Lala's Soundtrack */}
                <div className="sm:col-span-2 border-t border-[#E6EEF8] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="block text-xs font-extrabold text-[#1E2B48]">
                      Musik latar dinamis (Lala&apos;s Soundtrack)
                    </span>
                    <span className="text-[11px] font-bold text-[#5B6B84]">
                      {(
                        SOUNDTRACK_THEME_PROFILES[companionSettings.colorTheme ?? 'langit'] ??
                        SOUNDTRACK_THEME_PROFILES.langit
                      ).emoji}{' '}
                      {(
                        SOUNDTRACK_THEME_PROFILES[companionSettings.colorTheme ?? 'langit'] ??
                        SOUNDTRACK_THEME_PROFILES.langit
                      ).title}{' '}
                      · berubah sesuai tema &amp; level kesulitan
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextActive = !(
                          companionSettings.soundEnabled && companionSettings.soundtrackEnabled
                        );
                        updateCompanionSettings(
                          nextActive
                            ? { soundEnabled: true, soundtrackEnabled: true }
                            : { soundtrackEnabled: false }
                        );
                      }}
                      aria-pressed={
                        companionSettings.soundEnabled &&
                        Boolean(companionSettings.soundtrackEnabled)
                      }
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                        companionSettings.soundEnabled && companionSettings.soundtrackEnabled
                          ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-2xs'
                          : 'border-slate-200 bg-white text-[#1E2B48] hover:border-[#93B4F7]'
                      }`}
                    >
                      <Music className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {companionSettings.soundEnabled && companionSettings.soundtrackEnabled
                          ? 'Musik Aktif'
                          : 'Nyalakan Musik'}
                      </span>
                    </button>

                    {(
                      [
                        { id: 'auto', label: 'Tempo Otomatis' },
                        { id: 'santai', label: 'Santai' },
                        { id: 'seru', label: 'Seru' },
                        { id: 'tangkas', label: 'Tangkas' },
                      ] as const
                    ).map((modeOpt) => {
                      const active =
                        (companionSettings.soundtrackTempoMode ?? 'auto') === modeOpt.id;
                      return (
                        <button
                          key={modeOpt.id}
                          type="button"
                          onClick={() =>
                            updateCompanionSettings({
                              soundtrackTempoMode: modeOpt.id as SoundtrackTempoMode,
                            })
                          }
                          aria-pressed={active}
                          className={`inline-flex min-h-[44px] items-center rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A]'
                              : 'border-slate-200 bg-white text-[#5B6B84] hover:border-[#93B4F7]'
                          }`}
                        >
                          {modeOpt.label}
                        </button>
                      );
                    })}
                  </div>

                  {companionSettings.soundEnabled && companionSettings.soundtrackEnabled && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="parental-soundtrack-volume"
                        className="text-[11px] font-bold text-[#5B6B84]"
                      >
                        Volume Lala&apos;s Soundtrack
                      </label>
                      <input
                        id="parental-soundtrack-volume"
                        type="range"
                        min={0.1}
                        max={0.8}
                        step={0.05}
                        value={companionSettings.soundtrackVolume ?? 0.36}
                        onChange={(e) =>
                          updateCompanionSettings({ soundtrackVolume: Number(e.target.value) })
                        }
                        className="h-2 w-40 cursor-pointer accent-[#3B66F5]"
                      />
                      <span className="text-[11px] font-extrabold text-[#1E2B48] tabular-nums">
                        {Math.round(
                          (((companionSettings.soundtrackVolume ?? 0.36) - 0.1) / 0.7) * 100
                        )}
                        %
                      </span>
                    </div>
                  )}
                </div>

                {/* Tema layar & Mode Malam otomatis setelah 18.00 */}
                <div className="sm:col-span-2 border-t border-[#E6EEF8] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="block text-xs font-extrabold text-[#1E2B48]">
                      Tema layar (nyaman sebelum tidur)
                    </span>
                    <span className="text-[11px] font-bold text-[#5B6B84]">
                      {themePreference === 'auto'
                        ? isNight
                          ? 'Otomatis · Sedang Mode Malam'
                          : 'Otomatis · Mode Malam aktif mulai 18.00'
                        : isNight
                          ? 'Mode Malam aktif manual'
                          : 'Mode Siang aktif manual'}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Pilih tema layar"
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {(
                      [
                        { id: 'auto', label: 'Otomatis (Cahaya & Jam)', icon: Clock },
                        { id: 'day', label: 'Siang', icon: Sun },
                        { id: 'night', label: 'Malam', icon: Moon },
                      ] as { id: ThemePreference; label: string; icon: typeof Clock }[]
                    ).map((opt) => {
                      const active = themePreference === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setThemePreference(opt.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-[#1E2B48] hover:border-[#93B4F7]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Penyesuaian kecerahan dinamis ramah mata (sensor cahaya / waktu lokal) */}
                <div className="sm:col-span-2 border-t border-[#E6EEF8] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="block text-xs font-extrabold text-[#1E2B48]">
                      Kecerahan ramah mata (malam hari)
                    </span>
                    <span className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
                      {adaptiveBrightnessMode === 'off'
                        ? 'Kecerahan penuh 100%'
                        : `${lightReading.label} · ${effectiveBrightnessPercent}%`}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Pilih penyesuaian kecerahan layar"
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {(
                      [
                        { id: 'auto', label: 'Otomatis (Sensor & Waktu)', icon: Sparkles },
                        { id: 'gentle', label: 'Redup Lembut', icon: SunDim },
                        { id: 'off', label: 'Cerah 100%', icon: Sun },
                      ] as {
                        id: AdaptiveBrightnessMode;
                        label: string;
                        icon: typeof Sparkles;
                      }[]
                    ).map((opt) => {
                      const active = adaptiveBrightnessMode === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAdaptiveBrightnessMode(opt.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-[#1E2B48] hover:border-[#93B4F7]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-[#5B6B84]">
                    {lightReading.source === 'sensor'
                      ? 'Perangkat ini mendukung sensor cahaya ruangan untuk melembutkan layar secara otomatis.'
                      : 'Menggunakan jadwal cahaya sore hingga malam lokal agar layar tidak menyilaukan mata anak.'}
                  </p>
                </div>

                {/* Tema warna aplikasi (per avatar) */}
                <div className="sm:col-span-2 border-t border-[#E6EEF8] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="block text-xs font-extrabold text-[#1E2B48]">
                      Tema warna aplikasi ({activeAvatarMeta.name})
                    </span>
                    <span className="text-[11px] font-bold text-[#5B6B84]">
                      Tersimpan terpisah untuk tiap avatar
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Pilih tema warna aplikasi"
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {COLOR_THEME_OPTIONS.map((opt, idx) => {
                      const active = (companionSettings.colorTheme ?? 'langit') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            updateCompanionSettings({ colorTheme: opt.id });
                            audioManager.playItemClick(idx);
                          }}
                          aria-pressed={active}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-[#1E2B48] hover:border-[#93B4F7]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/90"
                            style={{ backgroundColor: opt.previewPrimary }}
                          />
                          <span aria-hidden="true">{opt.emoji}</span>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {hasAnyPending && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FEFCE8] px-3.5 py-2 text-xs font-bold text-[#92400E]">
                  <span>
                    {activeAvatarMeta.name} memiliki sesi tertunda yang bisa dilanjutkan atau
                    dihapus.
                  </span>
                  <button
                    type="button"
                    onClick={clearAllPendingSessions}
                    className="rounded-lg border border-[#F59E0B]/40 bg-white px-2.5 py-1 text-xs font-extrabold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                  >
                    Hapus sesi tertunda
                  </button>
                </div>
              )}
            </section>

            {/* 1B. RINGKASAN KEKUATAN PER OPERASI */}
            <section aria-labelledby="operation-strength-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="operation-strength-heading"
                  className="text-sm font-extrabold text-[#1E2B48] sm:text-base"
                >
                  Kekuatan per Operasi ({activeAvatarMeta.emoji} {activeAvatarMeta.name})
                </h3>
                <span className="text-xs font-bold text-[#64748B]">
                  Ketepatan percobaan pertama
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-2xl border border-[#DCE6F5] bg-white p-4 sm:grid-cols-2">
                {OPERATION_CATEGORIES.map((op) => {
                  const stat = activeProfile.operationStats[op.id] ?? {
                    firstTryCorrect: 0,
                    totalAttempts: 0,
                  };
                  const hasData = stat.totalAttempts > 0;
                  const pct = hasData
                    ? Math.round((stat.firstTryCorrect / stat.totalAttempts) * 100)
                    : 0;

                  const statusLabel = !hasData
                    ? 'Belum dicoba'
                    : pct >= 80
                      ? 'Sudah lancar'
                      : pct >= 50
                        ? 'Makin mahir'
                        : 'Perlu latihan lagi';

                  const badgeStyle = !hasData
                    ? 'bg-slate-100 text-slate-500'
                    : pct >= 80
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : pct >= 50
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'bg-[#FEF3C7] text-[#92400E]';

                  const barColor = !hasData
                    ? 'bg-slate-200'
                    : pct >= 80
                      ? 'bg-[#15803D]'
                      : pct >= 50
                        ? 'bg-[#3B66F5]'
                        : 'bg-[#F59E0B]';

                  return (
                    <div
                      key={op.id}
                      className="flex flex-col gap-2 rounded-xl border border-[#E6EEF8] bg-[#F8FBFF] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E2B48] sm:text-sm">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white text-xs font-black text-[#3B66F5] shadow-2xs">
                            {op.symbol}
                          </span>
                          <span>{op.label}</span>
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${badgeStyle}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Ketepatan ${op.label} ${pct} persen`}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2ECFC]"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-bold text-[#5B6B84] tabular-nums">
                        <span>
                          {hasData
                            ? `${stat.firstTryCorrect}/${stat.totalAttempts} tepat langsung`
                            : 'Belum ada soal dikerjakan'}
                        </span>
                        <span className="font-extrabold text-[#1E2B48]">
                          {hasData ? `${pct}%` : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 1C. LOG BELAJAR (10 SOAL TERAKHIR) */}
            <LearningLogPanel
              entries={activeProfile.learningLog ?? []}
              avatarName={activeAvatarMeta.name}
              avatarEmoji={activeAvatarMeta.emoji}
              onClear={clearLearningLog}
              headingId="modal-learning-log-heading"
            />

            {/* 2. RINGKASAN KEMAJUAN SELURUH AVATAR */}
            <section aria-labelledby="avatars-progress-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="avatars-progress-heading"
                  className="text-sm font-extrabold text-[#1E2B48] sm:text-base"
                >
                  Ringkasan Kemajuan Seluruh Avatar
                </h3>
                <span className="text-xs font-bold text-[#64748B]">
                  Data tersimpan terpisah per avatar
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {AVATARS.map((avatar) => {
                  const profile = state.profiles[avatar.id];
                  const isActive = avatar.id === activeAvatarId;
                  const isConfirming = confirmResetId === avatar.id;
                  const unlockedStickers = STAR_MAP_MILESTONES.filter(
                    (m) =>
                      Boolean(profile.starMapStickers[m.id]) ||
                      profile.totalStars >= m.requiredStars
                  );

                  return (
                    <div
                      key={avatar.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                        isActive
                          ? 'border-[#93B4F7] bg-[#F3F7FF]'
                          : 'border-[#DCE6F5] bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => selectAvatar(avatar.id)}
                            className="inline-flex items-center gap-2 text-left cursor-pointer"
                            title={`Pilih ${avatar.name} sebagai avatar aktif`}
                          >
                            <span aria-hidden="true" className="text-2xl leading-none">
                              {avatar.emoji}
                            </span>
                            <div>
                              <span className="text-sm font-extrabold text-[#1E2B48]">
                                {avatar.name}
                              </span>
                              {isActive && (
                                <span className="ml-1.5 rounded-full bg-[#3B66F5] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  Aktif
                                </span>
                              )}
                            </div>
                          </button>

                          <span className="inline-flex items-center gap-1 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-2.5 py-0.5 text-xs font-extrabold text-[#8A5E14] tabular-nums">
                            ★ {profile.totalStars}
                          </span>
                        </div>

                        <p className="mt-2 text-xs font-bold text-[#5B6B84] tabular-nums">
                          {profile.completedSessionsCount} sesi selesai ·{' '}
                          {unlockedStickers.length}/{STAR_MAP_MILESTONES.length} stiker terbuka
                        </p>

                        {/* Stiker Peta Bintang per avatar */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {STAR_MAP_MILESTONES.map((milestone) => {
                            const unlocked =
                              Boolean(profile.starMapStickers[milestone.id]) ||
                              profile.totalStars >= milestone.requiredStars;
                            return (
                              <span
                                key={milestone.id}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                                  unlocked
                                    ? 'border border-[#86EFAC] bg-[#EFFAF3] text-[#15803D]'
                                    : 'border border-slate-200 bg-slate-50 text-slate-400'
                                }`}
                              >
                                <span aria-hidden="true">{milestone.emoji}</span>
                                <span>{milestone.name}</span>
                                {unlocked && (
                                  <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2-step inline Reset Progres */}
                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E6EEF8] pt-2.5">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmResetId(null)}
                              className="rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#5B6B84] hover:text-[#1E2B48] cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                resetAvatarProgress(avatar.id);
                                setConfirmResetId(null);
                                setBackupNotice({
                                  type: 'success',
                                  text: `Progres ${avatar.name} berhasil diatur ulang ke awal.`,
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-red-700 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Yakin reset {avatar.name}?</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmResetId(avatar.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-bold text-[#5B6B84] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reset progres</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. CADANGAN DATA LOKAL (EKSPOR / IMPOR JSON) */}
            <section
              aria-labelledby="backup-section-heading"
              className="rounded-2xl border border-[#E2ECFC] bg-[#F8FBFF] p-4"
            >
              <h3
                id="backup-section-heading"
                className="text-sm font-extrabold text-[#1E2B48] sm:text-base"
              >
                Cadangan Data Lokal
              </h3>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#5B6B84]">
                Simpan salinan progres seluruh avatar (bintang, stiker, pengaturan, dan statistik
                ketepatan operasi) ke perangkat atau pulihkan dari file cadangan JSON sebelumnya.
              </p>

              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] cursor-pointer sm:text-sm"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Ekspor progres (JSON)</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#C9D8F6] bg-white px-4 py-2 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] cursor-pointer sm:text-sm"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Impor progres (JSON)</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFileChange}
                  className="hidden"
                  aria-label="Pilih file cadangan progres JSON"
                />
              </div>

              {backupNotice && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-bold leading-relaxed ${
                    backupNotice.type === 'success'
                      ? 'border border-[#86EFAC] bg-[#EFFAF3] text-[#15803D]'
                      : 'border border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {backupNotice.text}
                </p>
              )}
            </section>

            {/* 4. STATUS AUDIO LOKAL */}
            <section
              aria-labelledby="audio-status-heading"
              className="rounded-2xl border border-[#DCE6F5] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="audio-status-heading"
                  className="text-sm font-extrabold text-[#1E2B48]"
                >
                  Status Audio Lokal
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                    audioStatus.hasStaticMp3Pack
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {audioStatus.isFullCorePack
                    ? `✓ Paket MP3 Lala lengkap (${audioStatus.installedClipsCount} klip)`
                    : audioStatus.hasStaticMp3Pack
                      ? `✓ Paket MP3 terpasang (${audioStatus.installedClipsCount} klip)`
                      : 'Suara cadangan Web Speech API'}
                </span>
              </div>

              <p className="mt-2 text-xs font-semibold leading-relaxed text-[#5B6B84]">
                {audioStatus.isFullCorePack
                  ? `Seluruh ${audioStatus.installedCoreCount}/${audioStatus.expectedCoreClipsCount} klip inti MP3 Lala di public/audio/lala/ sudah terpasang dan aktif. Soal hitungan langsung serta reaksi Lala diputar dari file MP3 lokal, sedangkan soal cerita dinamis otomatis memakai Web Speech API bahasa Indonesia.`
                  : audioStatus.hasStaticMp3Pack
                    ? `Paket klip MP3 di public/audio/lala/ sudah terdeteksi (${audioStatus.installedCoreCount}/${audioStatus.expectedCoreClipsCount} klip inti). Klip yang belum tersedia akan otomatis memakai Web Speech API bahasa Indonesia.`
                    : 'Paket klip MP3 di folder public/audio/lala/ belum terpasang. Aplikasi otomatis memakai suara cadangan Web Speech API bahasa Indonesia (id-ID) dan efek bunyi Web Audio API secara 100% lokal tanpa panggilan API.'}
              </p>
            </section>
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end border-t border-[#E6EEF8] bg-[#F8FBFF] px-4 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#1E2B48] px-6 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#334155] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
            >
              Kembali bermain
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
