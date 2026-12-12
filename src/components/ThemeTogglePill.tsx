import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeTogglePillProps {
  compact?: boolean;
}

export function ThemeTogglePill({ compact = false }: ThemeTogglePillProps) {
  const { isNight, preference, lightReading, effectiveBrightnessPercent, toggleQuickTheme } =
    useTheme();

  const label = isNight ? 'Mode Malam' : 'Mode Siang';
  const sourceNote =
    lightReading.source === 'sensor'
      ? 'sensor cahaya'
      : 'waktu lokal';
  const ariaLabel = isNight
    ? `Mode Malam sedang aktif${preference === 'auto' ? ` otomatis mengikuti ${sourceNote}` : ''}, kecerahan nyaman ${effectiveBrightnessPercent} persen. Ketuk untuk beralih ke Mode Siang.`
    : `Mode Siang sedang aktif${preference === 'auto' ? ` (otomatis menyesuaikan ${sourceNote})` : ''}, kecerahan ${effectiveBrightnessPercent} persen. Ketuk untuk mencoba Mode Malam.`;

  return (
    <button
      type="button"
      onClick={toggleQuickTheme}
      aria-pressed={isNight}
      aria-label={ariaLabel}
      title={
        preference === 'auto'
          ? `${lightReading.label} (${effectiveBrightnessPercent}%) · Ketuk untuk ubah`
          : `Kecerahan ${effectiveBrightnessPercent}% · Ketuk untuk ganti Mode Siang / Mode Malam`
      }
      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
        isNight
          ? 'border-[#546B99] bg-[#1E3158] text-[#FDE68A] hover:bg-[#263E6E]'
          : 'border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93B4F7] hover:bg-[#F2F6FF]'
      }`}
    >
      {isNight ? (
        <Moon className="h-3.5 w-3.5 shrink-0 fill-current text-[#FCD34D]" aria-hidden="true" />
      ) : (
        <Sun className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
      )}
      <span className={compact ? 'hidden sm:inline' : ''}>{label}</span>
    </button>
  );
}
