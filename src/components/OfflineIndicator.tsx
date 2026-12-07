import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-2xl border border-[#EDD8AD] bg-[#FFFBF2] px-3.5 py-2 text-xs font-extrabold text-[#7A4D0E] shadow-md print:hidden"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#9A6316]" aria-hidden="true" />
      <span>Mode Offline · Belajar bersama Lala tetap lancar</span>
    </div>
  );
}
