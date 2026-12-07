import React, { useEffect, useRef, useState } from 'react';
import { Bird, Trees, VolumeX, Waves } from 'lucide-react';
import { AMBIENT_SOUND_OPTIONS } from '../constants/avatars';
import { useProgress } from '../context/ProgressContext';
import type { AmbientSoundMode } from '../types/app';

interface AmbientSoundPillProps {
  compact?: boolean;
}

export function AmbientSoundPill({ compact = false }: AmbientSoundPillProps) {
  const { activeProfile, updateCompanionSettings } = useProgress();
  const { ambientSound, ambientVolume, soundEnabled } = activeProfile.companionSettings;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isPlaying = soundEnabled && ambientSound !== 'off';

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

  const handleSelectMode = (mode: AmbientSoundMode) => {
    if (mode !== 'off' && !soundEnabled) {
      updateCompanionSettings({ soundEnabled: true, ambientSound: mode });
    } else {
      updateCompanionSettings({ ambientSound: mode });
    }
  };

  const activeMeta =
    AMBIENT_SOUND_OPTIONS.find((opt) => opt.id === ambientSound) ?? AMBIENT_SOUND_OPTIONS[0];

  const renderIcon = (mode: AmbientSoundMode, className = 'h-3.5 w-3.5 shrink-0') => {
    if (mode === 'birds') return <Bird className={className} aria-hidden="true" />;
    if (mode === 'stream') return <Waves className={className} aria-hidden="true" />;
    return <Trees className={className} aria-hidden="true" />;
  };

  const volumePercent = Math.round(((ambientVolume - 0.1) / 0.7) * 100);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          isPlaying
            ? `Suara latar alam aktif: ${activeMeta.label}. Ketuk untuk mengganti atau mematikan.`
            : 'Suara latar alam sedang mati. Ketuk untuk menyalakan suara kicau burung atau gemericik air.'
        }
        title={
          isPlaying
            ? `Suara latar: ${activeMeta.label}`
            : 'Suara latar alam (Kicau Burung / Gemericik Air)'
        }
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
          isPlaying
            ? 'border-[#86EFAC] bg-[#EFFAF3] text-[#14532D] hover:bg-[#DCFCE7]'
            : 'border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93B4F7] hover:bg-[#F2F6FF]'
        }`}
      >
        {isPlaying ? (
          renderIcon(ambientSound, 'h-3.5 w-3.5 shrink-0 text-[#15803D]')
        ) : (
          <Trees className="h-3.5 w-3.5 shrink-0 text-[#5B6B84]" aria-hidden="true" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isPlaying ? activeMeta.shortLabel : 'Suara Alam'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pengaturan suara latar alam"
          className="absolute right-0 z-40 mt-2 w-68 rounded-2xl border border-[#D7E2F0] bg-white p-3.5 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#1E2B48]">Suara Latar Alam</p>
            <span className="text-[11px] font-bold text-[#64748B]">
              {isPlaying ? activeMeta.label : 'Mati'}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
            Tenang di latar belakang &amp; otomatis mengecil saat Lala berbicara.
          </p>

          <div role="group" aria-label="Pilih suara latar" className="mt-2.5 flex flex-col gap-1.5">
            {AMBIENT_SOUND_OPTIONS.map((opt) => {
              const selected =
                (opt.id === 'off' && !isPlaying) || (opt.id !== 'off' && isPlaying && ambientSound === opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectMode(opt.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer ${
                    selected
                      ? opt.id === 'off'
                        ? 'border-[#93B4F7] bg-[#EFF4FF] text-[#1E2B48]'
                        : 'border-[#86EFAC] bg-[#EFFAF3] text-[#14532D]'
                      : 'border-[#E6EEF8] bg-[#F8FBFF] text-[#1E2B48] hover:border-[#93B4F7]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      selected && opt.id !== 'off'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-white text-[#5B6B84]'
                    }`}
                  >
                    {opt.id === 'off' ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      renderIcon(opt.id, 'h-4 w-4')
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-extrabold leading-tight">{opt.label}</span>
                    <span className="mt-0.5 block text-[11px] font-semibold text-[#5B6B84] leading-snug">
                      {opt.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {isPlaying && (
            <div className="mt-3 border-t border-[#E6EEF8] pt-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#5B6B84]">
                <label htmlFor="ambient-volume-popover">Volume latar</label>
                <span className="tabular-nums font-extrabold text-[#1E2B48]">
                  {volumePercent}%
                </span>
              </div>
              <input
                id="ambient-volume-popover"
                type="range"
                min={0.1}
                max={0.8}
                step={0.05}
                value={ambientVolume}
                onChange={(e) =>
                  updateCompanionSettings({ ambientVolume: Number(e.target.value) })
                }
                aria-label="Volume suara latar alam"
                className="mt-1.5 h-2 w-full cursor-pointer accent-[#15803D]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
