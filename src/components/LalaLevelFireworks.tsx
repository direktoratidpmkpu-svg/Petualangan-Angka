import React, { useEffect, useState } from 'react';

interface LalaLevelFireworksProps {
  /** Incrementing trigger key; 0 renders nothing */
  burstKey: number;
}

interface FireworkCluster {
  id: string;
  leftPct: number;
  topPct: number;
  delayMs: number;
  radius: number;
  colors: readonly [string, string, string];
  sparksCount: number;
}

const FIREWORK_CLUSTERS: readonly FireworkCluster[] = [
  {
    id: 'fw-left',
    leftPct: 16,
    topPct: 26,
    delayMs: 0,
    radius: 42,
    colors: ['#FACC15', '#FB923C', '#FDE047'],
    sparksCount: 10,
  },
  {
    id: 'fw-right',
    leftPct: 84,
    topPct: 24,
    delayMs: 220,
    radius: 44,
    colors: ['#34D399', '#60A5FA', '#A7F3D0'],
    sparksCount: 10,
  },
  {
    id: 'fw-center',
    leftPct: 50,
    topPct: 18,
    delayMs: 420,
    radius: 50,
    colors: ['#F472B6', '#FACC15', '#60A5FA'],
    sparksCount: 12,
  },
  {
    id: 'fw-mid-left',
    leftPct: 30,
    topPct: 58,
    delayMs: 650,
    radius: 36,
    colors: ['#A78BFA', '#60A5FA', '#FDE047'],
    sparksCount: 8,
  },
  {
    id: 'fw-mid-right',
    leftPct: 72,
    topPct: 54,
    delayMs: 820,
    radius: 38,
    colors: ['#FB923C', '#34D399', '#FACC15'],
    sparksCount: 8,
  },
];

export function LalaLevelFireworks({ burstKey }: LalaLevelFireworksProps) {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (burstKey <= 0) return;
    setVisibleKey(burstKey);
    const timer = window.setTimeout(() => {
      setVisibleKey((current) => (current === burstKey ? 0 : current));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  if (visibleKey <= 0) return null;

  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-visible"
    >
      {FIREWORK_CLUSTERS.map((cluster) => (
        <div
          key={cluster.id}
          className="absolute"
          style={{ left: `${cluster.leftPct}%`, top: `${cluster.topPct}%` }}
        >
          {/* Soft glowing core flash at explosion center */}
          <span
            className="animate-firework-core-flash absolute -top-3 -left-3 h-6 w-6 rounded-full"
            style={{
              background: `radial-gradient(circle, #FFFFFF 0%, ${cluster.colors[0]} 55%, transparent 100%)`,
              animationDelay: `${cluster.delayMs}ms`,
            }}
          />

          {/* Radial firework sparks (stars + glowing dots) */}
          {Array.from({ length: cluster.sparksCount }, (_, idx) => {
            const angle = (idx / cluster.sparksCount) * Math.PI * 2;
            const distance = cluster.radius * (idx % 2 === 0 ? 1 : 0.72);
            const dx = Math.round(Math.cos(angle) * distance);
            const dy = Math.round(Math.sin(angle) * distance);
            const color = cluster.colors[idx % cluster.colors.length];
            const isStar = idx % 2 === 0;
            const durationSec = 0.92 + (idx % 3) * 0.14;

            return (
              <span
                key={`${cluster.id}-s-${idx}`}
                className="animate-firework-spark absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
                style={
                  {
                    animationDelay: `${cluster.delayMs + (idx % 3) * 24}ms`,
                    '--fw-dx': `${dx}px`,
                    '--fw-dy': `${dy}px`,
                    '--fw-dur': `${durationSec}s`,
                  } as React.CSSProperties
                }
              >
                {isStar ? (
                  <svg viewBox="0 0 20 20" width="13" height="13" className="block">
                    <path
                      d="M10 1.4l2.2 4.6 5.1.7-3.7 3.6.9 5-4.5-2.4-4.5 2.4.9-5-3.7-3.6 5.1-.7L10 1.4z"
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <span
                    className="block h-2 w-2 rounded-full ring-1 ring-white/80"
                    style={{ backgroundColor: color }}
                  />
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
