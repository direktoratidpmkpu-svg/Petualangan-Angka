import React, { useEffect, useRef, useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { STAR_MAP_MILESTONES } from '../constants/avatars';
import { audioManager } from '../utils/audioManager';

interface StarMapPanelProps {
  totalStars: number;
  stickers: Record<string, boolean>;
  avatarName?: string;
}

interface StickerStoryMeta {
  unlockedMessage: string;
  sparkleIcons: readonly [string, string, string];
  badgeTint: string;
}

const STICKER_STORY_META: Record<string, StickerStoryMeta> = {
  'kebun-apel': {
    unlockedMessage:
      'Yey! Stiker Kebun Apel sudah terbuka! Pohon apelnya berbuah manis karena kamu rajin berhitung.',
    sparkleIcons: ['🍎', '✨', '⭐'],
    badgeTint: 'bg-[#DCFCE7] ring-[#4ADE80]',
  },
  'hutan-ceria': {
    unlockedMessage:
      'Hebat! Stiker Hutan Ceria sudah milikmu! Teman-teman di hutan ikut bersorak gembira untukmu.',
    sparkleIcons: ['🍃', '✨', '🌟'],
    badgeTint: 'bg-[#D1FAE5] ring-[#34D399]',
  },
  'taman-bintang': {
    unlockedMessage:
      'Luar biasa! Stiker Taman Bintang bersinar terang! Kamu penjelajah angka yang sabar dan tekun.',
    sparkleIcons: ['✨', '⭐', '🎉'],
    badgeTint: 'bg-[#FEF3C7] ring-[#FBBF24]',
  },
};

export function StarMapPanel({ totalStars, stickers, avatarName }: StarMapPanelProps) {
  const [activeStickerId, setActiveStickerId] = useState<string | null>(null);
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const [animatingUnlocked, setAnimatingUnlocked] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    emoji: string;
    message: string;
    unlocked: boolean;
  } | null>(null);

  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  // Reset selected sticker banner gently when avatar switches or progress resets
  useEffect(() => {
    setActiveStickerId(null);
    setFeedbackBanner(null);
  }, [avatarName, totalStars]);

  const unlockedCount = STAR_MAP_MILESTONES.filter(
    (m) => Boolean(stickers[m.id]) || totalStars >= m.requiredStars
  ).length;

  const handleTapSticker = (milestoneId: string, index: number) => {
    const milestone = STAR_MAP_MILESTONES[index];
    if (!milestone) return;

    const unlocked = Boolean(stickers[milestone.id]) || totalStars >= milestone.requiredStars;
    const remaining = Math.max(0, milestone.requiredStars - totalStars);
    const meta = STICKER_STORY_META[milestone.id];

    setActiveStickerId(milestone.id);
    setAnimatingUnlocked(unlocked);
    setAnimatingId(null);
    setTapCount((prev) => prev + 1);

    // Re-trigger CSS animation cleanly on repeated rapid taps
    window.requestAnimationFrame(() => {
      setAnimatingId(milestone.id);
    });

    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      setAnimatingId(null);
    }, 820);

    if (unlocked) {
      audioManager.playStickerChime(index);
      setFeedbackBanner({
        emoji: milestone.emoji,
        message:
          meta?.unlockedMessage ??
          `Yey! Stiker ${milestone.name} sudah kamu kumpulkan!`,
        unlocked: true,
      });
    } else {
      audioManager.playLockedStickerTap();
      setFeedbackBanner({
        emoji: milestone.emoji,
        message: `Stiker ${milestone.name} tinggal ${remaining} bintang lagi. Yuk, bermain pelan-pelan bersama Lala!`,
        unlocked: false,
      });
    }
  };

  return (
    <section
      aria-labelledby="peta-bintang-heading"
      className="rounded-2xl border border-[#CBEED9] bg-[#EFFAF3] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            id="peta-bintang-heading"
            className="text-sm font-extrabold text-[#14532D] sm:text-base"
          >
            Peta bintang &amp; stiker{avatarName ? ` · ${avatarName}` : ''}
          </h2>
        </div>
        <span className="text-xs font-extrabold text-[#15803D] tabular-nums">
          ★ {totalStars} · {unlockedCount}/{STAR_MAP_MILESTONES.length} stiker
        </span>
      </div>

      <p className="mt-1 text-xs font-semibold text-[#166534]/85">
        {unlockedCount > 0
          ? 'Ketuk stiker yang sudah terbuka untuk melihat kejutan bunyi dan kilau ceria!'
          : 'Kumpulkan bintang dari latihan untuk membuka stiker interaktif di bawah ini.'}
      </p>

      {/* 3 interactive sticker milestones connected with dashed lines */}
      <div className="relative mt-4">
        {/* Horizontal dashed connector line on sm+ */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-9 right-12 left-12 hidden border-t-2 border-dashed border-[#86EFAC] sm:block"
        />

        <ol className="relative grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {STAR_MAP_MILESTONES.map((milestone, index) => {
            const unlocked =
              Boolean(stickers[milestone.id]) || totalStars >= milestone.requiredStars;
            const remaining = Math.max(0, milestone.requiredStars - totalStars);
            const isSelected = activeStickerId === milestone.id;
            const isAnimating = animatingId === milestone.id;
            const meta = STICKER_STORY_META[milestone.id];

            return (
              <li key={milestone.id} className="relative">
                {/* Vertical dashed connector on mobile between items */}
                {index < STAR_MAP_MILESTONES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3.5 left-8 h-3.5 border-l-2 border-dashed border-[#86EFAC] sm:hidden"
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleTapSticker(milestone.id, index)}
                  aria-label={
                    unlocked
                      ? `Stiker ${milestone.name} sudah terbuka. Ketuk untuk bunyi dan animasi ceria.`
                      : `Stiker ${milestone.name} belum terbuka. Kurang ${remaining} bintang lagi.`
                  }
                  className={`group relative flex min-h-[76px] w-full flex-row items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer sm:flex-col sm:gap-2 sm:px-3 sm:py-3.5 sm:text-center ${
                    unlocked
                      ? isSelected
                        ? 'border-[#22C55E] bg-white shadow-sm ring-2 ring-[#86EFAC]/70'
                        : 'border-[#86EFAC] bg-white shadow-2xs hover:-translate-y-0.5 hover:border-[#4ADE80] hover:shadow-sm active:scale-[0.98]'
                      : isSelected
                        ? 'border-[#A7DFC0] bg-white/95'
                        : 'border-[#D1EFE0] bg-white/75 hover:bg-white/90 active:scale-[0.99]'
                  }`}
                >
                  <div
                    className={`relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-2xl transition-transform ${
                      unlocked
                        ? `${meta?.badgeTint ?? 'bg-[#DCFCE7] ring-[#4ADE80]'} ring-2`
                        : 'bg-[#EFFAF3] opacity-80'
                    }`}
                  >
                    {/* Floating sparkle burst when tapping an unlocked sticker */}
                    {isAnimating && animatingUnlocked && (
                      <span
                        key={`${milestone.id}-burst-${tapCount}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-visible"
                      >
                        <span
                          className="animate-sticker-sparkle-float absolute -top-3 -left-2 text-sm"
                          style={{ animationDelay: '0ms' }}
                        >
                          {meta?.sparkleIcons[0] ?? '✨'}
                        </span>
                        <span
                          className="animate-sticker-sparkle-float absolute -top-4 right-0 text-sm"
                          style={{ animationDelay: '90ms' }}
                        >
                          {meta?.sparkleIcons[1] ?? '⭐'}
                        </span>
                        <span
                          className="animate-sticker-sparkle-float absolute -right-2 bottom-0 text-xs"
                          style={{ animationDelay: '160ms' }}
                        >
                          {meta?.sparkleIcons[2] ?? '✨'}
                        </span>
                      </span>
                    )}

                    <span
                      key={isAnimating ? `${milestone.id}-anim-${tapCount}` : milestone.id}
                      aria-hidden="true"
                      className={`inline-block ${
                        isAnimating
                          ? animatingUnlocked
                            ? 'animate-sticker-pop-joy'
                            : 'animate-sticker-gentle-wiggle'
                          : unlocked
                            ? 'group-hover:scale-110 transition-transform duration-150'
                            : 'grayscale-[35%]'
                      }`}
                    >
                      {milestone.emoji}
                    </span>

                    {unlocked ? (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#15803D] text-white shadow-xs"
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#CBD5E1] text-[#475569]"
                      >
                        <Lock className="h-2.5 w-2.5 stroke-[2.8]" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 sm:flex-none">
                    <p className="text-sm font-extrabold text-[#1E2B48] leading-tight">
                      {milestone.name}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#64748B] tabular-nums">
                      ★ {milestone.requiredStars} bintang
                    </p>

                    {unlocked ? (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>Ketuk stiker!</span>
                      </span>
                    ) : (
                      <p className="mt-1 text-[11px] font-bold text-[#64748B] tabular-nums">
                        Kurang {remaining} bintang lagi
                      </p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Cheerful interactive message bar when a sticker is tapped */}
      {feedbackBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3.5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold leading-relaxed sm:text-sm ${
            feedbackBanner.unlocked
              ? 'border-[#86EFAC] bg-white text-[#14532D] shadow-2xs'
              : 'border-[#D1EFE0] bg-white/80 text-[#475569]'
          }`}
        >
          <span aria-hidden="true" className="text-lg shrink-0">
            {feedbackBanner.emoji}
          </span>
          <p>{feedbackBanner.message}</p>
        </div>
      )}
    </section>
  );
}
