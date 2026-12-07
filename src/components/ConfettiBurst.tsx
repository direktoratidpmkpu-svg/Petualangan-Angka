import React, { useEffect, useMemo, useState } from 'react';

interface ConfettiBurstProps {
  /** Incrementing numeric trigger; 0 renders nothing */
  burstKey: number;
}

const CONFETTI_COLORS = [
  '#3B66F5',
  '#FACC15',
  '#34D399',
  '#FB923C',
  '#F472B6',
  '#60A5FA',
  '#A78BFA',
] as const;

export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (burstKey <= 0) return;
    setVisibleKey(burstKey);
    const timer = window.setTimeout(() => {
      setVisibleKey((current) => (current === burstKey ? 0 : current));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  const pieces = useMemo(() => {
    if (visibleKey <= 0) return [];
    return Array.from({ length: 30 }, (_, index) => {
      const left = ((index * 3.3 + (visibleKey * 17) % 19) % 94) + 3;
      const delay = (index % 7) * 0.055;
      const duration = 1.65 + (index % 5) * 0.22;
      const drift = (index % 2 === 0 ? 1 : -1) * (14 + (index % 4) * 10);
      const size = index % 3 === 0 ? 10 : 8;
      const isCircle = index % 4 === 0;
      const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];

      return {
        id: `${visibleKey}-${index}`,
        left,
        delay,
        duration,
        drift,
        size,
        isCircle,
        color,
      };
    });
  }, [visibleKey]);

  if (visibleKey <= 0 || pieces.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti-fall absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: p.isCircle ? `${p.size}px` : `${Math.round(p.size * 1.45)}px`,
              borderRadius: p.isCircle ? '9999px' : '3px',
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              '--confetti-duration': `${p.duration}s`,
              '--confetti-drift': `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
