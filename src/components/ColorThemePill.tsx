import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { COLOR_THEME_OPTIONS, getColorThemeOption } from '../constants/themes';
import { useProgress } from '../context/ProgressContext';
import type { ColorThemeId } from '../types/app';
import { audioManager } from '../utils/audioManager';

interface ColorThemePillProps {
  compact?: boolean;
}

export function ColorThemePill({ compact = false }: ColorThemePillProps) {
  const { activeAvatarMeta, activeProfile, updateCompanionSettings } = useProgress();
  const activeThemeId: ColorThemeId = activeProfile.companionSettings.colorTheme ?? 'langit';
  const activeOption = getColorThemeOption(activeThemeId);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const handleSelectTheme = (themeId: ColorThemeId, index: number) => {
    updateCompanionSettings({ colorTheme: themeId });
    audioManager.playItemClick(index);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Tema warna aktif: ${activeOption.label}. Ketuk untuk mengganti tema warna.`}
        title={`Tema warna: ${activeOption.label}`}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:border-[#93B4F7] hover:bg-[#F2F6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm"
      >
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/15 shadow-2xs"
          style={{ backgroundColor: activeOption.previewPrimary }}
        />
        <Palette className="h-3.5 w-3.5 shrink-0 text-[#5B6B84]" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>{activeOption.shortLabel}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pilih tema warna aplikasi"
          className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-[#D7E2F0] bg-white p-3.5 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#1E2B48]">Tema Warna</p>
            <span className="text-[11px] font-bold text-[#64748B]">
              {activeAvatarMeta.emoji} {activeAvatarMeta.name}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-[#5B6B84]">
            Pilih suasana warna favoritmu saat belajar bersama Lala.
          </p>

          <div
            role="group"
            aria-label="Pilihan tema warna"
            className="mt-2.5 flex flex-col gap-1.5"
          >
            {COLOR_THEME_OPTIONS.map((opt, idx) => {
              const selected = opt.id === activeThemeId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectTheme(opt.id, idx)}
                  aria-pressed={selected}
                  className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                    selected
                      ? 'border-[#3B66F5] bg-[#EFF4FF] text-[#1E2B48]'
                      : 'border-[#E6EEF8] bg-[#F8FBFF] text-[#1E2B48] hover:border-[#93B4F7]'
                  }`}
                >
                  {/* Harmonious atmospheric gradient medallion */}
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base leading-none theme-swatch-${opt.id}`}
                  >
                    <span className="drop-shadow-xs">{opt.emoji}</span>
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-extrabold leading-tight">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-semibold text-[#5B6B84] leading-snug">
                      {opt.description}
                    </span>
                  </span>

                  {selected && (
                    <span
                      aria-hidden="true"
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-white"
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
