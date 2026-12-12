import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenTogglePillProps {
  compact?: boolean;
}

interface FullscreenDoc extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenEl extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getIsFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  const el = document.documentElement as FullscreenEl;
  const enabledFlag =
    typeof doc.fullscreenEnabled === 'boolean'
      ? doc.fullscreenEnabled
      : typeof doc.webkitFullscreenEnabled === 'boolean'
        ? doc.webkitFullscreenEnabled
        : false;
  const hasMethod =
    typeof el.requestFullscreen === 'function' ||
    typeof el.webkitRequestFullscreen === 'function';
  return enabledFlag && hasMethod;
}

function getCurrentFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function FullscreenTogglePill({ compact = false }: FullscreenTogglePillProps) {
  const [supported] = useState<boolean>(() => getIsFullscreenSupported());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getCurrentFullscreenElement()));

  useEffect(() => {
    if (!supported) return;
    const handleChange = () => {
      setIsFullscreen(Boolean(getCurrentFullscreenElement()));
    };
    document.addEventListener('fullscreenchange', handleChange);
    document.addEventListener('webkitfullscreenchange', handleChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      document.removeEventListener('webkitfullscreenchange', handleChange);
    };
  }, [supported]);

  if (!supported) return null;

  const handleToggle = async () => {
    const doc = document as FullscreenDoc;
    const el = document.documentElement as FullscreenEl;
    try {
      if (getCurrentFullscreenElement()) {
        if (typeof doc.exitFullscreen === 'function') {
          await doc.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        }
      } else if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Silently ignore if iframe permissions policy blocks fullscreen
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isFullscreen}
      aria-label={isFullscreen ? 'Keluar dari layar penuh' : 'Aktifkan layar penuh'}
      title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#C9D8F6] bg-white font-extrabold text-[#1E2B48] shadow-[0_2px_8px_-4px_rgba(30,43,72,0.16)] transition-all hover:border-[#3B66F5] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap ${
        compact ? 'min-h-[38px] px-2.5 py-1.5 text-xs' : 'min-h-[42px] px-3.5 py-2 text-xs'
      }`}
    >
      {isFullscreen ? (
        <Minimize2 className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
      ) : (
        <Maximize2 className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
      )}
      {!compact && <span>{isFullscreen ? 'Keluar Penuh' : 'Layar Penuh'}</span>}
    </button>
  );
}
