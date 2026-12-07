import React, { useEffect, useState } from 'react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import { AVATAR_ACCESSORY_BY_ID } from '../constants/avatarAccessories';
import { useProgress } from '../context/ProgressContext';
import { audioManager } from '../utils/audioManager';
import { AccessoryThumbnail, AvatarPortrait } from './AvatarPortrait';

export interface SurpriseGiftPayload {
  title: string;
  subtitle?: string;
  accessoryId?: string | null;
  isRareAccessory?: boolean;
  bonusStars?: number;
  xpEarned?: number;
  alreadyEquipped?: boolean;
}

interface SurpriseGiftBoxModalProps {
  gift: SurpriseGiftPayload | null;
  onClose: () => void;
  onEquipAccessory?: (accessoryId: string) => void;
}

interface SparkleParticle {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  delayMs: number;
  color: string;
  size: number;
  kind: 'star4' | 'star5' | 'dot';
}

const SPARKLE_PARTICLES: readonly SparkleParticle[] = [
  { id: 1, dx: -112, dy: -88, rot: -45, delayMs: 0, color: '#FACC15', size: 18, kind: 'star4' },
  { id: 2, dx: -72, dy: -116, rot: 35, delayMs: 35, color: '#38BDF8', size: 15, kind: 'star5' },
  { id: 3, dx: -20, dy: -128, rot: -20, delayMs: 15, color: '#F43F5E', size: 17, kind: 'star4' },
  { id: 4, dx: 32, dy: -124, rot: 55, delayMs: 40, color: '#F59E0B', size: 19, kind: 'star5' },
  { id: 5, dx: 82, dy: -110, rot: -35, delayMs: 20, color: '#A855F7', size: 16, kind: 'star4' },
  { id: 6, dx: 118, dy: -80, rot: 45, delayMs: 50, color: '#22C55E', size: 17, kind: 'star5' },
  { id: 7, dx: -128, dy: -26, rot: -65, delayMs: 55, color: '#FB923C', size: 14, kind: 'dot' },
  { id: 8, dx: 132, dy: -22, rot: 65, delayMs: 45, color: '#FACC15', size: 16, kind: 'star4' },
  { id: 9, dx: -110, dy: 38, rot: -40, delayMs: 70, color: '#38BDF8', size: 13, kind: 'dot' },
  { id: 10, dx: 114, dy: 42, rot: 40, delayMs: 65, color: '#F43F5E', size: 14, kind: 'dot' },
  { id: 11, dx: -56, dy: -74, rot: 25, delayMs: 95, color: '#FEF08A', size: 14, kind: 'star4' },
  { id: 12, dx: 58, dy: -72, rot: -25, delayMs: 105, color: '#BAE6FD', size: 14, kind: 'star4' },
  { id: 13, dx: -94, dy: -56, rot: 60, delayMs: 85, color: '#34D399', size: 15, kind: 'star5' },
  { id: 14, dx: 96, dy: -52, rot: -60, delayMs: 90, color: '#FBBF24', size: 15, kind: 'star5' },
  { id: 15, dx: 0, dy: -94, rot: 15, delayMs: 60, color: '#FDE047', size: 20, kind: 'star4' },
  { id: 16, dx: -42, dy: -102, rot: -50, delayMs: 115, color: '#EC4899', size: 12, kind: 'dot' },
  { id: 17, dx: 44, dy: -98, rot: 50, delayMs: 120, color: '#60A5FA', size: 12, kind: 'dot' },
  { id: 18, dx: 0, dy: -142, rot: 30, delayMs: 75, color: '#FACC15', size: 16, kind: 'star5' },
];

