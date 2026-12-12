import React, { useCallback, useEffect, useRef, useState } from 'react';

const INITIAL_CHECK_DELAY_MS = 10_000;
const VISIBILITY_MIN_INTERVAL_MS = 60_000;
const PERIODIC_CHECK_INTERVAL_MS = 5 * 60_000;
const SW_UPDATE_TIMEOUT_MS = 2_000;

export function UpdateNotifier() {
  const [hasUpdate, setHasUpdate] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const lastCheckedAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const checkForUpdate = useCallback(async (force = false) => {
    if (!import.meta.env.PROD) return;
    if (inFlightRef.current) return;

    const now = Date.now();
    if (!force && now - lastCheckedAtRef.current < VISIBILITY_MIN_INTERVAL_MS) {
      return;
    }

    inFlightRef.current = true;
    lastCheckedAtRef.current = now;

    try {
      const response = await fetch(`./version.json?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!response.ok) return;

      const data: unknown = await response.json();
      if (
        typeof data === 'object' &&
        data !== null &&
        'buildId' in data &&
        typeof (data as { buildId: unknown }).buildId === 'string'
      ) {
        const remoteBuildId = (data as { buildId: string }).buildId.trim();
        if (remoteBuildId.length > 0 && remoteBuildId !== __APP_BUILD_ID__) {
          setHasUpdate(true);
        }
      }
    } catch {
      // Offline or fetch/parse failure: fail silently without disrupting the app
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || hasUpdate || dismissed) return;

    // a. 10 detik setelah halaman dimuat
    const initialTimer = window.setTimeout(() => {
      void checkForUpdate(true);
    }, INITIAL_CHECK_DELAY_MS);

    // b. Saat pengguna kembali membuka tab/aplikasi (jeda minimal 60 detik)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // c. Setiap 5 menit sekali selama tab sedang aktif
    const periodicTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    }, PERIODIC_CHECK_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(periodicTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkForUpdate, dismissed, hasUpdate]);

  const handleRefresh = async () => {
    if (isUpdating) return;
    setIsUpdating(true);

    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const updatePromise = navigator.serviceWorker
          .getRegistrations()
          .then((registrations) =>
            Promise.all(
              registrations.map((reg) =>
                reg.update().catch(() => undefined)
              )
            )
          )
          .catch(() => undefined);

        const timeoutPromise = new Promise<void>((resolve) => {
          window.setTimeout(resolve, SW_UPDATE_TIMEOUT_MS);
        });

        await Promise.race([updatePromise, timeoutPromise]);
      }
    } catch {
      // Ignore Service Worker update errors and proceed to reload safely
    }

    window.location.reload();
  };

  if (!import.meta.env.PROD || !hasUpdate || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[9990] mx-auto w-auto max-w-[400px] sm:inset-x-auto sm:right-5 sm:bottom-5 print:hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#C9D8F6] bg-white px-4 py-3 text-[#1E2B48] shadow-[0_6px_24px_rgba(30,43,72,0.16)]">
        <p className="min-w-0 flex-1 text-xs font-extrabold leading-snug sm:text-sm">
          Versi baru aplikasi tersedia.
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            disabled={isUpdating}
            className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 py-1.5 text-xs font-extrabold text-[#475569] transition-colors hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] disabled:opacity-60 cursor-pointer"
          >
            Nanti
          </button>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isUpdating}
            className="inline-flex min-h-[36px] items-center justify-center rounded-xl bg-[#3B66F5] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] disabled:opacity-70 cursor-pointer"
          >
            {isUpdating ? 'Memperbarui...' : 'Perbarui'}
          </button>
        </div>
      </div>
    </div>
  );
}
