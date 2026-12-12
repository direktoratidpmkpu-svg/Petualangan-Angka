import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  normalizeHour12,
  normalizeMinute60,
  PERIOD_META,
  type TimeOfDayPeriod,
} from '../lib/clockGenerator';

interface InteractiveClockProps {
  hour: number;
  minute: number;
  size?: number;
  period?: TimeOfDayPeriod;
  showMinuteHelpers?: boolean;
  /** Which hand moves when a child taps or drags on the clock face */
  interactiveHand?: 'hour' | 'minute' | null;
  onSelectHour?: (hour: number) => void;
  onSelectMinute?: (minute: number) => void;
  celebrate?: boolean;
}

const DIAL_NUMBERS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

/**
 * Computes the next continuous angle along the shortest rotational path (clockwise bias at 180°)
 * so crossing 12 o'clock (330° -> 0° or 270° -> 0°) glides smoothly instead of whipping backwards.
 */
function advanceUnwrappedAngle(currentDeg: number, targetMod360: number): number {
  const normalizedTarget = ((targetMod360 % 360) + 360) % 360;
  const currentMod = ((currentDeg % 360) + 360) % 360;
  let delta = normalizedTarget - currentMod;
  if (delta > 180) {
    delta -= 360;
  } else if (delta <= -180) {
    delta += 360;
  }
  return currentDeg + delta;
}

function getPointerClockAngleDeg(
  svgElement: SVGSVGElement,
  clientX: number,
  clientY: number
): number {
  const rect = svgElement.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  // Convert atan2 (0° at 3 o'clock) to clock degrees (0° at 12 o'clock, increasing clockwise)
  const rad = Math.atan2(dy, dx);
  const deg = (rad * 180) / Math.PI + 90;
  return ((deg % 360) + 360) % 360;
}

