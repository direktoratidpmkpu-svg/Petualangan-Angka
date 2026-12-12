import React, { useEffect, useRef, useState } from 'react';
import type { LalaExpression } from '../types/app';

interface LalaMascotProps {
  expression?: LalaExpression;
  /** Optional trigger incremented on each correct answer to replay & vary celebration immediately */
  celebrateKey?: number | string;
  className?: string;
  size?: number;
  title?: string;
}

const EXPRESSION_LABELS: Record<LalaExpression, string> = {
  idle: 'Lala si kelinci ramah menyapa sambil memegang bintang kuning',
  encourage: 'Lala tersenyum hangat menyemangati pelan-pelan',
  celebrate: 'Lala merayakan dengan gembira sambil melompat dan memancarkan bintang',
};

interface CelebrationParticle {
  emoji: string;
  leftPct: number;
  topPct: number;
  dx: number;
  dy: number;
  rot: number;
  delayMs: number;
  scale: number;
}

interface CelebrationVariant {
  id: 'jump-stars' | 'spin-sparkle' | 'dance-wiggle' | 'super-leap' | 'cheer-clap';
  motionClass: string;
  auraGradient: string;
  particles: readonly CelebrationParticle[];
}

const CELEBRATION_VARIANTS: readonly CelebrationVariant[] = [
  {
    id: 'jump-stars',
    motionClass: 'animate-lala-celebrate-jump',
    auraGradient: 'radial-gradient(circle, rgba(250, 204, 21, 0.34) 0%, rgba(250, 204, 21, 0) 70%)',
    particles: [
      { emoji: '⭐', leftPct: 12, topPct: 26, dx: -26, dy: -36, rot: -22, delayMs: 0, scale: 1.05 },
      { emoji: '🌟', leftPct: 82, topPct: 22, dx: 26, dy: -40, rot: 24, delayMs: 90, scale: 1.15 },
      { emoji: '✨', leftPct: 50, topPct: 8, dx: 4, dy: -34, rot: 14, delayMs: 160, scale: 0.95 },
      { emoji: '⭐', leftPct: 16, topPct: 62, dx: -24, dy: -26, rot: -18, delayMs: 220, scale: 0.9 },
      { emoji: '💫', leftPct: 86, topPct: 58, dx: 24, dy: -28, rot: 20, delayMs: 130, scale: 1.0 },
    ],
  },
  {
    id: 'spin-sparkle',
    motionClass: 'animate-lala-celebrate-spin',
    auraGradient: 'radial-gradient(circle, rgba(96, 165, 250, 0.34) 0%, rgba(96, 165, 250, 0) 70%)',
    particles: [
      { emoji: '✨', leftPct: 18, topPct: 18, dx: -24, dy: -34, rot: -26, delayMs: 40, scale: 1.05 },
      { emoji: '🌟', leftPct: 50, topPct: 6, dx: 0, dy: -40, rot: 18, delayMs: 120, scale: 1.2 },
      { emoji: '⭐', leftPct: 84, topPct: 20, dx: 24, dy: -34, rot: 26, delayMs: 180, scale: 1.05 },
      { emoji: '🎉', leftPct: 12, topPct: 54, dx: -26, dy: -24, rot: -20, delayMs: 240, scale: 0.95 },
      { emoji: '✨', leftPct: 88, topPct: 52, dx: 24, dy: -26, rot: 22, delayMs: 80, scale: 0.95 },
    ],
  },
  {
    id: 'dance-wiggle',
    motionClass: 'animate-lala-celebrate-dance',
    auraGradient: 'radial-gradient(circle, rgba(52, 211, 153, 0.32) 0%, rgba(52, 211, 153, 0) 70%)',
    particles: [
      { emoji: '🎉', leftPct: 10, topPct: 28, dx: -24, dy: -34, rot: -24, delayMs: 0, scale: 1.05 },
      { emoji: '⭐', leftPct: 78, topPct: 14, dx: 22, dy: -38, rot: 18, delayMs: 100, scale: 1.1 },
      { emoji: '🌟', leftPct: 26, topPct: 10, dx: -14, dy: -36, rot: -14, delayMs: 170, scale: 1.1 },
      { emoji: '🎈', leftPct: 88, topPct: 48, dx: 22, dy: -42, rot: 12, delayMs: 220, scale: 1.0 },
      { emoji: '✨', leftPct: 18, topPct: 64, dx: -18, dy: -24, rot: -16, delayMs: 140, scale: 0.9 },
    ],
  },
  {
    id: 'super-leap',
    motionClass: 'animate-lala-celebrate-leap',
    auraGradient: 'radial-gradient(circle, rgba(251, 191, 36, 0.38) 0%, rgba(251, 146, 60, 0) 70%)',
    particles: [
      { emoji: '🌟', leftPct: 50, topPct: 4, dx: 0, dy: -44, rot: 16, delayMs: 0, scale: 1.2 },
      { emoji: '⭐', leftPct: 14, topPct: 22, dx: -28, dy: -38, rot: -25, delayMs: 80, scale: 1.05 },
      { emoji: '⭐', leftPct: 86, topPct: 22, dx: 28, dy: -38, rot: 25, delayMs: 80, scale: 1.05 },
      { emoji: '💫', leftPct: 12, topPct: 56, dx: -24, dy: -26, rot: -18, delayMs: 180, scale: 0.95 },
      { emoji: '🏆', leftPct: 84, topPct: 56, dx: 22, dy: -30, rot: 16, delayMs: 210, scale: 0.95 },
    ],
  },
  {
    id: 'cheer-clap',
    motionClass: 'animate-lala-celebrate-cheer',
    auraGradient: 'radial-gradient(circle, rgba(244, 114, 182, 0.30) 0%, rgba(250, 204, 21, 0) 70%)',
    particles: [
      { emoji: '⭐', leftPct: 20, topPct: 16, dx: -22, dy: -36, rot: -20, delayMs: 0, scale: 1.1 },
      { emoji: '🎊', leftPct: 80, topPct: 18, dx: 24, dy: -36, rot: 22, delayMs: 90, scale: 1.05 },
      { emoji: '🌟', leftPct: 50, topPct: 10, dx: -4, dy: -38, rot: 12, delayMs: 150, scale: 1.15 },
      { emoji: '💛', leftPct: 14, topPct: 56, dx: -20, dy: -32, rot: -15, delayMs: 210, scale: 0.95 },
      { emoji: '✨', leftPct: 86, topPct: 54, dx: 22, dy: -30, rot: 18, delayMs: 120, scale: 1.0 },
    ],
  },
] as const;

