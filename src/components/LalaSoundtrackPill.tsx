import React, { useEffect, useRef, useState } from 'react';
import { Gauge, Music, Volume2, VolumeX } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { SoundtrackTempoMode } from '../types/app';
import {
  SOUNDTRACK_INTENSITY_META,
  SOUNDTRACK_THEME_PROFILES,
  useSoundtrackSnapshot,
} from '../utils/lalaSoundtrack';

interface LalaSoundtrackPillProps {
  compact?: boolean;
}

const TEMPO_MODE_OPTIONS: readonly {
  id: SoundtrackTempoMode;
  label: string;
  hint: string;
}[] = [
  { id: 'auto', label: 'Otomatis', hint: 'Ikuti level soal' },
  { id: 'santai', label: 'Santai', hint: 'Tenang' },
  { id: 'seru', label: 'Seru', hint: 'Lincah' },
  { id: 'tangkas', label: 'Tangkas', hint: 'Cepat' },
];

export function LalaSoundtrackPill({ compact = false }: LalaSoundtrackPillProps) {
  const { activeProfile, updateCompanionSettings } = useProgress();
  const {
    soundEnabled,
    soundtrackEnabled = false,
    soundtrackVolume = 0.36,
    soundtrackTempoMode = 'auto',
    colorTheme = 'langit',
  } = activeProfile.companionSettings;

  const snapshot = useSoundtrackSnapshot();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isPlaying = soundEnabled && soundtrackEnabled;
  const themeProfile =
    SOUNDTRACK_THEME_PROFILES[colorTheme] ?? SOUNDTRACK_THEME_PROFILES.langit;
  const intensityMeta = SOUNDTRACK_INTENSITY_META[snapshot.effectiveIntensity];
  const volumePercent = Math.round(((soundtrackVolume - 0.1) / 0.7) * 100);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggleMusic = () => {
    if (!isPlaying) {
      updateCompanionSettings({ soundEnabled: true, soundtrackEnabled: true });
    } else {
      updateCompanionSettings({ soundtrackEnabled: false });
    }
  };

  const handleSelectTempoMode = (mode: SoundtrackTempoMode) => {
    if (!isPlaying) {
      updateCompanionSettings({
        soundEnabled: true,
        soundtrackEnabled: true,
        soundtrackTempoMode: mode,
      });
    } else {
      updateCompanionSettings({ soundtrackTempoMode: mode });
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          isPlaying
            ? `Lala's Soundtrack aktif: ${themeProfile.title}, tempo ${intensityMeta.label} ${snapshot.currentBpm} BPM. Ketuk untuk mengatur.`
            : "Lala's Soundtrack sedang mati. Ketuk untuk menyalakan musik latar dinamis."
        }
        title={
          isPlaying
            ? `Lala's Soundtrack · ${themeProfile.title} (${snapshot.currentBpm} BPM)`
            : "Lala's Soundtrack (Musik latar dinamis)"
        }
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
          isPlaying
            ? 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE]'
            : 'border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93B4F7] hover:bg-[#F2F6FF]'
        }`}
      >
        {isPlaying ? (
          <span
            aria-hidden="true"
            className="inline-flex h-3.5 items-end gap-[2px]"
          >
            <span className="lala-wave-bar h-3.5 w-[2.5px] rounded-full bg-[#3B66F5]" />
            <span className="lala-wave-bar h-3.5 w-[2.5px] rounded-full bg-[#3B66F5]" />
            <span className="lala-wave-bar h-3.5 w-[2.5px] rounded-full bg-[#3B66F5]" />
          </span>
        ) : (
          <Music className="h-3.5 w-3.5 shrink-0 text-[#5B6B84]" aria-hidden="true" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isPlaying ? 'Musik' : 'Musik'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pengaturan Lala's Soundtrack"
          className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-[#D7E2F0] bg-white p-3.5 shadow-xl sm:w-80"
        >
          {/* Header + Play/Pause Switch */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black text-[#1E2B48]">Lala&apos;s Soundtrack</p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
                Musik latar dinamis · mengecil saat Lala berbicara
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleMusic}
              aria-pressed={isPlaying}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap ${
                isPlaying
                  ? 'border-[#3B66F5] bg-[#3B66F5] text-white hover:bg-[#2B54DC]'
                  : 'border-[#D7E2F0] bg-[#F8FBFF] text-[#1E2B48] hover:border-[#93B4F7]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Aktif</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mati</span>
                </>
              )}
            </button>
          </div>

          {/* Live Theme Atmosphere & Dynamic BPM Card */}
          <div className="mt-3 rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="text-lg leading-none">
                  {themeProfile.emoji}
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#1E2B48]">
                    Tema: {themeProfile.title}
                  </p>
                  <p className="text-[11px] font-semibold text-[#5B6B84]">
                    {themeProfile.instrumentLabel}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-lg border border-[#C9D8F6] bg-white px-2 py-1 text-[11px] font-black text-[#3B66F5] tabular-nums">
                <Gauge className="h-3 w-3" aria-hidden="true" />
                <span>{snapshot.currentBpm} BPM</span>
              </span>
            </div>

            <p className="mt-2 border-t border-[#E2ECFC] pt-2 text-[11px] font-bold text-[#5B6B84]">
              Tempo saat ini:{' '}
              <span className="text-[#1E2B48]">
                {intensityMeta.label} ({intensityMeta.badge})
              </span>
              {soundtrackTempoMode === 'auto'
                ? ' · otomatis mengikuti kesulitan soal.'
                : ' · dikunci manual.'}
            </p>
          </div>

          {/* Tempo Mode Selector (Auto / Santai / Seru / Tangkas) */}
          <div className="mt-3">
            <p className="text-[11px] font-extrabold text-[#5B6B84]">Pengaturan Tempo</p>
            <div
              role="group"
              aria-label="Pilih mode tempo Lala's Soundtrack"
              className="mt-1.5 grid grid-cols-2 gap-1.5"
            >
              {TEMPO_MODE_OPTIONS.map((opt) => {
                const selected = soundtrackTempoMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectTempoMode(opt.id)}
                    aria-pressed={selected}
                    className={`flex min-h-[40px] flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                      selected
                        ? 'border-[#3B66F5] bg-[#EFF6FF] text-[#1E3A8A]'
                        : 'border-[#E6EEF8] bg-[#F8FBFF] text-[#1E2B48] hover:border-[#93B4F7]'
                    }`}
                  >
                    <span className="text-xs font-extrabold leading-tight">{opt.label}</span>
                    <span className="text-[10px] font-semibold text-[#5B6B84] leading-tight">
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Volume Slider */}
          {isPlaying && (
            <div className="mt-3 border-t border-[#E6EEF8] pt-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#5B6B84]">
                <label htmlFor="soundtrack-volume-popover">Volume musik</label>
                <span className="font-extrabold text-[#1E2B48] tabular-nums">
                  {volumePercent}%
                </span>
              </div>
              <input
                id="soundtrack-volume-popover"
                type="range"
                min={0.1}
                max={0.8}
                step={0.05}
                value={soundtrackVolume}
                onChange={(e) =>
                  updateCompanionSettings({ soundtrackVolume: Number(e.target.value) })
                }
                aria-label="Volume musik latar Lala's Soundtrack"
                className="mt-1.5 h-2 w-full cursor-pointer accent-[#3B66F5]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
