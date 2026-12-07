import React, { useState } from 'react';
import { Award, Check, Lock } from 'lucide-react';
import {
  ACHIEVEMENT_BADGES,
  getAchievementBadgeStatuses,
} from '../constants/achievements';
import { useProgress } from '../context/ProgressContext';
import type { AchievementEmblemShape } from '../types/app';
import { audioManager } from '../utils/audioManager';

function EmblemBackdropSvg({
  shape,
  fill,
  stroke,
  unlocked,
}: {
  shape: AchievementEmblemShape;
  fill: string;
  stroke: string;
  unlocked: boolean;
}) {
  const actualFill = unlocked ? fill : 'var(--badge-locked-fill, #F1F5F9)';
  const actualStroke = unlocked ? stroke : 'var(--badge-locked-stroke, #CBD5E1)';

  if (shape === 'star') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <path
          d="M32 4 L39.4 18.6 L55.6 21.1 L43.8 32.6 L46.6 48.8 L32 41.2 L17.4 48.8 L20.2 32.6 L8.4 21.1 L24.6 18.6 Z"
          fill={actualFill}
          stroke={actualStroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === 'shield') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <path
          d="M32 6 L53 14 V31 C53 45 43.8 54.4 32 58 C20.2 54.4 11 45 11 31 V14 Z"
          fill={actualFill}
          stroke={actualStroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === 'crown') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <path
          d="M32 6 L41 11 L51 11 L54 21 L60 30 L55 39 L55 49 L45 53 L36 59 L28 53 L18 53 L13 44 L8 35 L13 25 L13 15 L23 11 Z"
          fill={actualFill}
          stroke={actualStroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === 'diamond') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <polygon
          points="32,6 56,28 32,58 8,28"
          fill={actualFill}
          stroke={actualStroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === 'compass') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <polygon
          points="32,5 54,18 54,46 32,59 10,46 10,18"
          fill={actualFill}
          stroke={actualStroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // medal (default)
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="24"
        fill={actualFill}
        stroke={actualStroke}
        strokeWidth="3.2"
      />
      <circle
        cx="32"
        cy="32"
        r="19"
        fill="none"
        stroke={actualStroke}
        strokeWidth="1.4"
        strokeDasharray="3 3"
        opacity="0.6"
      />
    </svg>
  );
}

