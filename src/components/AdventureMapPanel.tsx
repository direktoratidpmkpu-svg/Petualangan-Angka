import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Compass, Lock, Sparkles, Square, Volume2 } from 'lucide-react';
import {
  ADVENTURE_ISLANDS,
  getLatestUnlockedIsland,
  getNextLockedIsland,
  getUnlockedIslandCount,
  TOTAL_ADVENTURE_ISLANDS,
  type AdventureIsland,
  type AdventureIslandVariant,
} from '../constants/adventureMap';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import { audioManager, isSpeechSynthesisSupported } from '../utils/audioManager';
import { AvatarPortrait } from './AvatarPortrait';

/** Curved sea path segments: index 0 = Dermaga -> Pulau 1, ..., index 7 = Pulau 7 -> Pulau 8 */
const SEA_ROUTE_SEGMENTS: readonly string[] = [
  'M 64 152 Q 112 114 165 128',
  'M 165 128 Q 268 74 375 96',
  'M 375 96 Q 488 78 595 120',
  'M 595 120 Q 715 110 795 168',
  'M 795 168 Q 852 252 720 325',
  'M 720 325 Q 618 378 515 348',
  'M 515 348 Q 410 302 305 322',
  'M 305 322 Q 208 368 112 334',
];

const START_DOCK = { x: 64, y: 152 };

