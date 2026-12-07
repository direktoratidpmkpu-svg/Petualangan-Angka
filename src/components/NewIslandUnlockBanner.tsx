import React from 'react';
import { Compass } from 'lucide-react';
import { getIslandUnlockedAtSession } from '../constants/adventureMap';
import { AppLink } from '../context/RouterContext';

interface NewIslandUnlockBannerProps {
  /** Total completed sessions count right after finishing the current quiz session */
  completedSessionsCount: number;
}

/**
 * Celebratory inline callout displayed on quiz completion screens whenever
 * the just-completed session unlocked a brand-new island on Peta Petualangan Lala.
 */
export function NewIslandUnlockBanner({
  completedSessionsCount,
}: NewIslandUnlockBannerProps) {
  const unlockedIsland = getIslandUnlockedAtSession(completedSessionsCount);
  if (!unlockedIsland) return null;

  return (
    <div className="mt-3.5 flex w-full max-w-md flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-4 py-3 text-left">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="text-xl leading-none">
          {unlockedIsland.emoji}
        </span>
        <div>
          <p className="text-xs font-extrabold text-[#14532D] sm:text-sm">
            Pulau Baru Terbuka: {unlockedIsland.name}!
          </p>
          <p className="text-[11px] font-semibold text-[#166534]">
            Pulau ke-{unlockedIsland.order} kini aktif di Peta Petualangan Lala.
          </p>
        </div>
      </div>

      <AppLink
        to="/"
        onClick={() => {
          try {
            window.sessionStorage.setItem('scroll-to-adventure-map', '1');
          } catch {
            // Ignore storage access errors
          }
        }}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] whitespace-nowrap"
      >
        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Lihat Peta →</span>
      </AppLink>
    </div>
  );
}
