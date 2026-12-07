import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Flame,
  Gift,
  Lightbulb,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  AVATAR_ACCESSORY_BY_ID,
  getNextUnownedRareAccessory,
} from '../constants/avatarAccessories';
import { useProgress } from '../context/ProgressContext';
import {
  createDefaultDailyPuzzleProgress,
  getDailyMathPuzzle,
  shouldAwardRareAccessoryToday,
} from '../lib/dailyPuzzleGenerator';
import { audioManager, isSpeechSynthesisSupported } from '../utils/audioManager';
import { AnswerStarBurst } from './AnswerStarBurst';
import { AccessoryThumbnail } from './AvatarPortrait';
import {
  SurpriseGiftBoxModal,
  type SurpriseGiftPayload,
} from './SurpriseGiftBoxModal';

const CHOICE_STYLES = [
  'border-2 border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_4px_0_0_#BFDBFE] hover:bg-[#DBEAFE]',
  'border-2 border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412] shadow-[0_4px_0_0_#FED7AA] hover:bg-[#FFEDD5]',
  'border-2 border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D] shadow-[0_4px_0_0_#BBF7D0] hover:bg-[#DCFCE7]',
] as const;

export function DailyPuzzleCard() {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    completeDailyPuzzle,
    toggleEquipAvatarAccessory,
    updateCompanionSettings,
  } = useProgress();

  const puzzle = useMemo(() => getDailyMathPuzzle(), []);
  const dailyState = activeProfile.dailyPuzzle ?? createDefaultDailyPuzzleProgress();
  const wardrobe = activeProfile.avatarWardrobe;
  const { soundEnabled } = activeProfile.companionSettings;

  const isSolvedToday = dailyState.lastSolvedDate === puzzle.dateKey;

  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [justSolvedToday, setJustSolvedToday] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [surpriseGift, setSurpriseGift] = useState<SurpriseGiftPayload | null>(null);

  // Reset local interactive attempts when switching avatar profiles
  useEffect(() => {
    setWrongChoices([]);
    setShowHint(false);
    setJustSolvedToday(false);
    setIsSpeaking(false);
    setSurpriseGift(null);
  }, [activeAvatarId, puzzle.dateKey]);

  const nextCandidateRare = useMemo(
    () => getNextUnownedRareAccessory(wardrobe.ownedIds, puzzle.seedValue),
    [wardrobe.ownedIds, puzzle.seedValue]
  );

  const willRewardRareToday = shouldAwardRareAccessoryToday(
    dailyState.totalSolved + 1,
    Boolean(nextCandidateRare)
  );

  const todayReward =
    isSolvedToday && dailyState.lastReward?.dateKey === puzzle.dateKey
      ? dailyState.lastReward
      : null;

  const wonRareAccessory = todayReward?.rareAccessoryId
    ? AVATAR_ACCESSORY_BY_ID[todayReward.rareAccessoryId] ?? null
    : null;

  const isWonRareEquipped = Boolean(
    wonRareAccessory && wardrobe.equipped[wonRareAccessory.slot] === wonRareAccessory.id
  );

  const handleSelectChoice = (choice: number, index: number) => {
    if (isSolvedToday || wrongChoices.includes(choice)) return;

    if (choice === puzzle.answer) {
      const reward = completeDailyPuzzle({
        dateKey: puzzle.dateKey,
        seedValue: puzzle.seedValue,
      });
      setJustSolvedToday(true);
      setStarBurstKey((prev) => prev + 1);
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      audioManager.playCorrectChime();
      if (!reward.alreadySolved) {
        setSurpriseGift({
          title: reward.rareAccessoryId
            ? 'Hore! Kamu Dapat Aksesoris Langka!'
            : 'Hore! Hadiah Bintang Bonus!',
          subtitle: puzzle.solutionNote,
          accessoryId: reward.rareAccessoryId,
          isRareAccessory: Boolean(reward.rareAccessoryId),
          bonusStars: reward.bonusStars,
          xpEarned: reward.xpEarned,
          alreadyEquipped: false,
        });
      }
      void audioManager.playLalaVoice('lala-benar', {
        allowSpeechFallback: false,
        delayMs: 320,
      });
    } else {
      setWrongChoices((prev) => [...prev, choice]);
      setShowHint(true);
      audioManager.playAnswerPop(index);
      audioManager.playGentleNudge();
    }
  };

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      return;
    }
    if (!soundEnabled) {
      audioManager.setEnabled(true);
      updateCompanionSettings({ soundEnabled: true });
    }
    void audioManager.speakLalaQuestion(puzzle.spokenText, {
      callbacks: {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      },
    });
  };

  const handleEquipWonRare = () => {
    if (!wonRareAccessory) return;
    toggleEquipAvatarAccessory(wonRareAccessory.id);
    audioManager.playStickerStick();
  };

  const lastWrongChoice =
    wrongChoices.length > 0 ? wrongChoices[wrongChoices.length - 1] : null;
  const canSpeak = isSpeechSynthesisSupported();

  return (
    <section
      id="teka-teki-harian"
      aria-labelledby="teka-teki-harian-heading"
      className={`rounded-3xl border p-4 shadow-[0_6px_0_0_#E8D5B0] transition-colors sm:p-6 ${
        isSolvedToday
          ? 'border-[#BBE7CE] bg-[#EFFAF3]'
          : 'border-[#EDD8AD] bg-[#FFFBF2]'
      }`}
    >
      {/* Top Row: Date + Category + Reward Preview */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[#9A6316]">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Teka-teki Harian</span>
            <span aria-hidden="true">·</span>
            <span>{puzzle.dateLabel}</span>
          </div>
          <h2
            id="teka-teki-harian-heading"
            className="mt-1 text-lg font-black tracking-tight text-[#1E2B48] sm:text-xl"
          >
            {puzzle.categoryLabel}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tabular-nums">
          {dailyState.streakDays > 0 && (
            <span className="inline-flex items-center gap-1 text-[#9A6316]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dailyState.streakDays} hari beruntun</span>
            </span>
          )}
          {dailyState.streakDays > 0 && (
            <span aria-hidden="true" className="text-[#94A3B8]">
              ·
            </span>
          )}
          {isSolvedToday ? (
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Selesai hari ini</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#9A6316]">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {willRewardRareToday
                  ? 'Hadiah: Aksesoris Langka + 2 ★'
                  : 'Hadiah: Bonus +5 ★'}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Riddle Prompt & Visual Equation */}
      <div className="mt-3.5 rounded-2xl border border-[#F3E6C8] bg-white px-4 py-4 sm:px-5">
        <p className="text-sm font-bold leading-relaxed text-[#1E2B48] sm:text-[15px]">
          {puzzle.riddlePrompt}
        </p>

        <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] px-4 py-3 text-center">
          <p className="text-lg font-black tracking-wide text-[#1E2B48] tabular-nums sm:text-2xl">
            {puzzle.visualEquation}
          </p>
        </div>

        {/* Utility Controls: Lala Berbicara + Hint Toggle */}
        {!isSolvedToday && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {canSpeak && (
                <button
                  type="button"
                  onClick={handleToggleSpeak}
                  aria-pressed={isSpeaking}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap ${
                    isSpeaking
                      ? 'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]'
                      : 'border-[#EDD8AD] bg-[#FEF6DC] text-[#7A4D0E] hover:bg-[#FCF4E3]'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Berhenti</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Dengar Lala</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                aria-expanded={showHint}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#9A6316] hover:text-[#7A4D0E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
              >
                <Lightbulb className="h-3.5 w-3.5 text-[#B88218]" aria-hidden="true" />
                <span>{showHint ? 'Tutup petunjuk' : 'Petunjuk Lala'}</span>
              </button>
            </div>

            <span className="text-[11px] font-bold text-[#64748B]">
              1 soal unik setiap hari · Profil {activeAvatarMeta.name}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Answer Choices (Unsolved) */}
      {!isSolvedToday && (
        <>
          <div
            role="group"
            aria-label="Pilihan jawaban Teka-teki Harian"
            className="mt-4 grid grid-cols-3 gap-3"
          >
            {puzzle.choices.map((choice, idx) => {
              const isWrong = wrongChoices.includes(choice);
              const styleClass = isWrong
                ? 'border-2 border-[#FCD34D] bg-[#FEF9C3]/80 text-[#92400E] opacity-55 shadow-none cursor-not-allowed'
                : `${CHOICE_STYLES[idx % CHOICE_STYLES.length]} cursor-pointer active:translate-y-0.5 active:shadow-none`;

              return (
                <div key={`${puzzle.dateKey}-opt-${choice}`} className="relative">
                  <AnswerStarBurst
                    active={justSolvedToday && choice === puzzle.answer}
                    burstKey={starBurstKey}
                  />
                  <button
                    type="button"
                    disabled={isWrong}
                    onClick={() => handleSelectChoice(choice, idx)}
                    aria-label={`Pilih jawaban ${choice}`}
                    className={`flex min-h-[64px] w-full items-center justify-center rounded-2xl text-2xl font-black tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] focus-visible:ring-offset-2 sm:min-h-[70px] sm:text-3xl ${styleClass}`}
                  >
                    {choice}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Gentle Lala Hint / Wrong-Answer Coaching */}
          {showHint && (
            <div
              role="status"
              aria-live="polite"
              className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-[#E6CE82] bg-[#FEFCE8] px-4 py-3 text-left"
            >
              <Lightbulb
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B88218]"
                aria-hidden="true"
              />
              <div className="text-xs font-bold leading-relaxed text-[#7A4D0E] sm:text-[13px]">
                <p>{puzzle.hintText}</p>
                {lastWrongChoice !== null && (
                  <p className="mt-1 font-extrabold text-[#92400E]">
                    {lastWrongChoice > puzzle.answer
                      ? `Pilihan ${lastWrongChoice} masih sedikit terlalu besar, coba angka yang lebih kecil ya!`
                      : `Pilihan ${lastWrongChoice} masih sedikit terlalu kecil, coba angka yang lebih besar ya!`}
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Solved Today Celebration & Reward Box */}
      {isSolvedToday && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-[#BBE7CE] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3]">
              <AnswerStarBurst active={justSolvedToday} burstKey={starBurstKey} />
              {wonRareAccessory ? (
                <AccessoryThumbnail accessoryId={wonRareAccessory.id} className="h-10 w-10" />
              ) : (
                <Sparkles className="h-6 w-6 text-[#15803D]" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-black text-[#14532D]">
                Hore! Teka-teki hari ini berhasil dipecahkan!
              </p>
              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#5B6B84]">
                {puzzle.solutionNote}
              </p>
              <p className="mt-1.5 text-xs font-extrabold text-[#9A6316] tabular-nums">
                {wonRareAccessory
                  ? `Hadiah diterima: Aksesoris Langka "${wonRareAccessory.name}" + ${todayReward?.bonusStars ?? 2} ★ + 25 XP Lala`
                  : `Hadiah diterima: Bonus +${todayReward?.bonusStars ?? 5} ★ + 25 XP Lala`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
            {wonRareAccessory && (
              <button
                type="button"
                onClick={handleEquipWonRare}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer whitespace-nowrap ${
                  isWonRareEquipped
                    ? 'border border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D] hover:bg-[#DCFCE7]'
                    : 'bg-[#15803D] text-white hover:bg-[#166534]'
                }`}
              >
                {isWonRareEquipped ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dipakai di {activeAvatarMeta.name}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pakai di {activeAvatarMeta.name}</span>
                  </>
                )}
              </button>
            )}
            <span className="text-[11px] font-bold text-[#64748B]">
              Teka-teki baru hadir besok!
            </span>
          </div>
        </div>
      )}

      <SurpriseGiftBoxModal
        gift={surpriseGift}
        onClose={() => setSurpriseGift(null)}
        onEquipAccessory={(accessoryId) => {
          toggleEquipAvatarAccessory(accessoryId);
        }}
      />
    </section>
  );
}