export function InteractiveClock({
  hour,
  minute,
  size = 264,
  period,
  showMinuteHelpers = true,
  interactiveHand = null,
  onSelectHour,
  onSelectMinute,
  celebrate = false,
}: InteractiveClockProps) {
  const gradientId = useId();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastDragValueRef = useRef<number | null>(null);

  const safeHour = normalizeHour12(hour);
  const safeMinute = normalizeMinute60(minute);

  const targetMinuteMod = safeMinute * 6;
  const targetHourMod = (safeHour % 12) * 30 + safeMinute * 0.5;

  const [minuteDeg, setMinuteDeg] = useState<number>(() => targetMinuteMod);
  const [hourDeg, setHourDeg] = useState<number>(() => targetHourMod);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isAnimatingMotion, setIsAnimatingMotion] = useState<boolean>(false);

  // Sync smooth continuous unwrapped rotation whenever hour/minute props change
  useEffect(() => {
    if (isDraggingRef.current) return;
    setMinuteDeg((prev) => advanceUnwrappedAngle(prev, targetMinuteMod));
    setHourDeg((prev) => advanceUnwrappedAngle(prev, targetHourMod));
    setIsAnimatingMotion(true);
    const timer = window.setTimeout(() => {
      setIsAnimatingMotion(false);
    }, 560);
    return () => window.clearTimeout(timer);
  }, [targetHourMod, targetMinuteMod]);

  const isInteractive = interactiveHand !== null;
  const periodInfo = period ? PERIOD_META[period] : null;

  const handleDialNumberClick = (num: number) => {
    if (interactiveHand === 'hour' && onSelectHour) {
      onSelectHour(num);
    } else if (interactiveHand === 'minute' && onSelectMinute) {
      const nextMinute = num === 12 ? 0 : num * 5;
      onSelectMinute(nextMinute);
    }
  };

  const applyPointerAngle = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg || !interactiveHand) return;

      const angleMod = getPointerClockAngleDeg(svg, clientX, clientY);

      if (interactiveHand === 'hour') {
        setHourDeg((prev) => advanceUnwrappedAngle(prev, angleMod));
        const snappedSector = Math.round(angleMod / 30) % 12;
        const nextHour = snappedSector === 0 ? 12 : snappedSector;
        if (lastDragValueRef.current !== nextHour) {
          lastDragValueRef.current = nextHour;
          onSelectHour?.(nextHour);
        }
      } else if (interactiveHand === 'minute') {
        setMinuteDeg((prev) => advanceUnwrappedAngle(prev, angleMod));
        const snappedFiveMin = (Math.round(angleMod / 30) % 12) * 5;
        // Let the hour hand glide smoothly in tandem as the child spins the minute hand
        const previewHourMod = (safeHour % 12) * 30 + (angleMod / 360) * 30;
        setHourDeg((prev) => advanceUnwrappedAngle(prev, previewHourMod));
        if (lastDragValueRef.current !== snappedFiveMin) {
          lastDragValueRef.current = snappedFiveMin;
          onSelectMinute?.(snappedFiveMin);
        }
      }
    },
    [interactiveHand, onSelectHour, onSelectMinute, safeHour]
  );

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!isInteractive) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    isDraggingRef.current = true;
    lastDragValueRef.current = interactiveHand === 'hour' ? safeHour : safeMinute;
    setIsDragging(true);

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Optional pointer capture
    }

    applyPointerAngle(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRef.current) return;
    applyPointerAngle(event.clientX, event.clientY);
  };

  const finishDrag = useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    lastDragValueRef.current = null;
    setIsDragging(false);
    // Smoothly snap hands onto exact clean target angle after releasing finger/mouse
    setMinuteDeg((prev) => advanceUnwrappedAngle(prev, targetMinuteMod));
    setHourDeg((prev) => advanceUnwrappedAngle(prev, targetHourMod));
  }, [targetHourMod, targetMinuteMod]);

  const handTransition = isDragging
    ? 'none'
    : 'transform 520ms cubic-bezier(0.22, 1.12, 0.36, 1)';

  return (
    <div className="flex flex-col items-center gap-3">
      {periodInfo && (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${periodInfo.badgeBorder} ${periodInfo.badgeBg} ${periodInfo.badgeText}`}
        >
          <span aria-hidden="true">{periodInfo.emoji}</span>
          <span>Suasana {periodInfo.label}</span>
        </span>
      )}

      <div
        className={`relative select-none transition-transform duration-300 ${
          celebrate ? 'scale-[1.03]' : ''
        }`}
        style={{ width: size, height: size }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 260 260"
          role="img"
          aria-label={`Jam analog menunjukkan pukul ${safeHour} lewat ${safeMinute} menit`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className={`h-full w-full drop-shadow-[0_8px_18px_rgba(30,43,72,0.12)] ${
            isInteractive
              ? isDragging
                ? 'cursor-grabbing touch-none'
                : 'cursor-grab touch-none'
              : ''
          }`}
        >
          <defs>
            <radialGradient id={gradientId} cx="42%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F4F8FF" />
            </radialGradient>
          </defs>

          {/* Bingkai luar jam yang ceria */}
          <circle
            cx="130"
            cy="130"
            r="124"
            fill={celebrate ? '#FEF3C7' : '#DBEAFE'}
            stroke={celebrate ? '#F59E0B' : '#3B66F5'}
            strokeWidth="6"
          />

          {/* Wajah jam */}
          <circle
            cx="130"
            cy="130"
            r="112"
            fill={`url(#${gradientId})`}
            stroke="#BFDBFE"
            strokeWidth="2"
          />

          {/* Lingkaran bantu lembut di dalam */}
          <circle
            cx="130"
            cy="130"
            r="68"
            fill="none"
            stroke="#E2ECFC"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          />

          {/* 60 Garis penanda menit */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
            const isFiveMin = idx % 5 === 0;
            const rOuter = 107;
            const rInner = isFiveMin ? 98 : 102;
            const x1 = 130 + rInner * Math.cos(angleRad);
            const y1 = 130 + rInner * Math.sin(angleRad);
            const x2 = 130 + rOuter * Math.cos(angleRad);
            const y2 = 130 + rOuter * Math.sin(angleRad);

            return (
              <line
                key={`tick-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isFiveMin ? '#3B66F5' : '#CBD5E1'}
                strokeWidth={isFiveMin ? 2.6 : 1.2}
                strokeLinecap="round"
              />
            );
          })}

          {/* Angka menit kecil di tepi (00, 05, 10, ..., 55) untuk membantu anak belajar */}
          {showMinuteHelpers &&
            DIAL_NUMBERS.map((num) => {
              const minuteVal = num === 12 ? 0 : num * 5;
              const angleRad = ((num * 30 - 90) * Math.PI) / 180;
              const x = 130 + 102 * Math.cos(angleRad);
              const y = 130 + 102 * Math.sin(angleRad);
              const isHighlighted = minuteVal === safeMinute;

              return (
                <text
                  key={`min-helper-${num}`}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isHighlighted ? '#EA580C' : '#64748B'}
                  fontSize="8.5"
                  fontWeight={isHighlighted ? '900' : '700'}
                >
                  {String(minuteVal).padStart(2, '0')}
                </text>
              );
            })}

          {/* Angka 1–12 pada wajah jam (bisa diketuk atau diseret saat mode interaktif) */}
          {DIAL_NUMBERS.map((num) => {
            const angleRad = ((num * 30 - 90) * Math.PI) / 180;
            const radius = showMinuteHelpers ? 80 : 84;
            const x = 130 + radius * Math.cos(angleRad);
            const y = 130 + radius * Math.sin(angleRad);

            const isHourSelected = num === safeHour;
            const minuteTargetNum = safeMinute === 0 ? 12 : Math.round(safeMinute / 5) || 12;
            const isMinuteSelected = num === minuteTargetNum && safeMinute % 5 === 0;

            const showActiveRing =
              (interactiveHand === 'hour' && isHourSelected) ||
              (interactiveHand === 'minute' && isMinuteSelected);

            return (
              <g
                key={`num-${num}`}
                style={{ cursor: isInteractive ? 'pointer' : 'default' }}
                role={isInteractive ? 'button' : undefined}
                tabIndex={isInteractive ? 0 : undefined}
                aria-label={
                  interactiveHand === 'hour'
                    ? `Pilih jam ${num}`
                    : interactiveHand === 'minute'
                      ? `Pilih ${num === 12 ? 0 : num * 5} menit`
                      : undefined
                }
                onKeyDown={
                  isInteractive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleDialNumberClick(num);
                        }
                      }
                    : undefined
                }
              >
                <circle
                  cx={x}
                  cy={y}
                  r={isInteractive ? 15 : 13}
                  fill={
                    showActiveRing
                      ? interactiveHand === 'hour'
                        ? '#EFF6FF'
                        : '#FFF3E6'
                      : 'transparent'
                  }
                  stroke={
                    showActiveRing
                      ? interactiveHand === 'hour'
                        ? '#3B66F5'
                        : '#EA580C'
                      : 'transparent'
                  }
                  strokeWidth="2"
                  className="transition-colors duration-200"
                />
                <text
                  x={x}
                  y={y + 0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={
                    isHourSelected
                      ? '#1D4ED8'
                      : isMinuteSelected && interactiveHand === 'minute'
                        ? '#EA580C'
                        : '#1E2B48'
                  }
                  fontSize="17"
                  fontWeight="900"
                >
                  {num}
                </text>
              </g>
            );
          })}

          {/* Jarum Panjang (Menit — Oranye cerah) dengan rotasi kontinyu halus */}
          <g
            className="clock-hand-smooth"
            style={{
              transform: `rotate(${minuteDeg}deg)`,
              transformOrigin: '130px 130px',
              transition: handTransition,
              filter:
                interactiveHand === 'minute' && (isDragging || isAnimatingMotion)
                  ? 'drop-shadow(0 0 5px rgba(234, 88, 12, 0.45))'
                  : 'drop-shadow(0 2px 2px rgba(30, 43, 72, 0.16))',
            }}
          >
            <line
              x1="130"
              y1="142"
              x2="130"
              y2="52"
              stroke="#EA580C"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <polygon points="130,42 123,56 137,56" fill="#EA580C" />
          </g>

          {/* Jarum Pendek (Jam — Biru tegas) dengan rotasi kontinyu halus */}
          <g
            className="clock-hand-smooth"
            style={{
              transform: `rotate(${hourDeg}deg)`,
              transformOrigin: '130px 130px',
              transition: handTransition,
              filter:
                interactiveHand === 'hour' && (isDragging || isAnimatingMotion)
                  ? 'drop-shadow(0 0 5px rgba(59, 102, 245, 0.45))'
                  : 'drop-shadow(0 2px 2px rgba(30, 43, 72, 0.18))',
            }}
          >
            <line
              x1="130"
              y1="138"
              x2="130"
              y2="78"
              stroke="#3B66F5"
              strokeWidth="9.5"
              strokeLinecap="round"
            />
            <polygon points="130,67 121.5,82 138.5,82" fill="#3B66F5" />
          </g>

          {/* Lingkaran kilau lembut di poros saat jarum sedang berputar */}
          {(isDragging || isAnimatingMotion) && (
            <circle
              cx="130"
              cy="130"
              r="14"
              fill={interactiveHand === 'minute' ? '#FDBA74' : '#93C5FD'}
              opacity="0.45"
            />
          )}

          {/* Poros tengah emas */}
          <circle cx="130" cy="130" r="9.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      </div>

      {/* Petunjuk singkat seret/ketuk saat interaktif */}
      {isInteractive && (
        <p className="text-[11px] font-bold text-[#5B6B84]">
          Putar dengan mengetuk atau menyeret jarum langsung di wajah jam
        </p>
      )}

      {/* Legenda warna jarum agar anak tidak bingung */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-extrabold">
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-[#EFF6FF] px-2.5 py-1 text-[#1E3A8A]">
          <span aria-hidden="true" className="h-2.5 w-4 rounded-full bg-[#3B66F5]" />
          <span>Jarum Pendek = Jam</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#FDBA74] bg-[#FFF3E6] px-2.5 py-1 text-[#9A3412]">
          <span aria-hidden="true" className="h-2 w-5 rounded-full bg-[#EA580C]" />
          <span>Jarum Panjang = Menit</span>
        </span>
      </div>
    </div>
  );
}
