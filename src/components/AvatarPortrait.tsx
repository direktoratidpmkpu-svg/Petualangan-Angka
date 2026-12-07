import React from 'react';
import { AVATARS } from '../constants/avatars';
import type { AvatarId, EquippedAvatarAccessories } from '../types/app';

export type AvatarPortraitSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarPortraitProps {
  avatarId: AvatarId;
  equipped?: EquippedAvatarAccessories | null;
  size?: AvatarPortraitSize;
  className?: string;
}

const SIZE_MAP: Record<
  AvatarPortraitSize,
  { box: string; emoji: string; ring: string }
> = {
  xs: { box: 'h-7 w-7', emoji: 'text-[17px]', ring: 'border' },
  sm: { box: 'h-9 w-9', emoji: 'text-[22px]', ring: 'border' },
  md: { box: 'h-13 w-13', emoji: 'text-[31px]', ring: 'border-2' },
  lg: { box: 'h-20 w-20', emoji: 'text-[46px]', ring: 'border-2' },
  xl: { box: 'h-28 w-28 sm:h-32 sm:w-32', emoji: 'text-[64px] sm:text-[74px]', ring: 'border-2' },
};

const AVATAR_SURFACE: Record<AvatarId, string> = {
  kucing: 'bg-[#FFF7ED] border-[#FDBA74]',
  beruang: 'bg-[#FEF3C7] border-[#FCD34D]',
  panda: 'bg-[#ECFDF5] border-[#6EE7B7]',
  rubah: 'bg-[#EFF6FF] border-[#93C5FD]',
};

function renderOutfitSvg(outfitId: string | null) {
  if (!outfitId) return null;

  if (outfitId === 'syal-ceria') {
    return (
      <g>
        {/* Warm wrap-around collar scarf */}
        <path
          d="M22 76 Q50 86 78 76 L82 94 Q50 100 18 94 Z"
          fill="#F97316"
          stroke="#9A3412"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Cozy stripes */}
        <path d="M29 79 L27 95" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M44 82 L44 97" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M60 82 L61 97" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M73 79 L75 94" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
        {/* Trailing scarf tail */}
        <path
          d="M60 82 L71 80 L76 99 L63 100 Z"
          fill="#EA580C"
          stroke="#9A3412"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (outfitId === 'rompi-petualang') {
    return (
      <g>
        {/* Inner cream tee */}
        <path
          d="M22 76 Q50 84 78 76 L84 99 L16 99 Z"
          fill="#FEF9C3"
          stroke="#854D0E"
          strokeWidth="2.2"
        />
        {/* Left & right forest explorer vest panels */}
        <path
          d="M22 76 L41 81 L41 99 L16 99 Z"
          fill="#15803D"
          stroke="#14532D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M78 76 L59 81 L59 99 L84 99 Z"
          fill="#15803D"
          stroke="#14532D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Gold buttons */}
        <circle cx="35" cy="89" r="2.6" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
        <circle cx="65" cy="89" r="2.6" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
      </g>
    );
  }

  if (outfitId === 'jubah-juara') {
    return (
      <g>
        {/* Royal hero cape draped over shoulders */}
        <path
          d="M18 75 Q50 85 82 75 L90 99 L10 99 Z"
          fill="#3B66F5"
          stroke="#1E3A8A"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Golden trim */}
        <path
          d="M21 76 Q50 86 79 76"
          fill="none"
          stroke="#FACC15"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Center star medallion clasp */}
        <circle cx="50" cy="83" r="6.5" fill="#FACC15" stroke="#9A6316" strokeWidth="2" />
        <path
          d="M50 78.6 L51.3 81.4 L54.4 81.8 L52.1 83.9 L52.7 86.9 L50 85.4 L47.3 86.9 L47.9 83.9 L45.6 81.8 L48.7 81.4 Z"
          fill="#FFFFFF"
        />
      </g>
    );
  }

  if (outfitId === 'jubah-galaksi') {
    return (
      <g>
        {/* Starry midnight galaxy cloak */}
        <path
          d="M17 75 Q50 85 83 75 L91 99 L9 99 Z"
          fill="#312E81"
          stroke="#1E1B4B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Luminous golden-violet collar trim */}
        <path
          d="M20 76 Q50 86 80 76"
          fill="none"
          stroke="#C4B5FD"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Twinkling constellation dots */}
        <circle cx="29" cy="89" r="2" fill="#FEF08A" />
        <circle cx="38" cy="94" r="1.5" fill="#E0E7FF" />
        <circle cx="66" cy="91" r="2" fill="#FEF08A" />
        <circle cx="74" cy="86" r="1.5" fill="#BAE6FD" />
        {/* Golden crescent & star clasp */}
        <circle cx="50" cy="83.5" r="6.8" fill="#F59E0B" stroke="#78350F" strokeWidth="1.8" />
        <path
          d="M52 79.4 A4.2 4.2 0 1 0 52 87.6 A3.2 3.2 0 1 1 52 79.4 Z"
          fill="#FFFBEB"
        />
      </g>
    );
  }

  return null;
}

