import React, { useId, useMemo, useState } from 'react';
import { Award, Settings2, ShieldCheck } from 'lucide-react';
import { STAR_MAP_STICKER_IDS } from '../constants/avatars';
import { useProgress } from '../context/ProgressContext';
import { AppLink } from '../context/RouterContext';
import { collectMistakeReviewQuestions } from '../lib/mistakeReview';
import { LearningCertificateModal } from './LearningCertificateModal';
import { LearningLogPanel } from './LearningLogPanel';
import { ParentalGateModal } from './ParentalGateModal';
import { PracticeMistakesModal } from './PracticeMistakesModal';
import { PWAInstallButton } from './PWAInstallButton';

interface CompanionAccordionProps {
  defaultOpen?: boolean;
  fullWidth?: boolean;
}

export function CompanionAccordion({
  defaultOpen = false,
  fullWidth = false,
}: CompanionAccordionProps = {}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isGateOpen, setIsGateOpen] = useState(false);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [isMistakePracticeOpen, setIsMistakePracticeOpen] = useState(false);
  const panelId = useId();

  const { activeAvatarMeta, activeProfile } = useProgress();
  const unlockedStickers = STAR_MAP_STICKER_IDS.filter(
    (id) => activeProfile.starMapStickers[id]
  ).length;
  const mistakeCount = useMemo(
    () => collectMistakeReviewQuestions(activeProfile).length,
    [activeProfile]
  );

  return (
    <>
      <section
        aria-label="Pengaturan dan kemajuan untuk orang tua dan pendamping"
        className={`w-full transition-all duration-150 ${
          fullWidth || isOpen ? 'max-w-full' : 'mx-auto max-w-[540px] sm:ml-auto sm:mr-0'
        }`}
      >
        <div className="overflow-hidden rounded-2xl border border-[#D7E2F0] bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls={panelId}
            className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#F7FAFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B66F5] cursor-pointer sm:px-5"
          >
            <span className="inline-flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`inline-block text-[10px] text-[#475569] transition-transform duration-150 ${
                  isOpen ? 'rotate-90' : 'rotate-0'
                }`}
              >
                ▶
              </span>
              <span>Pengaturan &amp; Kemajuan</span>
            </span>

            <span className="text-xs font-bold text-[#64748B] whitespace-nowrap">
              {activeAvatarMeta.emoji} {activeAvatarMeta.name}
            </span>
          </button>

          {isOpen && (
            <div
              id={panelId}
              className="space-y-4 border-t border-[#E6EEF8] px-4 py-4 text-sm text-[#475569] sm:px-5 sm:py-5"
            >
              {/* Kotak Untuk orang tua dan pendamping dengan Parental Gate */}
              <div className="rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] text-[#3B66F5]"
                    >
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-[#1E2B48]">
                        Untuk orang tua dan pendamping
                      </h2>
                      <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#5B6B84]">
                        Ubah jumlah soal ({activeProfile.companionSettings.questionsPerSession}{' '}
                        soal), batas angka (sampai {activeProfile.companionSettings.maxNumber}),
                        cetak Piagam Belajar, lihat progres seluruh avatar, atau ekspor cadangan
                        JSON.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCertificateOpen(true)}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-2 text-xs font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
                    >
                      <Award className="h-4 w-4" aria-hidden="true" />
                      <span>Piagam Belajar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsGateOpen(true)}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 cursor-pointer sm:text-sm"
                    >
                      <Settings2 className="h-4 w-4" aria-hidden="true" />
                      <span>Pengaturan &amp; Kemajuan</span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECFC] pt-3 text-xs font-bold text-[#5B6B84]">
                  <span className="tabular-nums">
                    {activeAvatarMeta.emoji} {activeAvatarMeta.name}: ★ {activeProfile.totalStars}{' '}
                    bintang · {unlockedStickers}/{STAR_MAP_STICKER_IDS.length} stiker ·{' '}
                    {activeProfile.completedSessionsCount} sesi selesai
                  </span>

                  <div className="flex flex-wrap items-center gap-3 font-extrabold">
                    <AppLink
                      to="/tambah-kurang"
                      className="text-[#3B66F5] underline-offset-4 hover:underline"
                    >
                      Tambah &amp; Kurang →
                    </AppLink>
                    <AppLink
                      to="/kali-bagi"
                      className="text-[#9A6316] underline-offset-4 hover:underline"
                    >
                      Kali &amp; Bagi →
                    </AppLink>
                  </div>
                </div>
              </div>

              {/* Kartu Pasang Aplikasi di Layar Utama / Mode Offline (PWA) */}
              <PWAInstallButton />

              {/* Log Belajar: Riwayat 10 Soal Terakhir + Tombol Latih Ulang Soal Sulit */}
              <LearningLogPanel
                entries={activeProfile.learningLog ?? []}
                avatarName={activeAvatarMeta.name}
                avatarEmoji={activeAvatarMeta.emoji}
                mistakeCount={mistakeCount}
                onPracticeMistakes={() => setIsMistakePracticeOpen(true)}
                headingId={`accordion-log-${panelId}`}
              />
            </div>
          )}
        </div>
      </section>

      <ParentalGateModal
        isOpen={isGateOpen}
        onClose={() => setIsGateOpen(false)}
      />

      <LearningCertificateModal
        isOpen={isCertificateOpen}
        onClose={() => setIsCertificateOpen(false)}
      />

      <PracticeMistakesModal
        isOpen={isMistakePracticeOpen}
        onClose={() => setIsMistakePracticeOpen(false)}
      />
    </>
  );
}
