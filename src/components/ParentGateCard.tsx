import React, { useEffect, useState } from 'react';
import { Settings2, ShieldCheck } from 'lucide-react';
import { ParentalGateModal } from './ParentalGateModal';

interface ParentGateCardProps {
  /** Incrementing this counter opens the Parental Gate modal programmatically */
  openRequestKey?: number;
}

export function ParentGateCard({ openRequestKey = 0 }: ParentGateCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (openRequestKey > 0) {
      setIsModalOpen(true);
    }
  }, [openRequestKey]);

  return (
    <>
      <section
        aria-labelledby="parent-gate-card-heading"
        className="w-full rounded-2xl border border-[#D7E2F0] bg-white px-4 py-4 shadow-2xs sm:px-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] text-[#3B66F5]"
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="parent-gate-card-heading"
                className="text-sm font-extrabold text-[#1E2B48]"
              >
                Untuk orang tua dan pendamping
              </h2>
              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#5B6B84]">
                Atur jumlah soal, batas angka, lihat kemajuan semua avatar, atau cadangkan progres.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#C9D8F6] bg-[#F3F7FF] px-4 py-2 text-xs font-extrabold text-[#1E3A8A] transition-colors hover:border-[#3B66F5] hover:bg-[#E7F0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer sm:text-sm"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            <span>Pengaturan &amp; Kemajuan</span>
          </button>
        </div>
      </section>

      <ParentalGateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
