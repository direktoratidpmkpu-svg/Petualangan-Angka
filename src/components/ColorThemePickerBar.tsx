import React from 'react';
import { Check, Palette } from 'lucide-react';
import { COLOR_THEME_OPTIONS, getColorThemeOption } from '../constants/themes';
import { useProgress } from '../context/ProgressContext';
import type { ColorThemeId } from '../types/app';
import { audioManager } from '../utils/audioManager';

const THEME_MOOD_SUBTITLE: Record<ColorThemeId, string> = {
  langit: 'Awan lembut',
  hutan: 'Alam teduh',
  laut: 'Ombak sejuk',
  angkasa: 'Galaksi bintang',
};

const THEME_SWATCH_CLASS: Record<ColorThemeId, string> = {
  langit: 'theme-swatch-langit',
  hutan: 'theme-swatch-hutan',
  laut: 'theme-swatch-laut',
  angkasa: 'theme-swatch-angkasa',
};

export function ColorThemePickerBar() {
  const { activeAvatarMeta, activeProfile, updateCompanionSettings } = useProgress();
  const activeThemeId: ColorThemeId = activeProfile.companionSettings.colorTheme ?? 'langit';
  const activeOption = getColorThemeOption(activeThemeId);

  const handleSelect = (themeId: ColorThemeId, index: number) => {
    updateCompanionSettings({ colorTheme: themeId });
    audioManager.playItemClick(index);
  };

  return (
    <section
      aria-labelledby="color-theme-picker-heading"
      className="w-full rounded-3xl border border-[#C9D8F6] bg-white px-4 py-4 shadow-2xs sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
          <h2
            id="color-theme-picker-heading"
            className="text-xs font-extrabold text-[#1E2B48] sm:text-sm"
          >
            Tema Warna · {activeAvatarMeta.name}
          </h2>
        </div>
        <span className="text-[11px] font-bold text-[#5B6B84]">
          Aktif: <span className="font-extrabold text-[#1E2B48]">{activeOption.label}</span>
        </span>
      </div>

      <div
        role="group"
        aria-label="Pilih tema warna tampilan aplikasi"
        className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {COLOR_THEME_OPTIONS.map((opt, idx) => {
          const selected = opt.id === activeThemeId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id, idx)}
              aria-pressed={selected}
              className={`group relative flex min-h-[76px] items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 touch-manipulation cursor-pointer ${
                selected
                  ? 'border-[#3B66F5] bg-[#EFF4FF] shadow-2xs'
                  : 'border-[#DCE6FA] bg-[#F8FBFF] hover:border-[#93B4F7] hover:-translate-y-0.5'
              }`}
            >
              {/* Harmonious atmospheric gradient medallion */}
              <span
                aria-hidden="true"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg leading-none transition-transform duration-150 group-hover:scale-105 ${THEME_SWATCH_CLASS[opt.id]}`}
              >
                <span className="drop-shadow-xs">{opt.emoji}</span>
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-[#1E2B48] leading-tight sm:text-[13px]">
                  {opt.label}
                </span>
                <span className="mt-0.5 block truncate text-[11px] font-semibold text-[#5B6B84] leading-tight">
                  {THEME_MOOD_SUBTITLE[opt.id]}
                </span>
              </span>

              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#3B66F5] text-white shadow-2xs"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3.2]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
