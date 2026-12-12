import React from 'react';
import { Trophy } from 'lucide-react';
import { AppLink } from '../context/RouterContext';
import { useProgress } from '../context/ProgressContext';
import { AmbientSoundPill } from './AmbientSoundPill';
import { ColorThemePill } from './ColorThemePill';
import { FullscreenTogglePill } from './FullscreenTogglePill';
import { LalaSoundtrackPill } from './LalaSoundtrackPill';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeTogglePill } from './ThemeTogglePill';

export function AppHeader() {
  const { activeAvatarMeta, activeProfile } = useProgress();

  return (
    <header className="w-full pt-5 pb-2">
      <div className="mx-auto flex w-full max-w-[820px] items-center justify-between gap-3 px-4 sm:px-6">
        <AppLink
          to="/"
          className="group inline-flex items-center gap-3 rounded-2xl py-1 pr-2 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD]"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 -rotate-6 items-center justify-center rounded-[14px] bg-[#3B66F5] text-white shadow-sm shadow-blue-600/25 transition-transform duration-150 group-hover:rotate-0 group-hover:scale-105"
          >
            <span className="text-[15px] font-black tracking-tight leading-none">+ &minus;</span>
          </span>
          <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap sm:text-lg">
            <span className="text-[#1E2B48]">Petualangan</span>{' '}
            <span className="text-[#3B66F5]">Angka</span>
          </span>
        </AppLink>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <PWAInstallButton compact />
          <ColorThemePill compact />
          <LalaSoundtrackPill compact />
          <AmbientSoundPill compact />
          <FullscreenTogglePill compact />
          <ThemeTogglePill compact />

          <AppLink
            to="/papan-prestasi"
            aria-label={`Buka Papan Prestasi ${activeAvatarMeta.name}`}
            title="Papan Prestasi"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[14px] border border-[#C9D8F6] bg-[#F2F6FF] px-2.5 text-xs font-extrabold text-[#1E3A8A] shadow-2xs transition-colors hover:border-[#3B66F5] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] whitespace-nowrap sm:px-3"
          >
            <Trophy className="h-4 w-4 text-[#B88218]" aria-hidden="true" />
            <span className="hidden sm:inline">Prestasi</span>
          </AppLink>

          <AppLink
            to="/papan-prestasi"
            aria-label={`Total bintang ${activeAvatarMeta.name}: ${activeProfile.totalStars} bintang. Ketuk untuk membuka Papan Prestasi`}
            title={`Bintang ${activeAvatarMeta.name} · Buka Papan Prestasi`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[14px] border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-1.5 text-sm font-extrabold text-[#8A5E14] shadow-xs transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] tabular-nums whitespace-nowrap"
          >
            <span aria-hidden="true" className="text-[#B88218]">
              ★
            </span>
            <span>{activeProfile.totalStars}</span>
          </AppLink>
        </div>
      </div>
    </header>
  );
}
