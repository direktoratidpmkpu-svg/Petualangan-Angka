import React, { useEffect, useState } from 'react';

interface AnswerStarBurstProps {
  /** Only renders when this button is the selected correct answer */
  active: boolean;
  /** Incrementing trigger incremented right when the child selects the correct answer */
  burstKey: number;
}

interface StarParticle {
  id: number;
  kind: 'star5' | 'sparkle4' | 'dot';
  dx: number;
  dy: number;
  size: number;
  color: string;
  delayMs: number;
  durationMs: number;
  rotateDeg: number;
}

const STAR_PARTICLES: readonly StarParticle[] = [
  { id: 0, kind: 'star5', dx: -68, dy: -46, size: 18, color: '#FACC15', delayMs: 0, durationMs: 740, rotateDeg: -42 },
  { id: 1, kind: 'sparkle4', dx: -26, dy: -66, size: 14, color: '#34D399', delayMs: 25, durationMs: 700, rotateDeg: 35 },
  { id: 2, kind: 'star5', dx: 24, dy: -68, size: 19, color: '#F59E0B', delayMs: 15, durationMs: 760, rotateDeg: 52 },
  { id: 3, kind: 'sparkle4', dx: 68, dy: -44, size: 15, color: '#60A5FA', delayMs: 35, durationMs: 720, rotateDeg: -30 },
  { id: 4, kind: 'star5', dx: 78, dy: -4, size: 16, color: '#FACC15', delayMs: 20, durationMs: 710, rotateDeg: 64 },
  { id: 5, kind: 'dot', dx: 64, dy: 42, size: 9, color: '#FB923C', delayMs: 40, durationMs: 650, rotateDeg: 0 },
  { id: 6, kind: 'star5', dx: 22, dy: 58, size: 15, color: '#34D399', delayMs: 30, durationMs: 730, rotateDeg: -50 },
  { id: 7, kind: 'sparkle4', dx: -24, dy: 56, size: 14, color: '#FACC15', delayMs: 20, durationMs: 710, rotateDeg: 40 },
  { id: 8, kind: 'dot', dx: -64, dy: 40, size: 9, color: '#F472B6', delayMs: 45, durationMs: 640, rotateDeg: 0 },
  { id: 9, kind: 'star5', dx: -78, dy: -2, size: 17, color: '#60A5FA', delayMs: 10, durationMs: 740, rotateDeg: -60 },
  { id: 10, kind: 'sparkle4', dx: -48, dy: -60, size: 12, color: '#FB923C', delayMs: 55, durationMs: 690, rotateDeg: 28 },
  { id: 11, kind: 'star5', dx: 48, dy: -58, size: 14, color: '#F472B6', delayMs: 50, durationMs: 720, rotateDeg: -26 },
];

export function AnswerStarBurst({ active, burstKey }: AnswerStarBurstProps) {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (!active || burstKey <= 0) {
      setVisibleKey(0);
      return;
    }

    setVisibleKey(burstKey);
    const timer = window.setTimeout(() => {
      setVisibleKey((current) => (current === burstKey ? 0 : current));
    }, 920);

    return () => window.clearTimeout(timer);
  }, [active, burstKey]);

  if (!active || visibleKey <= 0) return null;

  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-visible"
    >
      {/* Expanding celebratory ring around the correct answer button */}
      <span className="animate-answer-burst-ring absolute inset-0 rounded-2xl border-2 border-[#FACC15]" />

      {/* Radial SVG star & sparkle particles bursting outward from button center */}
      {STAR_PARTICLES.map((p) => (
        <span
          key={p.id}
          className="animate-answer-star-burst absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={
            {
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delayMs}ms`,
              animationDuration: `${p.durationMs}ms`,
              '--star-dx': `${p.dx}px`,
              '--star-dy': `${p.dy}px`,
              '--star-rot': `${p.rotateDeg}deg`,
            } as React.CSSProperties
          }
        >
          {p.kind === 'star5' ? (
            <svg
              viewBox="0 0 24 24"
              width={p.size}
              height={p.size}
              className="block drop-shadow-[0_2px_4px_rgba(245,158,11,0.35)]"
            >
              <path
                d="M12 2.2l2.75 5.57 6.15.9-4.45 4.34 1.05 6.13L12 16.25l-5.5 2.89 1.05-6.13-4.45-4.34 6.15-.9L12 2.2z"
                fill={p.color}
                stroke="#FFFFFF"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          ) : p.kind === 'sparkle4' ? (
            <svg
              viewBox="0 0 24 24"
              width={p.size}
              height={p.size}
              className="block drop-shadow-[0_1px_3px_rgba(59,130,246,0.3)]"
            >
              <path
                d="M12 1.5C12.8 7.5 16.5 11.2 22.5 12C16.5 12.8 12.8 16.5 12 22.5C11.2 16.5 7.5 12.8 1.5 12C7.5 11.2 11.2 7.5 12 1.5Z"
                fill={p.color}
                stroke="#FFFFFF"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-full ring-1 ring-white/80"
              style={{ backgroundColor: p.color }}
            />
          )}
        </span>
      ))}
    </div>
  );
}