/** Bespoke handcrafted SVG landmarks for each of the 8 islands */
function IslandArtwork({
  variant,
  unlocked,
}: {
  variant: AdventureIslandVariant;
  unlocked: boolean;
}) {
  const sandFill = unlocked ? '#FDE68A' : '#CBD5E1';
  const hillFill = unlocked ? '#4ADE80' : '#94A3B8';
  const hillDark = unlocked ? '#22C55E' : '#64748B';

  return (
    <g>
      {/* Gentle ocean water ripple under the island */}
      <ellipse
        cx="0"
        cy="20"
        rx="44"
        ry="14"
        fill="rgba(255,255,255,0.28)"
      />
      {/* Warm sandy shore */}
      <ellipse cx="0" cy="14" rx="36" ry="12" fill={sandFill} />
      {/* Green landmass mound */}
      <path
        d="M -31 12 Q -18 -14 0 -10 Q 18 -14 31 12 Q 0 20 -31 12 Z"
        fill={hillFill}
      />
      <path
        d="M -26 12 Q -8 2 14 14 Q 0 18 -26 12 Z"
        fill={hillDark}
        opacity="0.35"
      />

      {/* Bespoke landmark per island (visible in full color when unlocked, veiled silhouette when locked) */}
      <g opacity={unlocked ? 1 : 0.45}>
        {variant === 'apel' && (
          <g>
            {/* Cozy tiny house */}
            <rect x="-18" y="-3" width="12" height="10" rx="1.5" fill={unlocked ? '#FFF7ED' : '#E2E8F0'} />
            <polygon points="-20,-3 -12,-11 -4,-3" fill={unlocked ? '#EF4444' : '#64748B'} />
            {/* Apple tree */}
            <rect x="7" y="-8" width="4" height="15" rx="1" fill={unlocked ? '#92400E' : '#64748B'} />
            <circle cx="9" cy="-14" r="10" fill={unlocked ? '#16A34A' : '#64748B'} />
            {unlocked && (
              <>
                <circle cx="5" cy="-15" r="2.2" fill="#EF4444" />
                <circle cx="13" cy="-13" r="2.2" fill="#EF4444" />
                <circle cx="9" cy="-19" r="2" fill="#EF4444" />
              </>
            )}
          </g>
        )}

        {variant === 'pelangi' && (
          <g>
            {/* Multi-band rainbow arch */}
            <path
              d="M -22 4 A 22 22 0 0 1 22 4"
              fill="none"
              stroke={unlocked ? '#F43F5E' : '#64748B'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M -18 4 A 18 18 0 0 1 18 4"
              fill="none"
              stroke={unlocked ? '#F59E0B' : '#94A3B8'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M -14 4 A 14 14 0 0 1 14 4"
              fill="none"
              stroke={unlocked ? '#38BDF8' : '#CBD5E1'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="-21" cy="5" r="5" fill="#FFFFFF" />
            <circle cx="21" cy="5" r="5" fill="#FFFFFF" />
          </g>
        )}

        {variant === 'bambu' && (
          <g>
            {/* Tall jointed bamboo stalks */}
            <rect x="-14" y="-22" width="4" height="28" rx="2" fill={unlocked ? '#15803D' : '#64748B'} />
            <rect x="-5" y="-26" width="4.5" height="32" rx="2" fill={unlocked ? '#16A34A' : '#64748B'} />
            <rect x="6" y="-19" width="4" height="25" rx="2" fill={unlocked ? '#22C55E' : '#64748B'} />
            {/* Tiny waterfall stream */}
            <path
              d="M 14 0 Q 19 8 15 16"
              fill="none"
              stroke={unlocked ? '#38BDF8' : '#CBD5E1'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {unlocked && (
              <>
                <ellipse cx="-16" cy="-16" rx="5" ry="2" transform="rotate(-25 -16 -16)" fill="#4ADE80" />
                <ellipse cx="1" cy="-21" rx="5" ry="2" transform="rotate(20 1 -21)" fill="#4ADE80" />
              </>
            )}
          </g>
        )}

        {variant === 'karang' && (
          <g>
            {/* Striped coastal lighthouse */}
            <polygon points="-7,7 -4,-19 4,-19 7,7" fill="#FFFFFF" />
            <rect x="-5.5" y="-12" width="11" height="4.5" fill={unlocked ? '#EF4444' : '#64748B'} />
            <rect x="-6.3" y="-2" width="12.6" height="4.5" fill={unlocked ? '#EF4444' : '#64748B'} />
            <rect x="-5" y="-24" width="10" height="5" rx="1.5" fill={unlocked ? '#FACC15' : '#CBD5E1'} />
            <polygon points="-6,-24 0,-30 6,-24" fill={unlocked ? '#DC2626' : '#64748B'} />
            {unlocked && (
              <circle cx="0" cy="-21.5" r="7" fill="#FEF08A" opacity="0.45" />
            )}
          </g>
        )}

        {variant === 'kincir' && (
          <g>
            {/* Charming windmill tower */}
            <polygon points="-8,8 -4,-14 4,-14 8,8" fill={unlocked ? '#F97316' : '#64748B'} />
            <circle cx="0" cy="-14" r="3" fill={unlocked ? '#FEF3C7' : '#CBD5E1'} />
            {/* Cross blades */}
            <g stroke={unlocked ? '#FFFBEB' : '#CBD5E1'} strokeWidth="2.8" strokeLinecap="round">
              <line x1="-13" y1="-25" x2="13" y2="-3" />
              <line x1="13" y1="-25" x2="-13" y2="-3" />
            </g>
            {/* Sunflowers */}
            {unlocked && (
              <>
                <circle cx="-16" cy="5" r="4" fill="#FACC15" />
                <circle cx="-16" cy="5" r="1.8" fill="#78350F" />
                <circle cx="16" cy="5" r="4" fill="#FACC15" />
                <circle cx="16" cy="5" r="1.8" fill="#78350F" />
              </>
            )}
          </g>
        )}

        {variant === 'awan' && (
          <g>
            {/* Fluffy clouds at peak */}
            <circle cx="-12" cy="4" r="7" fill="#FFFFFF" />
            <circle cx="0" cy="2" r="8.5" fill="#FFFFFF" />
            <circle cx="13" cy="4" r="7" fill="#FFFFFF" />
            {/* Hot air balloon hovering above */}
            <ellipse cx="0" cy="-19" rx="10" ry="11.5" fill={unlocked ? '#EC4899' : '#64748B'} />
            <path
              d="M 0 -30.5 Q 5 -19 0 -7.5 Q -5 -19 0 -30.5 Z"
              fill={unlocked ? '#FACC15' : '#94A3B8'}
            />
            <rect x="-3" y="-5" width="6" height="4" rx="1" fill={unlocked ? '#92400E' : '#475569'} />
          </g>
        )}

        {variant === 'kastil' && (
          <g>
            {/* Twin-turret Star Castle */}
            <rect x="-15" y="-12" width="30" height="19" rx="2" fill={unlocked ? '#E0E7FF' : '#CBD5E1'} />
            <rect x="-17" y="-20" width="8" height="27" rx="1" fill={unlocked ? '#C7D2FE' : '#94A3B8'} />
            <rect x="9" y="-20" width="8" height="27" rx="1" fill={unlocked ? '#C7D2FE' : '#94A3B8'} />
            <polygon points="-18,-20 -13,-29 -8,-20" fill={unlocked ? '#3B66F5' : '#64748B'} />
            <polygon points="8,-20 13,-29 18,-20" fill={unlocked ? '#3B66F5' : '#64748B'} />
            <path d="M -4 7 L -4 -2 A 4 4 0 0 1 4 -2 L 4 7 Z" fill={unlocked ? '#7C3AED' : '#64748B'} />
            {unlocked && (
              <polygon
                points="0,-27 1.8,-22.5 6.5,-22.5 2.7,-19.8 4,-15.5 0,-18 -4,-15.5 -2.7,-19.8 -6.5,-22.5 -1.8,-22.5"
                fill="#FACC15"
              />
            )}
          </g>
        )}

        {variant === 'galaksi' && (
          <g>
            {/* Golden Star Observatory Dome */}
            <path
              d="M -16 8 A 16 16 0 0 1 16 8 Z"
              fill={unlocked ? '#6366F1' : '#64748B'}
            />
            <path
              d="M -12 8 A 12 12 0 0 1 12 8 Z"
              fill={unlocked ? '#818CF8' : '#94A3B8'}
            />
            {/* Floating ringed planet above */}
            <circle cx="0" cy="-19" r="8.5" fill={unlocked ? '#F59E0B' : '#94A3B8'} />
            <ellipse
              cx="0"
              cy="-19"
              rx="17"
              ry="4.2"
              transform="rotate(-14 0 -19)"
              fill="none"
              stroke={unlocked ? '#FEF08A' : '#CBD5E1'}
              strokeWidth="2.6"
            />
          </g>
        )}
      </g>

      {/* Soft mist veil & lock badge when locked */}
      {!unlocked && (
        <g>
          <circle cx="-16" cy="-4" r="9" fill="rgba(255,255,255,0.55)" />
          <circle cx="15" cy="-6" r="8" fill="rgba(255,255,255,0.52)" />
          <circle cx="0" cy="-10" r="10.5" fill="rgba(15,23,42,0.72)" />
          <rect x="-4.5" y="-10" width="9" height="7" rx="1.5" fill="#FDE68A" />
          <path
            d="M -3 -10 V -12.8 A 3 3 0 0 1 3 -12.8 V -10"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="1.8"
          />
        </g>
      )}
    </g>
  );
}

/** Tiny illustrated Lala sailboat bobbing beside the current active island */
function LalaSailboat({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`} aria-hidden="true">
      <g className="animate-map-boat">
        {/* Water reflection */}
        <ellipse cx="0" cy="12" rx="14" ry="3.5" fill="rgba(255,255,255,0.45)" />
        {/* Wooden boat hull */}
        <path d="M -13 4 L 13 4 L 9 11 L -9 11 Z" fill="#B45309" stroke="#78350F" strokeWidth="1" />
        {/* Mast */}
        <line x1="0" y1="4" x2="0" y2="-16" stroke="#78350F" strokeWidth="2" />
        {/* Crisp white & coral sail */}
        <path d="M 1 -15 L 14 1 L 1 1 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
        <path d="M -1 -12 L -10 1 L -1 1 Z" fill="#F43F5E" />
        {/* Tiny golden pennant */}
        <polygon points="0,-17 6,-15 0,-13" fill="#FACC15" />
      </g>
    </g>
  );
}

export function AdventureMapPanel() {
  const { activeAvatarId, activeAvatarMeta, activeProfile, updateCompanionSettings } =
    useProgress();
  const completedSessions = activeProfile.completedSessionsCount;
  const { soundEnabled } = activeProfile.companionSettings;

  const unlockedCount = getUnlockedIslandCount(completedSessions);
  const latestUnlocked = getLatestUnlockedIsland(completedSessions);
  const nextLocked = getNextLockedIsland(completedSessions);

  // Default selected island: the newest unlocked island, or Pulau 1 if 0 sessions yet
  const defaultIslandId = latestUnlocked?.id ?? ADVENTURE_ISLANDS[0].id;
  const [selectedIslandId, setSelectedIslandId] = useState<string>(defaultIslandId);
  const [isSpeakingStory, setIsSpeakingStory] = useState(false);

  // Keep default selection synced when switching avatar or completing a new session
  useEffect(() => {
    setSelectedIslandId(latestUnlocked?.id ?? ADVENTURE_ISLANDS[0].id);
    setIsSpeakingStory(false);
  }, [activeAvatarId, latestUnlocked?.id]);

  const selectedIsland: AdventureIsland = useMemo(
    () =>
      ADVENTURE_ISLANDS.find((item) => item.id === selectedIslandId) ??
      ADVENTURE_ISLANDS[0],
    [selectedIslandId]
  );

  const selectedIsUnlocked = completedSessions >= selectedIsland.requiredSessions;
  const sessionsRemaining = Math.max(
    0,
    selectedIsland.requiredSessions - completedSessions
  );

  const progressPercent = Math.round((unlockedCount / TOTAL_ADVENTURE_ISLANDS) * 100);

  // Sailboat position: at Start Dock if 0 sessions, otherwise docked beside latest unlocked island
  const boatPos = latestUnlocked
    ? {
        x: latestUnlocked.x + (latestUnlocked.x > 650 ? -48 : 48),
        y: latestUnlocked.y + 8,
      }
    : { x: START_DOCK.x + 28, y: START_DOCK.y + 22 };

  const handleSelectIsland = useCallback(
    (island: AdventureIsland, index: number) => {
      setSelectedIslandId(island.id);
      audioManager.stopVoicePlayback();
      setIsSpeakingStory(false);

      const unlocked = completedSessions >= island.requiredSessions;
      if (unlocked) {
        audioManager.playStickerChime(index);
      } else {
        audioManager.playLockedStickerTap();
      }
    },
    [completedSessions]
  );

  const handleToggleNarrateStory = () => {
    if (isSpeakingStory) {
      audioManager.stopVoicePlayback();
      setIsSpeakingStory(false);
      return;
    }
    if (!soundEnabled) {
      audioManager.setEnabled(true);
      updateCompanionSettings({ soundEnabled: true });
    }
    const text = selectedIsUnlocked
      ? `${selectedIsland.name}. ${selectedIsland.storyUnlocked}`
      : `${selectedIsland.name} masih tertutup awan. Selesaikan ${sessionsRemaining} sesi belajar lagi untuk berlayar ke sana bersama Lala!`;

    void audioManager.speakLalaQuestion(text, {
      callbacks: {
        onStart: () => setIsSpeakingStory(true),
        onEnd: () => setIsSpeakingStory(false),
      },
    });
  };

  const canSpeak = isSpeechSynthesisSupported();

  return (
    <section
      id="peta-petualangan"
      aria-labelledby="peta-petualangan-heading"
      className="rounded-3xl border border-[#DCE6FA] bg-white p-4 shadow-[0_6px_0_0_#D8E4FA] sm:p-6"
    >
      {/* Clean Header & Unboxed Metadata */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#3B66F5]">
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Peta Petualangan Lala</span>
          </div>
          <h2
            id="peta-petualangan-heading"
            className="mt-1 text-xl font-black tracking-tight text-[#1E2B48] sm:text-2xl"
          >
            Jelajahi {TOTAL_ADVENTURE_ISLANDS} Pulau Angka
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#5B6B84] tabular-nums">
          <span className="text-[#15803D]">
            {unlockedCount}/{TOTAL_ADVENTURE_ISLANDS} pulau terbuka
          </span>
          <span aria-hidden="true">·</span>
          <span>{completedSessions} sesi selesai</span>
        </div>
      </div>

      {/* Slim Voyage Progress Bar */}
      <div className="mt-3.5">
        <div
          role="progressbar"
          aria-valuenow={unlockedCount}
          aria-valuemin={0}
          aria-valuemax={TOTAL_ADVENTURE_ISLANDS}
          aria-label={`Progres Peta Petualangan: ${unlockedCount} dari ${TOTAL_ADVENTURE_ISLANDS} pulau terbuka`}
          className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF4FD]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3B66F5] via-[#22C55E] to-[#F59E0B] transition-all duration-500"
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#5B6B84]">
          {nextLocked
            ? `Selesaikan 1 sesi belajar lagi untuk membuka ${nextLocked.name} ${nextLocked.emoji}!`
            : `Luar biasa! ${activeAvatarMeta.name} telah membuka semua ${TOTAL_ADVENTURE_ISLANDS} pulau di Peta Petualangan Lala!`}
        </p>
      </div>

      {/* Interactive Handcrafted SVG Ocean Map */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-[#DCE6FA]">
        <svg
          viewBox="0 0 920 440"
          role="img"
          aria-label={`Peta Petualangan Lala dengan ${unlockedCount} dari ${TOTAL_ADVENTURE_ISLANDS} pulau yang sudah terbuka`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <linearGradient id="adventure-ocean-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--map-ocean-top)" />
              <stop offset="52%" stopColor="var(--map-ocean-mid)" />
              <stop offset="100%" stopColor="var(--map-ocean-bot)" />
            </linearGradient>
          </defs>

          {/* Layered Ocean Backdrop */}
          <rect x="0" y="0" width="920" height="440" fill="url(#adventure-ocean-grad)" />

          {/* Night / Space Twinkling Starlight */}
          <g style={{ opacity: 'var(--map-star-opacity)' }} aria-hidden="true">
            <circle cx="95" cy="48" r="2" fill="#FEF08A" />
            <circle cx="268" cy="40" r="1.8" fill="#E0E7FF" />
            <circle cx="485" cy="45" r="2.2" fill="#FEF08A" />
            <circle cx="710" cy="52" r="1.6" fill="#E0E7FF" />
            <circle cx="860" cy="82" r="2.2" fill="#FEF08A" />
            <circle cx="195" cy="240" r="1.8" fill="#E0E7FF" />
            <circle cx="445" cy="222" r="2" fill="#FEF08A" />
            <circle cx="640" cy="245" r="1.6" fill="#E0E7FF" />
            <circle cx="855" cy="395" r="2" fill="#FEF08A" />
          </g>

          {/* Gentle Decorative Sea Waves */}
          <g
            fill="none"
            stroke="var(--map-wave-stroke)"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M 110 218 Q 124 210 138 218 Q 152 226 166 218" />
            <path d="M 278 192 Q 292 184 306 192 Q 320 200 334 192" />
            <path d="M 466 218 Q 480 210 494 218 Q 508 226 522 218" />
            <path d="M 656 232 Q 670 224 684 232 Q 698 240 712 232" />
            <path d="M 218 402 Q 232 394 246 402 Q 260 410 274 402" />
            <path d="M 596 410 Q 610 402 624 410 Q 638 418 652 410" />
            <path d="M 792 64 Q 806 56 820 64 Q 834 72 848 64" />
          </g>

          {/* Subtle Vintage Compass Rose (Bottom-Right Corner) */}
          <g transform="translate(866, 386)" opacity="0.55" aria-hidden="true">
            <circle cx="0" cy="0" r="22" fill="none" stroke="var(--map-wave-stroke)" strokeWidth="1.5" />
            <polygon points="0,-19 4,0 0,4 -4,0" fill="#F59E0B" />
            <polygon points="0,19 4,0 0,-4 -4,0" fill="var(--map-label-text)" opacity="0.45" />
            <polygon points="19,0 0,4 -4,0 0,-4" fill="var(--map-label-text)" opacity="0.45" />
            <polygon points="-19,0 0,4 4,0 0,-4" fill="var(--map-label-text)" opacity="0.45" />
          </g>

          {/* Sweeping Curved Ocean Routes Connecting All Islands */}
          {SEA_ROUTE_SEGMENTS.map((d, idx) => {
            const targetSession = idx + 1;
            const isCompletedLeg = completedSessions >= targetSession;
            const isNextLeg = completedSessions + 1 === targetSession;

            return (
              <g key={`route-leg-${targetSession}`} aria-hidden="true">
                {isCompletedLeg && (
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                )}
                <path
                  d={d}
                  fill="none"
                  stroke={
                    isCompletedLeg
                      ? 'var(--map-route-done)'
                      : isNextLeg
                        ? 'var(--map-route-next)'
                        : 'var(--map-route-locked)'
                  }
                  strokeWidth={isCompletedLeg ? 4.5 : isNextLeg ? 3.5 : 2.8}
                  strokeDasharray={isCompletedLeg ? '10 6' : '6 8'}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Dermaga Awal (Starting Harbor on Left Edge) */}
          <g transform={`translate(${START_DOCK.x}, ${START_DOCK.y})`} aria-hidden="true">
            <ellipse cx="0" cy="10" rx="26" ry="9" fill="#FDE68A" />
            <rect x="-12" y="2" width="28" height="7" rx="2" fill="#B45309" />
            <line x1="-8" y1="9" x2="-8" y2="16" stroke="#78350F" strokeWidth="2.5" />
            <line x1="10" y1="9" x2="10" y2="16" stroke="#78350F" strokeWidth="2.5" />
            <line x1="-10" y1="2" x2="-10" y2="-16" stroke="#78350F" strokeWidth="2" />
            <polygon points="-9,-16 4,-12 -9,-8" fill="#3B66F5" />
            <rect
              x="-24"
              y="22"
              width="48"
              height="19"
              rx="9"
              fill="var(--map-label-bg)"
            />
            <text
              x="0"
              y="35"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill="var(--map-label-text)"
            >
              Mulai
            </text>
          </g>

          {/* 8 Interactive Illustrated Island Nodes */}
          {ADVENTURE_ISLANDS.map((island, index) => {
            const unlocked = completedSessions >= island.requiredSessions;
            const isSelected = selectedIsland.id === island.id;
            const isNextTarget = nextLocked?.id === island.id;
            const labelY = island.labelPosition === 'top' ? -44 : 42;

            return (
              <g
                key={island.id}
                transform={`translate(${island.x}, ${island.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${island.name} (Pulau ${island.order}): ${
                  unlocked
                    ? 'Sudah terbuka. Ketuk untuk melihat cerita Lala.'
                    : `Masih tertutup. Butuh ${Math.max(
                        0,
                        island.requiredSessions - completedSessions
                      )} sesi lagi.`
                }`}
                onClick={() => handleSelectIsland(island, index)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectIsland(island, index);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Inviting pulse ring on the very next island to unlock */}
                {isNextTarget && (
                  <circle
                    cx="0"
                    cy="2"
                    r="42"
                    fill="none"
                    stroke="var(--map-route-next)"
                    strokeWidth="3"
                    className="animate-map-beacon"
                    style={{ transformOrigin: '0px 2px' }}
                  />
                )}

                {/* Active selection highlight ring */}
                {isSelected && (
                  <circle
                    cx="0"
                    cy="2"
                    r="44"
                    fill="rgba(255, 255, 255, 0.22)"
                    stroke={unlocked ? '#F59E0B' : '#3B66F5'}
                    strokeWidth="3.5"
                  />
                )}

                {/* Illustrated Island Artwork */}
                <IslandArtwork variant={island.variant} unlocked={unlocked} />

                {/* Session Order Number Medallion (Top-Right of Island) */}
                <g transform="translate(26, -18)">
                  <circle
                    cx="0"
                    cy="0"
                    r="11"
                    fill={unlocked ? '#15803D' : '#475569'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="3.8"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    {unlocked ? '✓' : island.order}
                  </text>
                </g>

                {/* Crisp Readable Island Nameplate */}
                <g transform={`translate(0, ${labelY})`}>
                  <rect
                    x="-54"
                    y="-11"
                    width="108"
                    height="22"
                    rx="10"
                    fill="var(--map-label-bg)"
                    stroke={isSelected ? (unlocked ? '#F59E0B' : '#3B66F5') : 'transparent'}
                    strokeWidth="1.8"
                  />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill="var(--map-label-text)"
                  >
                    {island.shortName}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Lala's Animated Sailboat at Current Progress Point */}
          <LalaSailboat x={boatPos.x} y={boatPos.y} />
        </svg>
      </div>

      {/* Selected Island Story & Action Strip (integrated cleanly below the map) */}
      <div className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-[#E2ECFC] bg-[#F7FAFF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <AvatarPortrait
              avatarId={activeAvatarId}
              equipped={activeProfile.avatarWardrobe?.equipped}
              size="md"
            />
            <span
              aria-hidden="true"
              className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#DCE6FA] bg-white text-sm shadow-2xs"
            >
              {selectedIsland.emoji}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="text-[#1E2B48] sm:text-sm">
                {selectedIsland.order}. {selectedIsland.name}
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              {selectedIsUnlocked ? (
                <span className="inline-flex items-center gap-1 text-[#15803D]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Terbuka (Sesi ke-{selectedIsland.requiredSessions})</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#9A6316]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Butuh {sessionsRemaining} sesi lagi</span>
                </span>
              )}
            </div>

            <p className="mt-1 text-xs font-semibold leading-relaxed text-[#5B6B84] sm:text-[13px]">
              {selectedIsUnlocked
                ? selectedIsland.storyUnlocked
                : selectedIsland.storyLocked}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {canSpeak && (
            <button
              type="button"
              onClick={handleToggleNarrateStory}
              aria-pressed={isSpeakingStory}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap ${
                isSpeakingStory
                  ? 'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]'
                  : 'border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93C5FD] hover:bg-[#EFF6FF]'
              }`}
            >
              {isSpeakingStory ? (
                <>
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>Berhenti</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                  <span>Dengar Cerita</span>
                </>
              )}
            </button>
          )}

          <AppLink
            to="/penjaga-angka"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-2 text-xs font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] whitespace-nowrap"
          >
            <span>Misi Penjaga Angka</span>
          </AppLink>

          <AppLink
            to={selectedIsland.recommendedRoute}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            {selectedIsUnlocked ? (
              <>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Main {selectedIsland.recommendedModeLabel}</span>
              </>
            ) : (
              <>
                <span>Berlayar Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </AppLink>
        </div>
      </div>
    </section>
  );
}
