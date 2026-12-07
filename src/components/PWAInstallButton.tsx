import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  /** Compact button for AppHeader; hides cleanly when native prompt & iOS guide aren't applicable */
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, canPromptNatively, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  // Compact header button only renders when installable and not already installed
  if (compact) {
    if (isInstalled || !isInstallable) {
      return null;
    }

    const handleClick = async () => {
      if (canPromptNatively) {
        await promptInstall();
      } else {
        setShowGuideModal(true);
      }
    };

    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          title="Pasang Petualangan Angka di layar utama agar bisa dimainkan offline"
          aria-label="Pasang aplikasi di layar utama"
          className="inline-flex h-9 items-center gap-1.5 rounded-[14px] border border-[#BFD4FA] bg-[#EFF6FF] px-2.5 text-xs font-extrabold text-[#1E3A8A] shadow-2xs transition-colors hover:border-[#3B66F5] hover:bg-[#DCE6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 shrink-0 text-[#3B66F5]" aria-hidden="true" />
          <span className="hidden sm:inline">Pasang</span>
        </button>

        {showGuideModal && (
          <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuideModal(false)} />
        )}
      </>
    );
  }

  // Full card inside CompanionAccordion (always helpful for parents, shows status when installed)
  if (isInstalled) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-4 py-3 text-xs font-bold text-[#14532D]">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-black">Aplikasi sudah terpasang!</strong> Petualangan Angka
          siap dimainkan langsung dari layar utama, termasuk saat tanpa koneksi internet.
        </p>
      </div>
    );
  }

  const handleCardAction = async () => {
    if (canPromptNatively) {
      await promptInstall();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] text-[#3B66F5]"
          >
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#1E2B48]">
              Pasang di Layar Utama &amp; Mode Offline
            </h3>
            <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#5B6B84]">
              Simpan Petualangan Angka di HP atau tablet agar bisa dibuka sekali ketuk dan tetap
              berjalan lancar meski tanpa internet.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCardAction}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#3B66F5] bg-white px-4 py-2 text-xs font-extrabold text-[#3B66F5] shadow-2xs transition-colors hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{canPromptNatively ? 'Pasang Aplikasi' : 'Cara Pasang'}</span>
        </button>
      </div>

      {showGuideModal && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuideModal(false)} />
      )}
    </>
  );
}

function InstallGuideModal({ isIOS, onClose }: { isIOS: boolean; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[420px] rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B66F5]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="pwa-guide-title" className="text-base font-black text-[#1E2B48]">
                Pasang di Layar Utama
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Bisa dimainkan offline bersama Lala
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan pemasangan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] text-[#5B6B84] transition-colors hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs font-semibold leading-relaxed text-[#475569] sm:text-[13px]">
          {isIOS ? (
            <>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  1
                </span>
                <span>
                  Ketuk ikon <strong className="font-extrabold text-[#1E2B48]">Bagikan</strong>{' '}
                  <Share className="inline h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" /> di
                  bagian bawah Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  2
                </span>
                <span>
                  Geser menu ke bawah lalu pilih{' '}
                  <strong className="font-extrabold text-[#1E2B48]">
                    Tambahkan ke Layar Utama (Add to Home Screen)
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  3
                </span>
                <span>
                  Ketuk <strong className="font-extrabold text-[#1E2B48]">Tambah</strong>. Ikon
                  Angka Lala siap dibuka kapan saja!
                </span>
              </li>
            </>
          ) : (
            <>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  1
                </span>
                <span>
                  Buka menu browser (ikon titik tiga ⋮ di kanan atas Chrome / Edge) atau ikon
                  instalasi di kolom alamat.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  2
                </span>
                <span>
                  Pilih{' '}
                  <strong className="font-extrabold text-[#1E2B48]">
                    Pasang aplikasi / Tambahkan ke layar utama
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl border border-[#E6EEF8] bg-[#F8FBFF] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B66F5] text-[11px] font-black text-white">
                  3
                </span>
                <span>
                  Setelah terpasang, anak bisa belajar berhitung bersama Lala tanpa perlu koneksi
                  internet.
                </span>
              </li>
            </>
          )}
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-[#3B66F5] px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}
