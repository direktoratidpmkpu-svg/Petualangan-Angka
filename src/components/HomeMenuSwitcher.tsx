import React from 'react';
import { BookOpen, LayoutGrid } from 'lucide-react';
import { audioManager } from '../utils/audioManager';
import type { HomeMenuMode } from '../types/app';

interface HomeMenuSwitcherProps {
  mode: HomeMenuMode;
  onChange: (nextMode: HomeMenuMode) => void;
}

export function HomeMenuSwitcher({ mode, onChange }: HomeMenuSwitcherProps) {
  const handleSelect = (nextMode: HomeMenuMode) => {
    if (nextMode === mode) return;
    audioManager.playItemClick(nextMode === 'simpel' ? 0 : 1);
    onChange(nextMode);
  };

  return (
    <section
      aria-label="Pilih tampilan menu beranda"
      className="rounded-[22px] border border-[#C9D8F6] bg-white p-3.5 shadow-[0_6px_20px_-14px_rgba(30,43,72,0.18)] sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Segmented Control */}
        <div
          role="tablist"
          aria-label="Mode tampilan menu"
          className="grid w-full grid-cols-2 gap-1 rounded-[16px] border border-[#DCE6FA] bg-[#F3F7FF] p-1 sm:inline-grid sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simpel'}
            onClick={() => handleSelect('simpel')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 py-2 text-xs font-extrabold whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:text-sm ${
              mode === 'simpel'
                ? 'bg-[#3B66F5] text-white shadow-xs'
                : 'text-[#5B6B84] hover:text-[#1E2B48]'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Menu Simpel</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'lengkap'}
            onClick={() => handleSelect('lengkap')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 py-2 text-xs font-extrabold whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:text-sm ${
              mode === 'lengkap'
                ? 'bg-[#3B66F5] text-white shadow-xs'
                : 'text-[#5B6B84] hover:text-[#1E2B48]'
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Menu Lengkap</span>
          </button>
        </div>

        {/* Clean unboxed descriptor separating Fundamental vs Keseluruhan */}
        <div className="min-w-0 flex-1 text-left sm:text-right">
          {mode === 'simpel' ? (
            <>
              <p className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                Fokus Fitur Fundamental
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                Tambah &amp; Kurang · Kali &amp; Bagi · Bebas gangguan
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                Keseluruhan Fitur Petualangan
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                6 mode bermain · Teka-teki Harian · Peta, Rekor &amp; Koleksi
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
