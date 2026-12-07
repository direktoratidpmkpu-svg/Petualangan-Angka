import React, { useEffect, useMemo, useState } from 'react';
import { Award, RotateCcw, Sparkles } from 'lucide-react';
import { getLalaLevelInfo } from '../constants/lalaXp';
import { useProgress } from '../context/ProgressContext';
import { collectMistakeReviewQuestions } from '../lib/mistakeReview';
import { audioManager } from '../utils/audioManager';
import { LalaAchievementBadges } from './LalaAchievementBadges';
import { LalaLevelFireworks } from './LalaLevelFireworks';
import { LearningCertificateModal } from './LearningCertificateModal';
import { PracticeMistakesModal } from './PracticeMistakesModal';

export function LalaXpProfileCard() {
  const { activeAvatarId, activeAvatarMeta, activeProfile, markLalaLevelCelebrated } =
    useProgress();

  const levelInfo = getLalaLevelInfo(activeProfile.lalaXp ?? 0);
  const lastCelebrated = activeProfile.lastCelebratedLalaLevel ?? 1;
  const hasPendingLevelUp = levelInfo.level > lastCelebrated;

  const [fireworksKey, setFireworksKey] = useState(0);
  const [celebratingLevel, setCelebratingLevel] = useState<number | null>(null);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [isMistakePracticeOpen, setIsMistakePracticeOpen] = useState(false);

  const mistakeCount = useMemo(
    () => collectMistakeReviewQuestions(activeProfile).length,
    [activeProfile]
  );

  const prevAvatarRef = React.useRef(activeAvatarId);

  // Automatically trigger mini fireworks when arriving at profile or switching to an avatar after a level up
  useEffect(() => {
    if (prevAvatarRef.current !== activeAvatarId) {
      prevAvatarRef.current = activeAvatarId;
      if (!hasPendingLevelUp) {
        setCelebratingLevel(null);
      }
    }

    if (!hasPendingLevelUp) return;

    setCelebratingLevel(levelInfo.level);
    setFireworksKey((k) => k + 1);
    audioManager.playLevelUpFireworks();
    markLalaLevelCelebrated(levelInfo.level);
  }, [activeAvatarId, hasPendingLevelUp, levelInfo.level, markLalaLevelCelebrated]);

  const handleReplayFireworks = () => {
    setCelebratingLevel(levelInfo.level);
    setFireworksKey((k) => k + 1);
    audioManager.playLevelUpFireworks();
  };

  const xpRemaining = Math.max(0, levelInfo.xpRequiredForNext - levelInfo.xpInLevel);

  return (
    <>
      <section
        id="lala-xp-profile"
        aria-labelledby="lala-xp-heading"
        className="relative w-full rounded-3xl border border-[#C9D8F6] bg-white p-4 shadow-[0_5px_0_0_#D8E4FA] sm:p-5"
      >
        {/* Efek perayaan kembang api kecil saat Lala naik level */}
        <LalaLevelFireworks burstKey={fireworksKey} />

        <div className="relative z-10 flex flex-col gap-3.5">
          {/* Header Baris: Level Badge + Judul Lala + Total XP */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#93C5FD] bg-[#EFF6FF] shadow-2xs ${
                  celebratingLevel !== null ? 'animate-level-badge-pop' : ''
                }`}
              >
                <img
                  src="/images/lala.png?v=2"
                  alt=""
                  aria-hidden="true"
                  className="h-9 w-9 object-contain"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -bottom-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#3B66F5] px-1 text-[10px] font-black text-white shadow-2xs tabular-nums"
                >
                  {levelInfo.level}
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="lala-xp-heading"
                    className="text-sm font-black text-[#1E2B48] sm:text-base"
                  >
                    Level {levelInfo.level} · {levelInfo.title}
                  </h2>
                  <span aria-hidden="true" className="text-base leading-none">
                    {levelInfo.emoji}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
                  Pengalaman Lala bersama {activeAvatarMeta.emoji} {activeAvatarMeta.name}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-2.5 py-1 text-xs font-extrabold text-[#3B66F5] tabular-nums">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{levelInfo.currentXp} XP</span>
              </span>

              <button
                type="button"
                onClick={() => setIsCertificateOpen(true)}
                aria-label="Buka dan simpan Piagam Belajar"
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-2.5 py-1 text-[11px] font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
              >
                <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Piagam</span>
              </button>

              {levelInfo.level >= 2 && (
                <button
                  type="button"
                  onClick={handleReplayFireworks}
                  aria-label="Nyalakan kembang api perayaan level Lala"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-2.5 py-1 text-[11px] font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                >
                  <span aria-hidden="true">🎆</span>
                  <span>Rayakan</span>
                </button>
              )}
            </div>
          </div>

          {/* Banner Ucapan Naik Level (muncul otomatis setelah level up) */}
          {celebratingLevel !== null && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-2.5 text-xs font-extrabold text-[#7A4D0E]"
            >
              <span>
                🎆 Hore! Lala naik ke Level {celebratingLevel} ({levelInfo.title})!
              </span>
            </div>
          )}

          {/* Bar Progres XP ke Level Berikutnya */}
          <div>
            <div
              role="progressbar"
              aria-valuenow={levelInfo.xpInLevel}
              aria-valuemin={0}
              aria-valuemax={levelInfo.xpRequiredForNext}
              aria-label={`Pengalaman Lala menuju Level ${levelInfo.level + 1}: ${levelInfo.xpInLevel} dari ${levelInfo.xpRequiredForNext} XP`}
              className="h-3.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3B66F5] via-[#60A5FA] to-[#34D399] transition-all duration-500 ease-out"
                style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
              />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#5B6B84] tabular-nums">
              <span>
                {levelInfo.xpInLevel} / {levelInfo.xpRequiredForNext} XP menuju Level{' '}
                {levelInfo.level + 1}
              </span>
              <span className="text-[#3B66F5]">
                {xpRemaining > 0
                  ? `${xpRemaining} XP lagi untuk naik level`
                  : 'Siap naik level!'}
              </span>
            </div>
          </div>

          {/* Ajak Latih Ulang Soal Sulit jika ada soal yang sebelumnya belum pas */}
          {mistakeCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#EDD8AD] bg-[#FFFBF2] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#7A4D0E]">
                  Ada {mistakeCount} soal sulit yang siap ditaklukkan!
                </p>
                <p className="text-[11px] font-semibold text-[#9A6316]">
                  Yuk ulangi santai bersama tips Lala agar makin mantap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMistakePracticeOpen(true)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#9A6316] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-colors hover:bg-[#7A4D0E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Latih Ulang ({mistakeCount})</span>
              </button>
            </div>
          )}

          {/* Koleksi Badge Prestasi Visual di Profil Lala */}
          <LalaAchievementBadges />
        </div>
      </section>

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