function renderGlassesSvg(glassesId: string | null) {
  if (!glassesId) return null;

  if (glassesId === 'kacamata-pintar') {
    return (
      <g>
        <circle
          cx="36.5"
          cy="51"
          r="10.5"
          fill="rgba(255,255,255,0.28)"
          stroke="#1E2B48"
          strokeWidth="3.2"
        />
        <circle
          cx="63.5"
          cy="51"
          r="10.5"
          fill="rgba(255,255,255,0.28)"
          stroke="#1E2B48"
          strokeWidth="3.2"
        />
        <path d="M47 51 Q50 48.5 53 51" fill="none" stroke="#1E2B48" strokeWidth="3" />
        <path d="M22 49 L26 50" stroke="#1E2B48" strokeWidth="3" strokeLinecap="round" />
        <path d="M74 50 L78 49" stroke="#1E2B48" strokeWidth="3" strokeLinecap="round" />
        {/* Tiny lens gleam */}
        <path d="M31.5 46.5 L34.5 44.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <path d="M58.5 46.5 L61.5 44.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (glassesId === 'kacamata-bintang') {
    return (
      <g>
        <path
          d="M36 39 L39.2 46.4 L47.2 47.2 L41.2 52.4 L42.9 60.2 L36 56.1 L29.1 60.2 L30.8 52.4 L24.8 47.2 L32.8 46.4 Z"
          fill="rgba(250,204,21,0.52)"
          stroke="#B45309"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M64 39 L67.2 46.4 L75.2 47.2 L69.2 52.4 L70.9 60.2 L64 56.1 L57.1 60.2 L58.8 52.4 L52.8 47.2 L60.8 46.4 Z"
          fill="rgba(250,204,21,0.52)"
          stroke="#B45309"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M46.5 49.5 L53.5 49.5" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  if (glassesId === 'kacamata-santai') {
    return (
      <g>
        <rect
          x="24.5"
          y="43"
          width="22"
          height="15"
          rx="6"
          fill="#0284C7"
          fillOpacity="0.82"
          stroke="#0F172A"
          strokeWidth="2.8"
        />
        <rect
          x="53.5"
          y="43"
          width="22"
          height="15"
          rx="6"
          fill="#0284C7"
          fillOpacity="0.82"
          stroke="#0F172A"
          strokeWidth="2.8"
        />
        <path d="M46.5 48.5 L53.5 48.5" stroke="#0F172A" strokeWidth="3" />
        <path d="M29 47 L35 54" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        <path d="M58 47 L64 54" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  }

  if (glassesId === 'kacamata-pelangi') {
    return (
      <g>
        <defs>
          <linearGradient id="rainbow-lens-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#FACC15" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.78" />
          </linearGradient>
        </defs>
        <rect
          x="23.5"
          y="42"
          width="23"
          height="16"
          rx="8"
          fill="url(#rainbow-lens-grad)"
          stroke="#B45309"
          strokeWidth="2.8"
        />
        <rect
          x="53.5"
          y="42"
          width="23"
          height="16"
          rx="8"
          fill="url(#rainbow-lens-grad)"
          stroke="#B45309"
          strokeWidth="2.8"
        />
        <path d="M46.5 49 Q50 46.5 53.5 49" fill="none" stroke="#B45309" strokeWidth="3" />
        <path d="M29 46.5 L34 44.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M59 46.5 L64 44.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  return null;
}

function renderHatSvg(hatId: string | null) {
  if (!hatId) return null;

  if (hatId === 'topi-bintang') {
    return (
      <g>
        {/* Cap dome */}
        <path
          d="M25 27 C25 10, 75 10, 75 27 Z"
          fill="#3B66F5"
          stroke="#1E3A8A"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Visor brim */}
        <path
          d="M20 27 Q52 21 84 28 Q52 33 20 27 Z"
          fill="#2563EB"
          stroke="#1E3A8A"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Star emblem */}
        <path
          d="M50 13.5 L51.8 17.5 L56.1 18 L52.9 20.9 L53.7 25.1 L50 23 L46.3 25.1 L47.1 20.9 L43.9 18 L48.2 17.5 Z"
          fill="#FACC15"
          stroke="#9A6316"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (hatId === 'topi-penjelajah') {
    return (
      <g>
        {/* Wide safari brim */}
        <ellipse
          cx="50"
          cy="26.5"
          rx="36"
          ry="7"
          fill="#D9A441"
          stroke="#7A4D0E"
          strokeWidth="2.4"
        />
        {/* Crown */}
        <path
          d="M30 25 C31 11, 44 10, 50 13 C56 10, 69 11, 70 25 Z"
          fill="#EAB308"
          stroke="#7A4D0E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Forest green ribbon */}
        <path d="M30.5 22.5 Q50 25.5 69.5 22.5" fill="none" stroke="#15803D" strokeWidth="4.2" />
      </g>
    );
  }

  if (hatId === 'mahkota-juara') {
    return (
      <g>
        <path
          d="M26 27 L29 10 L41 19 L50 6 L59 19 L71 10 L74 27 Z"
          fill="#FACC15"
          stroke="#9A6316"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <rect
          x="26"
          y="23"
          width="48"
          height="5.5"
          rx="2.5"
          fill="#F59E0B"
          stroke="#9A6316"
          strokeWidth="2"
        />
        <circle cx="50" cy="18.5" r="2.8" fill="#3B66F5" />
        <circle cx="37" cy="20.5" r="2.2" fill="#EF4444" />
        <circle cx="63" cy="20.5" r="2.2" fill="#10B981" />
      </g>
    );
  }

  if (hatId === 'topi-roket') {
    return (
      <g>
        {/* Antenna + star tip */}
        <line x1="50" y1="3" x2="50" y2="12" stroke="#1E3A8A" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="50" cy="3.5" r="3.4" fill="#FACC15" stroke="#9A6316" strokeWidth="1.4" />
        {/* Helmet dome */}
        <path
          d="M24 27 C24 10, 76 10, 76 27 Z"
          fill="#6366F1"
          stroke="#312E81"
          strokeWidth="2.6"
        />
        {/* Visor strip */}
        <path
          d="M31 23 Q50 18 69 23"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Side pods */}
        <circle cx="24" cy="25" r="4" fill="#FACC15" stroke="#312E81" strokeWidth="2" />
        <circle cx="76" cy="25" r="4" fill="#FACC15" stroke="#312E81" strokeWidth="2" />
      </g>
    );
  }

  if (hatId === 'topi-penyihir-bintang') {
    return (
      <g>
        {/* Wide pointed brim */}
        <ellipse
          cx="50"
          cy="27"
          rx="38"
          ry="7.5"
          fill="#4338CA"
          stroke="#1E1B4B"
          strokeWidth="2.4"
        />
        {/* Tall curved wizard cone */}
        <path
          d="M27 25 Q40 8 56 2 Q53 12 73 25 Z"
          fill="#4F46E5"
          stroke="#1E1B4B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Gold ribbon band */}
        <path d="M28 24 Q50 27 72 24" fill="none" stroke="#FACC15" strokeWidth="4" />
        {/* Twinkling golden stars */}
        <circle cx="44" cy="14.5" r="2.2" fill="#FEF08A" />
        <circle cx="57" cy="17.5" r="1.8" fill="#FACC15" />
        <circle cx="52" cy="9" r="1.6" fill="#FEF08A" />
      </g>
    );
  }

  return null;
}

export function AccessoryThumbnail({
  accessoryId,
  className = 'h-12 w-12',
}: {
  accessoryId: string;
  className?: string;
}) {
  const isHat =
    accessoryId === 'topi-bintang' ||
    accessoryId === 'topi-penjelajah' ||
    accessoryId === 'mahkota-juara' ||
    accessoryId === 'topi-roket' ||
    accessoryId === 'topi-penyihir-bintang';
  const isGlasses =
    accessoryId === 'kacamata-pintar' ||
    accessoryId === 'kacamata-bintang' ||
    accessoryId === 'kacamata-santai' ||
    accessoryId === 'kacamata-pelangi';

  const viewBox = isHat
    ? '12 0 76 38'
    : isGlasses
      ? '16 32 68 34'
      : '8 70 84 34';

  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {isHat
        ? renderHatSvg(accessoryId)
        : isGlasses
          ? renderGlassesSvg(accessoryId)
          : renderOutfitSvg(accessoryId)}
    </svg>
  );
}

export function AvatarPortrait({
  avatarId,
  equipped,
  size = 'md',
  className = '',
}: AvatarPortraitProps) {
  const avatar = AVATARS.find((item) => item.id === avatarId) ?? AVATARS[0];
  const dims = SIZE_MAP[size];
  const surface = AVATAR_SURFACE[avatarId] ?? AVATAR_SURFACE.kucing;

  const hasHat = Boolean(equipped?.hat);
  const hasGlasses = Boolean(equipped?.glasses);
  const hasOutfit = Boolean(equipped?.outfit);

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full ${dims.box} ${dims.ring} ${surface} ${className}`}
    >
      {/* Layer 1: Clipped Outfit at bottom shoulders */}
      {hasOutfit && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden rounded-full"
        >
          {renderOutfitSvg(equipped?.outfit ?? null)}
        </svg>
      )}

      {/* Layer 2: Beloved Avatar Face Emoji */}
      <span
        className={`relative z-10 leading-none ${dims.emoji} ${
          hasOutfit ? '-translate-y-[5%]' : ''
        }`}
      >
        {avatar.emoji}
      </span>

      {/* Layer 3: Glasses across eyes */}
      {hasGlasses && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          {renderGlassesSvg(equipped?.glasses ?? null)}
        </svg>
      )}

      {/* Layer 4: Hat perched above the head */}
      {hasHat && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -top-[14%] left-0 z-30 h-full w-full overflow-visible"
        >
          {renderHatSvg(equipped?.hat ?? null)}
        </svg>
      )}
    </span>
  );
}
