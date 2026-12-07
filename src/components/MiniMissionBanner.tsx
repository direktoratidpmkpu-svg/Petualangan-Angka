import React from 'react';
import type { MiniMission } from '../types/app';

interface MiniMissionBannerProps {
  mission: MiniMission;
}

export function MiniMissionBanner({ mission }: MiniMissionBannerProps) {
  const ratio = Math.min(100, Math.round((mission.progress / Math.max(1, mission.target)) * 100));

  return (
    <section
      aria-label={`Misi kecil: ${mission.title}`}
      className="rounded-2xl border border-[#EDD8AD] bg-[#FCF4E3] px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-bold leading-relaxed text-[#5C3D0E]">
          <span className="font-extrabold text-[#1E2B48]">
            {mission.emoji} {mission.title}:
          </span>{' '}
          {mission.description}{' '}
          <span className="font-extrabold text-[#9A6316] tabular-nums">
            ({mission.progress}/{mission.target})
          </span>
        </p>

        {mission.completed && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-extrabold text-[#15803D]">
            ✓ Tercapai
          </span>
        )}
      </div>

      {/* Compact warm visual progress track */}
      <div className="mt-2.5 flex items-center gap-2.5">
        <div
          role="progressbar"
          aria-valuenow={mission.progress}
          aria-valuemin={0}
          aria-valuemax={mission.target}
          aria-label={`${mission.title} ${mission.progress} dari ${mission.target}`}
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F3E2BE]"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              mission.completed ? 'bg-[#15803D]' : 'bg-[#D97706]'
            }`}
            style={{ width: `${ratio}%` }}
          />
        </div>

        <div aria-hidden="true" className="flex items-center gap-0.5 text-sm leading-none">
          {Array.from({ length: mission.target }, (_, idx) => {
            const filled = idx < mission.progress;
            return (
              <span
                key={idx}
                className={filled ? 'opacity-100 scale-100' : 'opacity-25 grayscale'}
              >
                {mission.emoji}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