let globalCelebrationCycle = 0;

function pickNextCelebrationIndex(): number {
  const idx = globalCelebrationCycle % CELEBRATION_VARIANTS.length;
  globalCelebrationCycle += 1;
  return idx;
}

function LalaSvgFallback({
  expression,
  size,
  ariaLabel,
  className,
  celebrateMotionClass,
}: {
  expression: LalaExpression;
  size: number;
  ariaLabel: string;
  className: string;
  celebrateMotionClass: string;
}) {
  const isEncourage = expression === 'encourage';
  const isCelebrate = expression === 'celebrate';
  const animationClass = isCelebrate ? celebrateMotionClass : 'animate-lala-float';

  return (
    <svg
      width={size}
      height={Math.round(size * 1.08)}
      viewBox="0 0 240 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`select-none overflow-visible ${className}`}
    >
      <title>{ariaLabel}</title>
      <ellipse cx="120" cy="242" rx="54" ry="8.5" fill="#94A3B8" fillOpacity="0.24" />
      <g className={animationClass} style={{ transformOrigin: '120px 150px' }}>
        <ellipse cx="96" cy="228" rx="19" ry="11" fill="#FFFBF5" stroke="#334155" strokeWidth="2.8" />
        <ellipse cx="144" cy="228" rx="19" ry="11" fill="#FFFBF5" stroke="#334155" strokeWidth="2.8" />
        <path
          d="M82 154C82 144 98 140 120 140C142 140 158 144 158 154L162 214C162 223 148 228 120 228C92 228 78 223 78 214L82 154Z"
          fill="#FFFBF5"
          stroke="#334155"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M92 156H148L151 178H159L162 214C162 222 148 228 120 228C92 228 78 222 78 214L81 178H89L92 156Z"
          fill="#2E63EB"
          stroke="#334155"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <circle cx="100" cy="161" r="4.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" />
        <circle cx="140" cy="161" r="4.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" />
        <g transform={isEncourage ? 'rotate(-4 120 112)' : undefined}>
          <g transform="rotate(-4 92 66)">
            <ellipse cx="94" cy="46" rx="15" ry="38" fill="#FFFBF5" stroke="#334155" strokeWidth="2.8" />
            <ellipse cx="94" cy="48" rx="7.5" ry="26" fill="#FBCFE8" />
          </g>
          <g transform="rotate(7 148 66)">
            <ellipse cx="146" cy="46" rx="15" ry="38" fill="#FFFBF5" stroke="#334155" strokeWidth="2.8" />
            <ellipse cx="146" cy="48" rx="7.5" ry="26" fill="#FBCFE8" />
            <g transform="translate(152, 54) rotate(14)">
              <path d="M0 0C-10 -12 -21 -6 -19 4C-17 13 -6 11 0 3Z" fill="#F97316" stroke="#9A3412" strokeWidth="2.3" />
              <path d="M0 0C10 -12 21 -6 19 4C17 13 6 11 0 3Z" fill="#FB923C" stroke="#9A3412" strokeWidth="2.3" />
              <circle cx="0" cy="2" r="5" fill="#FDBA74" stroke="#9A3412" strokeWidth="2.1" />
            </g>
          </g>
          <path
            d="M68 106C68 78 90 62 120 62C150 62 172 78 172 106C172 132 152 148 120 148C88 148 68 132 68 106Z"
            fill="#FFFBF5"
            stroke="#334155"
            strokeWidth="2.8"
          />
          <circle cx="98" cy="103" r="6.4" fill="#1E293B" />
          <circle cx="142" cy="103" r="6.4" fill="#1E293B" />
          <path d="M114.5 102C118 99.5 122 99.5 125.5 102" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="98" cy="103" r="16.5" stroke="#F97316" strokeWidth="4.2" />
          <circle cx="142" cy="103" r="16.5" stroke="#F97316" strokeWidth="4.2" />
          <path
            d="M115.5 114.5C115.5 112.8 117.5 112 120 112C122.5 112 124.5 112.8 124.5 114.5C124.5 116.5 121.6 118.5 120 118.5C118.4 118.5 115.5 116.5 115.5 114.5Z"
            fill="#FB7185"
          />
          <path
            d="M111 122.5C113.5 127 118.5 127 120 123C121.5 127 126.5 127 129 122.5"
            stroke="#334155"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g transform="translate(174, 178) rotate(12)">
          <path
            d="M0 -23L6.6 -7.8L22.8 -6.5L10.3 4.2L14.2 20L0 11.4L-14.2 20L-10.3 4.2L-22.8 -6.5L-6.6 -7.8Z"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}

/**
 * Maskot 3D Lala (gambar transparan lokal /images/lala.png) dengan animasi
 * mengambang lembut saat idle, miring hangat saat menyemangati, serta 5 variasi
 * animasi perayaan ceria (melompat, berputar riang, goyang bahagia, lompatan super,
 * dan sorak hore) lengkap dengan percikan emoji bintang saat jawaban benar.
 */
export function LalaMascot({
  expression = 'idle',
  celebrateKey,
  className = '',
  size = 200,
  title,
}: LalaMascotProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [variantIndex, setVariantIndex] = useState<number>(() =>
    expression === 'celebrate' ? pickNextCelebrationIndex() : 0
  );
  const [burstCounter, setBurstCounter] = useState<number>(() =>
    expression === 'celebrate' ? 1 : 0
  );
  const prevExpressionRef = useRef<LalaExpression>(expression);
  const prevCelebrateKeyRef = useRef<number | string | undefined>(celebrateKey);

  useEffect(() => {
    const enteredCelebrate =
      expression === 'celebrate' && prevExpressionRef.current !== 'celebrate';
    const retriggeredCelebrate =
      expression === 'celebrate' &&
      celebrateKey !== undefined &&
      celebrateKey !== prevCelebrateKeyRef.current;

    if (enteredCelebrate || retriggeredCelebrate) {
      setVariantIndex(pickNextCelebrationIndex());
      setBurstCounter((c) => c + 1);
    }

    prevExpressionRef.current = expression;
    prevCelebrateKeyRef.current = celebrateKey;
  }, [expression, celebrateKey]);

  const ariaLabel = title ?? EXPRESSION_LABELS[expression];
  const isEncourage = expression === 'encourage';
  const isCelebrate = expression === 'celebrate';
  const activeVariant = CELEBRATION_VARIANTS[variantIndex] ?? CELEBRATION_VARIANTS[0];
  const animationClass = isCelebrate ? activeVariant.motionClass : 'animate-lala-float';

  // Scale emoji size proportionally to mascot size (so 72px mini badge & 196px hero both look balanced)
  const baseEmojiPx = Math.max(13, Math.min(24, Math.round(size * 0.13)));
  const driftScale = Math.max(0.55, Math.min(1.15, size / 170));

  if (imgFailed) {
    return (
      <LalaSvgFallback
        expression={expression}
        size={size}
        ariaLabel={ariaLabel}
        className={className}
        celebrateMotionClass={activeVariant.motionClass}
      />
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: `${size}px`,
        height: `${Math.round(size * 1.18)}px`,
        maxWidth: '100%',
      }}
    >
      {/* Cahaya aura lembut di belakang Lala saat merayakan */}
      {isCelebrate && (
        <span
          aria-hidden="true"
          className="animate-lala-celebrate-aura pointer-events-none absolute inset-2 rounded-full"
          style={{ background: activeVariant.auraGradient }}
        />
      )}

      {/* Bayangan lantai elastis yang ikut mengecil saat Lala melompat */}
      {isCelebrate && (
        <span
          aria-hidden="true"
          className="animate-lala-jump-shadow pointer-events-none absolute bottom-1 left-1/2 h-2.5 w-[56%] -translate-x-1/2 rounded-full bg-[#1E2B48]/20 blur-[2px]"
        />
      )}

      {/* Percikan emoji bintang & perayaan variatif saat jawaban benar */}
      {isCelebrate && (
        <div
          key={`lala-burst-${activeVariant.id}-${burstCounter}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
        >
          {activeVariant.particles.map((p, idx) => (
            <span
              key={idx}
              className="animate-lala-emoji-burst absolute leading-none drop-shadow-xs"
              style={
                {
                  left: `${p.leftPct}%`,
                  top: `${p.topPct}%`,
                  fontSize: `${Math.round(baseEmojiPx * p.scale)}px`,
                  animationDelay: `${p.delayMs}ms`,
                  '--emoji-dx': `${Math.round(p.dx * driftScale)}px`,
                  '--emoji-dy': `${Math.round(p.dy * driftScale)}px`,
                  '--emoji-rot': `${p.rot}deg`,
                } as React.CSSProperties
              }
            >
              {p.emoji}
            </span>
          ))}

          {/* Kilau bintang konstan halus selama mode celebrate aktif */}
          <span
            className="animate-star-twinkle absolute -left-1 top-5 text-[#F59E0B] drop-shadow-xs"
            style={{ fontSize: `${Math.max(12, Math.round(baseEmojiPx * 0.85))}px`, animationDelay: '120ms' }}
          >
            ✦
          </span>
          <span
            className="animate-star-twinkle absolute -right-1 top-8 text-[#3B82F6] drop-shadow-xs"
            style={{ fontSize: `${Math.max(11, Math.round(baseEmojiPx * 0.8))}px`, animationDelay: '420ms' }}
          >
            ★
          </span>
        </div>
      )}

      <img
        key={isCelebrate ? `lala-pose-${activeVariant.id}-${burstCounter}` : 'lala-pose-steady'}
        src="/images/lala.png?v=2"
        alt={ariaLabel}
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`relative z-[1] h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(30,43,72,0.12)] transition-transform duration-300 ${animationClass} ${
          isEncourage ? '-rotate-3' : ''
        }`}
      />
    </div>
  );
}

/**
 * Penanda mini Lala untuk garis bilangan (44x44px) agar tetap ringan & tajam.
 */
export function LalaMiniBadgeSvg({
  size = 44,
  className = '',
  ariaLabel = 'Lala',
}: {
  size?: number;
  className?: string;
  ariaLabel?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src="/images/lala.png?v=2"
        alt={ariaLabel}
        width={size}
        height={size}
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`select-none object-contain drop-shadow-xs ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`select-none drop-shadow-xs ${className}`}
    >
      <ellipse cx="29" cy="18" rx="6.5" ry="15" transform="rotate(-6 29 18)" fill="#FFFBF5" stroke="#334155" strokeWidth="2.4" />
      <ellipse cx="29" cy="19" rx="3" ry="9.5" transform="rotate(-6 29 19)" fill="#FBCFE8" />
      <ellipse cx="51" cy="18" rx="6.5" ry="15" transform="rotate(8 51 18)" fill="#FFFBF5" stroke="#334155" strokeWidth="2.4" />
      <ellipse cx="51" cy="19" rx="3" ry="9.5" transform="rotate(8 51 19)" fill="#FBCFE8" />
      <circle cx="56" cy="24" r="4.5" fill="#F97316" stroke="#9A3412" strokeWidth="1.6" />
      <circle cx="40" cy="48" r="24" fill="#FFFBF5" stroke="#334155" strokeWidth="2.6" />
      <circle cx="31.5" cy="46.5" r="3.4" fill="#1E293B" />
      <circle cx="48.5" cy="46.5" r="3.4" fill="#1E293B" />
      <circle cx="31.5" cy="46.5" r="8" stroke="#F97316" strokeWidth="2.8" />
      <circle cx="48.5" cy="46.5" r="8" stroke="#F97316" strokeWidth="2.8" />
      <path d="M39 46.5H41" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="40" cy="53.5" rx="2.8" ry="2" fill="#FB7185" />
      <path d="M35.5 58.5C37.5 61 42.5 61 44.5 58.5" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