export function LalaAchievementBadges() {
  const { activeAvatarMeta, activeProfile } = useProgress();
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);
  const [poppedBadgeId, setPoppedBadgeId] = useState<string | null>(null);

  const achievementStats = activeProfile.achievementStats ?? {
    totalCorrectAnswers: 0,
    currentPerfectSessionStreak: 0,
    bestPerfectSessionStreak: 0,
  };

  const statuses = getAchievementBadgeStatuses(activeProfile.unlockedAchievementBadges, {
    completedSessionsCount: activeProfile.completedSessionsCount,
    achievementStats,
    operationStats: activeProfile.operationStats,
  });

  const unlockedCount = statuses.filter((s) => s.unlocked).length;
  const selectedStatus = statuses.find((s) => s.badge.id === selectedBadgeId) ?? null;

  const handleBadgeClick = (badgeId: string, unlocked: boolean, idx: number) => {
    setSelectedBadgeId((prev) => (prev === badgeId ? null : badgeId));
    if (unlocked) {
      setPoppedBadgeId(badgeId);
      audioManager.playStickerChime(idx);
      window.setTimeout(() => {
        setPoppedBadgeId((curr) => (curr === badgeId ? null : curr));
      }, 620);
    } else {
      audioManager.playLockedStickerTap();
    }
  };

  return (
    <div className="border-t border-[#E6EEF8] pt-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
          <h3 className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
            Badge Prestasi Lala
          </h3>
        </div>

        <span className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
          <span className="font-extrabold text-[#3B66F5]">
            {unlockedCount}/{ACHIEVEMENT_BADGES.length}
          </span>{' '}
          terbuka · {achievementStats.totalCorrectAnswers} soal benar
        </span>
      </div>

      {/* Grid 6 Badge Prestasi Visual dengan Efek Hover Animasi */}
      <div
        role="list"
        aria-label={`Koleksi Badge Prestasi Lala untuk ${activeAvatarMeta.name}`}
        className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
      >
        {statuses.map((item, idx) => {
          const { badge, unlocked, current, target, progressPct } = item;
          const isSelected = selectedBadgeId === badge.id;
          const isPopping = poppedBadgeId === badge.id;

          return (
            <button
              key={badge.id}
              type="button"
              role="listitem"
              onClick={() => handleBadgeClick(badge.id, unlocked, idx)}
              aria-pressed={isSelected}
              aria-label={`${badge.name}: ${
                unlocked
                  ? 'Sudah terbuka'
                  : `Terkunci, kemajuan ${current} dari ${target} ${badge.unitLabel}`
              }`}
              className={`achievement-badge-card group relative flex h-full flex-col items-center justify-between overflow-hidden rounded-2xl border p-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer ${
                unlocked
                  ? isSelected
                    ? 'border-[#3B66F5] bg-[#F2F6FF]'
                    : 'border-[#DCE6FA] bg-[#F8FBFF] hover:border-[#93B4F7]'
                  : isSelected
                    ? 'border-[#93B4F7] bg-[#F2F6FF]'
                    : 'border-[#DCE6FA] bg-[#F8FAFC] hover:border-[#93B4F7]'
              }`}
            >
              {/* Glossy Sheen Sweep on Hover for Unlocked Badges */}
              {unlocked && (
                <span
                  aria-hidden="true"
                  className="achievement-badge-sheen pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                />
              )}

              {/* Medallion SVG + Floating Sparkles on Hover */}
              <div className="relative flex h-13 w-13 items-center justify-center">
                {unlocked && (
                  <>
                    <svg
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      className="achievement-badge-spark pointer-events-none absolute -top-1 -left-1.5 h-3.5 w-3.5 text-[#F59E0B]"
                    >
                      <path
                        fill="currentColor"
                        d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z"
                      />
                    </svg>
                    <svg
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      className="achievement-badge-spark pointer-events-none absolute -top-0.5 -right-1.5 h-3 w-3 text-[#3B66F5]"
                      style={{ transitionDelay: '45ms' }}
                    >
                      <path
                        fill="currentColor"
                        d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z"
                      />
                    </svg>
                  </>
                )}

                <div
                  className={`achievement-badge-emblem relative flex h-12 w-12 items-center justify-center ${
                    isPopping ? 'animate-sticker-pop-joy' : ''
                  }`}
                >
                  <EmblemBackdropSvg
                    shape={badge.shape}
                    fill={badge.emblemFill}
                    stroke={badge.emblemStroke}
                    unlocked={unlocked}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute text-xl leading-none select-none ${
                      unlocked ? '' : 'opacity-35 grayscale'
                    }`}
                  >
                    {badge.emoji}
                  </span>
                </div>

                {/* Dual-coded status indicator (Check vs Lock) */}
                {unlocked ? (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#15803D] text-white shadow-2xs"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3.2]" />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#C9D8F6] bg-[#DCE6FA] text-[#475569]"
                  >
                    <Lock className="h-2.5 w-2.5 stroke-[2.6]" />
                  </span>
                )}
              </div>

              <span
                className={`mt-1.5 text-[11px] font-extrabold leading-tight sm:text-xs ${
                  unlocked ? 'text-[#1E2B48]' : 'text-[#475569]'
                }`}
              >
                {badge.name}
              </span>

              {unlocked ? (
                <span className="mt-0.5 text-[10px] font-extrabold text-[#15803D]">
                  ✓ Terbuka
                </span>
              ) : (
                <div className="mt-1.5 w-full">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2ECFC]">
                    <div
                      className="h-full rounded-full bg-[#93B4F7] transition-all duration-300"
                      style={{ width: `${Math.max(progressPct > 0 ? 8 : 0, progressPct)}%` }}
                    />
                  </div>
                  <span className="mt-0.5 block text-[10px] font-bold text-[#64748B] tabular-nums">
                    {current}/{target} {badge.unitLabel}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Detail Singkat Saat Badge Diketuk */}
      {selectedStatus && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold leading-relaxed ${
            selectedStatus.unlocked
              ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#14532D]'
              : 'border-[#DCE6FA] bg-[#F8FBFF] text-[#475569]'
          }`}
        >
          <span className="font-extrabold">
            {selectedStatus.badge.emoji} {selectedStatus.badge.name}:
          </span>{' '}
          {selectedStatus.unlocked ? (
            selectedStatus.badge.unlockedMessage
          ) : (
            <span className="tabular-nums">
              {selectedStatus.badge.requirementLabel} ({selectedStatus.current}/
              {selectedStatus.target} {selectedStatus.badge.unitLabel}).
            </span>
          )}
        </div>
      )}
    </div>
  );
}