export function SurpriseGiftBoxModal({
  gift,
  onClose,
  onEquipAccessory,
}: SurpriseGiftBoxModalProps) {
  const { activeAvatarId, activeAvatarMeta, activeProfile } = useProgress();
  const [stage, setStage] = useState<'wrapped' | 'opened'>('wrapped');
  const [burstCycle, setBurstCycle] = useState(0);

  // Reset to wrapped box each time a new gift payload arrives
  useEffect(() => {
    if (!gift) return;
    setStage('wrapped');
    setBurstCycle(0);
  }, [gift]);

  // Allow Escape key to dismiss cleanly
  useEffect(() => {
    if (!gift) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gift, onClose]);

  if (!gift) return null;

  const accessory = gift.accessoryId
    ? AVATAR_ACCESSORY_BY_ID[gift.accessoryId] ?? null
    : null;

  const isAccessoryEquipped = Boolean(
    accessory &&
      (gift.alreadyEquipped ||
        activeProfile.avatarWardrobe?.equipped[accessory.slot] === accessory.id)
  );

  const previewEquipped = accessory
    ? {
        ...activeProfile.avatarWardrobe.equipped,
        [accessory.slot]: accessory.id,
      }
    : activeProfile.avatarWardrobe.equipped;

  const handleOpenBox = () => {
    if (stage === 'opened') {
      // Allow tapping again for an extra sparkle burst delight!
      setBurstCycle((prev) => prev + 1);
      audioManager.playStickerStick();
      return;
    }

    setStage('opened');
    setBurstCycle((prev) => prev + 1);
    audioManager.playLevelUpFireworks();
  };

  const handleEquipClick = () => {
    if (!accessory || !onEquipAccessory) return;
    onEquipAccessory(accessory.id);
    audioManager.playStickerStick();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="surprise-gift-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget && stage === 'opened') {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[#EDD8AD] bg-[#FFFBF2] p-6 text-center shadow-2xl sm:p-7">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Kotak Kejutan"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDD8AD] bg-white text-[#5B6B84] transition-colors hover:bg-[#FEF6DC] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Quiet Header Kicker */}
        <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#9A6316]">
          <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kotak Kejutan Lala</span>
        </div>

        <h2
          id="surprise-gift-title"
          className="mt-1.5 text-xl font-black tracking-tight text-[#1E2B48] sm:text-2xl"
        >
          {stage === 'wrapped' ? 'Ada Hadiah Spesial Untukmu!' : gift.title}
        </h2>

        {gift.subtitle && stage === 'opened' && (
          <p className="mt-1 text-xs font-semibold text-[#5B6B84] sm:text-sm">
            {gift.subtitle}
          </p>
        )}

        {/* Interactive Gift Box + Sparkling Particle Burst Stage */}
        <div className="relative mx-auto mt-5 flex min-h-[210px] w-full flex-col items-center justify-center">
          {/* Expanding Golden Halo & 18 Sparkling Particles when Opened */}
          {stage === 'opened' && (
            <div
              key={`sparkle-burst-${burstCycle}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
            >
              <span className="animate-gift-halo absolute h-28 w-28 rounded-full border-4 border-[#FACC15] bg-[#FEF08A]/45" />

              {SPARKLE_PARTICLES.map((p) => (
                <svg
                  key={p.id}
                  viewBox="0 0 24 24"
                  width={p.size}
                  height={p.size}
                  className="animate-gift-sparkle absolute"
                  style={
                    {
                      '--gx': `${p.dx}px`,
                      '--gy': `${p.dy}px`,
                      '--grot': `${p.rot}deg`,
                      '--gdelay': `${p.delayMs}ms`,
                    } as React.CSSProperties
                  }
                >
                  {p.kind === 'star4' && (
                    <path
                      d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                      fill={p.color}
                    />
                  )}
                  {p.kind === 'star5' && (
                    <path
                      d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z"
                      fill={p.color}
                    />
                  )}
                  {p.kind === 'dot' && <circle cx="12" cy="12" r="6.5" fill={p.color} />}
                </svg>
              ))}
            </div>
          )}

          {/* Revealed Reward Floating Above Open Box */}
          {stage === 'opened' && (
            <div className="animate-gift-reward-rise relative z-20 mb-2 flex flex-col items-center">
              {accessory ? (
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#E6CE82] bg-white px-4 py-3 shadow-md">
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E6EEF8] ${accessory.previewBg}`}
                  >
                    <AccessoryThumbnail accessoryId={accessory.id} className="h-12 w-12" />
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-extrabold text-[#9A6316]">
                      {gift.isRareAccessory ? 'Aksesoris Langka!' : 'Aksesoris Baru!'}
                    </p>
                    <p className="text-sm font-black text-[#1E2B48] sm:text-base">
                      {accessory.name}
                    </p>
                    {(gift.bonusStars ?? 0) > 0 && (
                      <p className="mt-0.5 text-xs font-extrabold text-[#15803D] tabular-nums">
                        +{gift.bonusStars} ★ Bonus
                        {gift.xpEarned ? ` · +${gift.xpEarned} XP Lala` : ''}
                      </p>
                    )}
                  </div>
                  <AvatarPortrait
                    avatarId={activeAvatarId}
                    equipped={previewEquipped}
                    size="md"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-2xl border-2 border-[#E6CE82] bg-white px-6 py-4 shadow-md">
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF6DC] text-3xl"
                  >
                    ⭐
                  </span>
                  <p className="mt-2 text-xl font-black text-[#9A6316] tabular-nums">
                    +{gift.bonusStars ?? 5} Bintang Bonus!
                  </p>
                  {gift.xpEarned ? (
                    <p className="mt-0.5 text-xs font-extrabold text-[#15803D] tabular-nums">
                      +{gift.xpEarned} XP untuk Lala
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {/* Tactile Handcrafted SVG Surprise Gift Box */}
          <button
            type="button"
            onClick={handleOpenBox}
            aria-label={
              stage === 'wrapped'
                ? 'Ketuk untuk membuka Kotak Kejutan'
                : 'Ketuk lagi untuk efek partikel gemerlap'
            }
            className={`group relative z-10 rounded-3xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer ${
              stage === 'wrapped' ? 'animate-gift-wiggle' : 'mt-1'
            }`}
          >
            <svg
              viewBox="0 0 180 150"
              className={stage === 'wrapped' ? 'h-36 w-44 sm:h-40 sm:w-48' : 'h-24 w-32'}
              aria-hidden="true"
            >
              {/* Soft floor shadow */}
              <ellipse cx="90" cy="136" rx="54" ry="10" fill="rgba(154, 99, 22, 0.16)" />

              {/* Golden Light Beam from inside open box */}
              {stage === 'opened' && (
                <polygon
                  points="46,66 134,66 154,10 26,10"
                  fill="#FEF08A"
                  opacity="0.45"
                />
              )}

              {/* Gift Box Base */}
              <rect
                x="38"
                y="64"
                width="104"
                height="70"
                rx="14"
                fill={gift.isRareAccessory ? '#4F46E5' : '#3B66F5'}
                stroke={gift.isRareAccessory ? '#312E81' : '#1E3A8A'}
                strokeWidth="3.5"
              />
              {/* Vertical Golden Ribbon */}
              <rect
                x="80"
                y="64"
                width="20"
                height="70"
                fill="#FACC15"
                stroke="#B45309"
                strokeWidth="2.5"
              />
              {/* Subtle festive dots on box */}
              <circle cx="56" cy="86" r="4" fill="rgba(255,255,255,0.28)" />
              <circle cx="64" cy="112" r="3" fill="rgba(255,255,255,0.24)" />
              <circle cx="122" cy="88" r="4" fill="rgba(255,255,255,0.28)" />
              <circle cx="116" cy="114" r="3.2" fill="rgba(255,255,255,0.24)" />

              {/* Gift Box Lid + Bow (pops open on click) */}
              <g className={stage === 'opened' ? 'animate-gift-lid-pop' : ''}>
                <rect
                  x="30"
                  y="44"
                  width="120"
                  height="26"
                  rx="9"
                  fill={gift.isRareAccessory ? '#6366F1' : '#2563EB'}
                  stroke={gift.isRareAccessory ? '#312E81' : '#1E3A8A'}
                  strokeWidth="3.5"
                />
                {/* Ribbon on lid */}
                <rect
                  x="80"
                  y="44"
                  width="20"
                  height="26"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2.5"
                />
                {/* Ribbon Bow Loops */}
                <path
                  d="M90 44 C72 18, 48 24, 56 42 C60 48, 78 46, 90 44 Z"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M90 44 C108 18, 132 24, 124 42 C120 48, 102 46, 90 44 Z"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <circle cx="90" cy="43" r="6.5" fill="#F59E0B" stroke="#B45309" strokeWidth="2.5" />
              </g>
            </svg>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {stage === 'wrapped' ? (
            <button
              type="button"
              onClick={handleOpenBox}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#9A6316] px-7 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_0_#754A0E] transition-all hover:bg-[#825210] active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap sm:text-base"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Buka Kotak Kejutan!</span>
            </button>
          ) : (
            <>
              {accessory && onEquipAccessory && !isAccessoryEquipped && (
                <button
                  type="button"
                  onClick={handleEquipClick}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#3B66F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Pakai di {activeAvatarMeta.name}</span>
                </button>
              )}

              {accessory && isAccessoryEquipped && (
                <span className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-extrabold text-[#15803D]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Sudah dipakai {activeAvatarMeta.name}!</span>
                </span>
              )}

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#15803D] px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer whitespace-nowrap"
              >
                Hore, Lanjut!
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
