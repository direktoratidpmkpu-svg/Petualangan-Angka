import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, X } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import {
  collectMistakeReviewQuestions,
  type MistakeReviewQuestion,
} from '../lib/mistakeReview';
import { audioManager } from '../utils/audioManager';
import { AnswerStarBurst } from './AnswerStarBurst';
import { AvatarPortrait } from './AvatarPortrait';
import { LalaBerbicaraBar } from './LalaBerbicaraBar';
import { LalaExplanationCard } from './LalaExplanationCard';

interface PracticeMistakesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const OP_LABELS: Record<MistakeReviewQuestion['operation'], string> = {
  tambah: 'Penjumlahan',
  kurang: 'Pengurangan',
  kali: 'Perkalian',
  bagi: 'Pembagian',
};

export function PracticeMistakesModal({ isOpen, onClose }: PracticeMistakesModalProps) {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    addStars,
    resolveReviewItem,
    recordOperationResult,
    recordLearningLog,
    incrementCompletedSessions,
  } = useProgress();

  // Snapshot the queue when opening so resolving items mid-session doesn't shift array indices
  const [questions, setQuestions] = useState<MistakeReviewQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [sessionStars, setSessionStars] = useState(0);
  const [hadAnyMistake, setHadAnyMistake] = useState(false);
  const [finished, setFinished] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  const sessionRecordedRef = useRef(false);

  const liveAvailableCount = useMemo(
    () => collectMistakeReviewQuestions(activeProfile).length,
    [activeProfile]
  );

  useEffect(() => {
    if (!isOpen) return;
    const snapshot = collectMistakeReviewQuestions(activeProfile);
    setQuestions(snapshot);
    setCurrentIndex(0);
    setWrongChoices([]);
    setAnsweredCorrectly(false);
    setBurstKey(0);
    setSessionStars(0);
    setHadAnyMistake(false);
    setFinished(false);
    setXpEarned(0);
    sessionRecordedRef.current = false;
    // Intentionally snapshot only when modal opens or avatar changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeAvatarId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        audioManager.stopVoicePlayback();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      audioManager.stopVoicePlayback();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentQuestion = questions[currentIndex] ?? null;
  const lastWrongChoice =
    wrongChoices.length > 0 ? wrongChoices[wrongChoices.length - 1] : null;

  const handleClose = () => {
    audioManager.stopVoicePlayback();
    onClose();
  };

  const handlePickChoice = (choice: number) => {
    if (!currentQuestion || answeredCorrectly) return;
    if (wrongChoices.includes(choice)) return;

    if (choice === currentQuestion.answer) {
      const firstTry = wrongChoices.length === 0;
      setAnsweredCorrectly(true);
      setBurstKey((prev) => prev + 1);
      setSessionStars((prev) => prev + 1);

      audioManager.playCorrectChime();
      addStars(1);
      recordOperationResult(currentQuestion.operation, firstTry, true);
      recordLearningLog({
        equation: currentQuestion.displayEquation,
        operation: currentQuestion.operation,
        mode: currentQuestion.logMode,
        selectedAnswer: choice,
        correctAnswer: currentQuestion.answer,
        isCorrect: true,
      });
      resolveReviewItem({
        reviewId: currentQuestion.reviewId,
        mode: currentQuestion.sourceMode,
        operator: currentQuestion.operator,
        left: currentQuestion.left,
        right: currentQuestion.right,
      });
      return;
    }

    // Gentle retry with Lala explanation
    audioManager.playGentleNudge();
    setWrongChoices((prev) => [...prev, choice]);
    setHadAnyMistake(true);
  };

  const handleNext = () => {
    audioManager.stopVoicePlayback();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setWrongChoices([]);
      setAnsweredCorrectly(false);
      return;
    }

    if (!sessionRecordedRef.current && questions.length > 0) {
      sessionRecordedRef.current = true;
      const gain = incrementCompletedSessions({
        starsEarned: sessionStars,
        totalQuestions: questions.length,
        isPerfectSession: !hadAnyMistake,
      });
      setXpEarned(gain.xpEarned);
      audioManager.playSessionCompleteFanfare();
    }
    setFinished(true);
  };

  const handleRestartFromLive = () => {
    const fresh = collectMistakeReviewQuestions(activeProfile);
    setQuestions(fresh);
    setCurrentIndex(0);
    setWrongChoices([]);
    setAnsweredCorrectly(false);
    setBurstKey(0);
    setSessionStars(0);
    setHadAnyMistake(false);
    setFinished(false);
    setXpEarned(0);
    sessionRecordedRef.current = false;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-mistakes-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative my-auto w-full max-w-[560px] rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-2xl sm:p-6">
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <AvatarPortrait
              avatarId={activeAvatarId}
              equipped={activeProfile.avatarWardrobe?.equipped}
              size="sm"
            />
            <div>
              <h2
                id="practice-mistakes-title"
                className="font-display text-lg font-black text-[#1E2B48] sm:text-xl"
              >
                Latih Ulang Soal Sulit
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Belajar pelan-pelan bersama Lala tanpa batas waktu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup latihan soal sulit"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] text-[#5B6B84] transition-colors hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Empty State */}
        {questions.length === 0 ? (
          <div className="mt-5 rounded-3xl border border-[#BBE7CE] bg-[#EFFAF3] px-5 py-7 text-center">
            <img
              src="/images/lala.png?v=2"
              alt="Lala tersenyum bangga"
              className="mx-auto h-24 w-24 object-contain"
            />
            <h3 className="mt-3 font-display text-lg font-black text-[#14532D]">
              Hebat, {activeAvatarMeta.name}!
            </h3>
            <p className="mt-1.5 text-xs font-bold leading-relaxed text-[#166534] sm:text-sm">
              Belum ada soal sulit yang perlu diulang saat ini. Kalau nanti ada soal yang belum pas
              di mode kuis mana pun, soalnya akan otomatis muncul di sini supaya bisa kita taklukkan
              bersama!
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#15803D] px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer"
            >
              Kembali Belajar
            </button>
          </div>
        ) : finished ? (
          /* Completion Celebration */
          <div className="mt-5 rounded-3xl border border-[#BBE7CE] bg-[#EFFAF3] px-5 py-6 text-center">
            <img
              src="/images/lala.png?v=2"
              alt="Lala merayakan keberhasilan"
              className="mx-auto h-24 w-24 object-contain"
            />
            <h3 className="mt-3 font-display text-xl font-black text-[#14532D]">
              Semua Soal Sulit Berhasil Ditaklukkan!
            </h3>
            <p className="mt-1.5 text-xs font-bold leading-relaxed text-[#166534] sm:text-sm">
              Keren sekali, {activeAvatarMeta.name}! Kamu tidak menyerah dan berhasil menyelesaikan{' '}
              {questions.length} soal latihan ulang bersama Lala.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-xs font-extrabold tabular-nums">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1.5 text-[#8A5E14]">
                <span>★</span>
                <span>+{sessionStars} Bintang</span>
              </span>
              {xpEarned > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6FA] bg-[#F2F6FF] px-3 py-1.5 text-[#3B66F5]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+{xpEarned} XP Lala</span>
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {liveAvailableCount > 0 && (
                <button
                  type="button"
                  onClick={handleRestartFromLive}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#C9D8F6] bg-white px-4 py-2.5 text-sm font-extrabold text-[#1E2B48] transition-colors hover:bg-[#F7FAFF] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Ulangi Sisa ({liveAvailableCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#3B66F5] px-6 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : currentQuestion ? (
          /* Active Question Stage */
          <div className="mt-4 space-y-4">
            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-[#5B6B84] tabular-nums">
                <span>
                  Soal {currentIndex + 1} dari {questions.length} ·{' '}
                  {OP_LABELS[currentQuestion.operation]}
                </span>
                <span className="text-[#8A5E14]">★ +{sessionStars}</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6FA]">
                <div
                  className="h-full rounded-full bg-[#3B66F5] transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((currentIndex + (answeredCorrectly ? 1 : 0)) / questions.length) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Equation Focus Card */}
            <div className="rounded-3xl border border-[#DCE6FA] bg-[#F8FBFF] px-4 py-6 text-center">
              <p className="text-xs font-extrabold text-[#3B66F5]">
                Yuk coba lagi pelan-pelan bersama Lala!
              </p>
              <p className="mt-2 font-display text-4xl font-black tracking-tight text-[#1E2B48] tabular-nums sm:text-5xl">
                {currentQuestion.displayEquation}
              </p>

              <LalaBerbicaraBar
                questionId={currentQuestion.id}
                spokenText={currentQuestion.spokenText}
                directMath={currentQuestion.directMath}
                canAutoRead={!answeredCorrectly}
                accent="blue"
              />
            </div>

            {/* 3 Tactile Answer Choices */}
            <div
              role="group"
              aria-label="Pilihan jawaban"
              className="grid grid-cols-3 gap-3"
            >
              {currentQuestion.choices.map((choice) => {
                const isWrong = wrongChoices.includes(choice);
                const isCorrectSelected = answeredCorrectly && choice === currentQuestion.answer;

                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={answeredCorrectly || isWrong}
                    onClick={() => handlePickChoice(choice)}
                    className={`relative flex min-h-[68px] items-center justify-center rounded-2xl border-2 font-display text-2xl font-black tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] sm:text-3xl ${
                      isCorrectSelected
                        ? 'border-[#15803D] bg-[#EFFAF3] text-[#14532D] shadow-xs'
                        : isWrong
                          ? 'border-[#EDD8AD] bg-[#FFFBF2] text-[#9A6316]/60 line-through opacity-75 cursor-not-allowed'
                          : 'border-[#C9D8F6] bg-white text-[#1E2B48] shadow-[0_4px_0_0_#D8E4FA] hover:-translate-y-0.5 hover:border-[#3B66F5] active:translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    <AnswerStarBurst active={isCorrectSelected} burstKey={burstKey} />
                    <span>{choice}</span>
                  </button>
                );
              })}
            </div>

            {/* Lala Conceptual Explanation on Wrong Choice */}
            {!answeredCorrectly && lastWrongChoice !== null && (
              <LalaExplanationCard
                mistakeKey={`${currentQuestion.id}-${wrongChoices.length}`}
                autoNarrateWhenAutoRead
                context={{
                  operation: currentQuestion.operation,
                  left: currentQuestion.left,
                  right: currentQuestion.right,
                  result: currentQuestion.result,
                  unknownSlot: currentQuestion.unknownSlot,
                  correctAnswer: currentQuestion.answer,
                  chosenAnswer: lastWrongChoice,
                  attemptCount: wrongChoices.length,
                }}
              />
            )}

            {/* Positive Celebration & Next Button */}
            {answeredCorrectly && (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#BBE7CE] bg-[#EFFAF3] px-4 py-3.5 sm:flex-row">
                <div className="flex items-center gap-2.5 text-left">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-[#15803D]"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-extrabold text-[#14532D] sm:text-sm">
                    Tepat sekali! Jawabannya {currentQuestion.answer}. Kamu makin jago!
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer whitespace-nowrap sm:text-sm"
                >
                  <span>
                    {currentIndex + 1 < questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
