import React, { useState } from 'react';
import type { LalaExpression } from '../types/app';

interface LalaMascotProps {
  expression?: LalaExpression;
  className?: string;
  size?: number;
  title?: string;
}

const EXPRESSION_LABELS: Record<LalaExpression, string> = {
  idle: 'Lala si kelinci ramah menyapa sambil memegang bintang kuning',
  encourage: 'Lala tersenyum hangat menyemangati pelan-pelan',
  celebrate: 'Lala merayakan dengan gembira sambil mengangkat bintang kuning',
};

function LalaSvgFallback({
  expression,
  size,
  ariaLabel,
  className,
}: {
  expression: LalaExpression;
  size: number;
  ariaLabel: string;
  className: string;
}) {
  const isEncourage = expression === 'encourage';
  const isCelebrate = expression === 'celebrate';
  const animationClass = isCelebrate ? 'animate-lala-celebrate' : 'animate-lala-float';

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
 * mengambang lembut saat idle, miring hangat saat menyemangati, loncatan ceria
 * saat merayakan jawaban benar, serta cadangan SVG otomatis.
 */
export function LalaMascot({
  expression = 'idle',
  className = '',
  size = 200,
  title,
}: LalaMascotProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const ariaLabel = title ?? EXPRESSION_LABELS[expression];
  const isEncourage = expression === 'encourage';
  const isCelebrate = expression === 'celebrate';
  const animationClass = isCelebrate ? 'animate-lala-celebrate' : 'animate-lala-float';

  if (imgFailed) {
    return (
      <LalaSvgFallback
        expression={expression}
        size={size}
        ariaLabel={ariaLabel}
        className={className}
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
      {/* Percikan bintang ceria halus saat jawaban benar */}
      {isCelebrate && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
          <span
            className="animate-star-twinkle absolute -left-1 top-5 text-lg text-[#F59E0B] drop-shadow-xs"
            style={{ animationDelay: '0ms' }}
          >
            ✦
          </span>
          <span
            className="animate-star-twinkle absolute -right-1 top-8 text-base text-[#3B82F6] drop-shadow-xs"
            style={{ animationDelay: '350ms' }}
          >
            ★
          </span>
          <span
            className="animate-star-twinkle absolute left-2 bottom-8 text-sm text-[#10B981] drop-shadow-xs"
            style={{ animationDelay: '650ms' }}
          >
            ✦
          </span>
          <span
            className="animate-star-twinkle absolute right-2 bottom-10 text-base text-[#F97316] drop-shadow-xs"
            style={{ animationDelay: '200ms' }}
          >
            ✦
          </span>
        </div>
      )}

      <img
        src="/images/lala.png?v=2"
        alt={ariaLabel}
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(30,43,72,0.12)] transition-transform duration-300 ${animationClass} ${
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
