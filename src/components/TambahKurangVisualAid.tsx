import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { findFriendlyItemByNameOrStory } from '../lib/quizHelpers';
import {
  audioManager,
  COMPANION_READ_NOTE,
} from '../utils/audioManager';
import { LalaMiniBadgeSvg } from './LalaMascot';
import type { MathQuestion } from '../types/app';

interface TambahKurangVisualAidProps {
  question: MathQuestion;
  questionIndex: number;
  maxNumber: number;
  soundEnabled: boolean;
  autoReadQuestion?: boolean;
  encourageAid?: boolean;
}

type AidTab = 'benda' | 'garis';

interface HopRecord {
  from: number;
  to: number;
}

interface BendaItem {
  id: string;
  source: 'groupA' | 'groupB';
  /** For addition: false = in source box, true = in Keranjang. For subtraction: false = in Keranjang, true = moved to Ambil */
  moved: boolean;
}

function buildQuestionSpokenText(question: MathQuestion): string {
  if (question.storyText) {
    return question.storyText;
  }
  const opWord = question.operator === '+' ? 'tambah' : 'kurang';
  if (question.unknownSlot === 'left') {
    return `Angka berapa ${opWord} ${question.right} sama dengan ${question.result}?`;
  }
  if (question.unknownSlot === 'right') {
    return `${question.left} ${opWord} angka berapa sama dengan ${question.result}?`;
  }
  return `Berapa hasil dari ${question.left} ${opWord} ${question.right}?`;
}

function buildInitialBendaItems(question: MathQuestion): BendaItem[] {
  const items: BendaItem[] = [];

  if (question.operator === '+') {
    if (question.unknownSlot === 'result') {
      for (let i = 0; i < question.left; i += 1) {
        items.push({ id: `a-${i}`, source: 'groupA', moved: false });
      }
      for (let i = 0; i < question.right; i += 1) {
        items.push({ id: `b-${i}`, source: 'groupB', moved: false });
      }
    } else if (question.unknownSlot === 'left') {
      // ? + right = result -> offer `result` spare items so left is not spoiled
      const poolSize = Math.max(question.left + 1, question.result);
      for (let i = 0; i < poolSize; i += 1) {
        items.push({ id: `a-${i}`, source: 'groupA', moved: false });
      }
      for (let i = 0; i < question.right; i += 1) {
        items.push({ id: `b-${i}`, source: 'groupB', moved: false });
      }
    } else {
      // left + ? = result -> offer `result` spare items so right is not spoiled
      for (let i = 0; i < question.left; i += 1) {
        items.push({ id: `a-${i}`, source: 'groupA', moved: false });
      }
      const poolSize = Math.max(question.right + 1, question.result);
      for (let i = 0; i < poolSize; i += 1) {
        items.push({ id: `b-${i}`, source: 'groupB', moved: false });
      }
    }
    return items;
  }

  // Subtraction
  if (question.unknownSlot === 'result') {
    // left - right = ?: start with `left` items inside Keranjang; clicking moves them out to Ambil Y
    for (let i = 0; i < question.left; i += 1) {
      items.push({ id: `sub-${i}`, source: 'groupA', moved: false });
    }
    return items;
  }

  // Missing-number subtraction: ? - right = result
  // Put `result` items in Keranjang and `right` items in Ambil so child can return them to rebuild the start
  for (let i = 0; i < question.result; i += 1) {
    items.push({ id: `rem-${i}`, source: 'groupA', moved: false });
  }
  for (let i = 0; i < question.right; i += 1) {
    items.push({ id: `taken-${i}`, source: 'groupB', moved: true });
  }
  return items;
}

function getNumberLineStart(question: MathQuestion, lineMax: number): number {
  let start = question.left;
  if (question.operator === '+' && question.unknownSlot === 'left') {
    start = question.result;
  } else if (question.operator === '-' && question.unknownSlot === 'left') {
    start = question.result;
  }
  return Math.max(0, Math.min(lineMax, start));
}

function getNumberLineDemoPlan(question: MathQuestion): { direction: 1 | -1; steps: number } {
  if (question.operator === '+') {
    if (question.unknownSlot === 'result') {
      return { direction: 1, steps: question.right };
    }
    if (question.unknownSlot === 'right') {
      return { direction: 1, steps: question.right };
    }
    // ? + right = result -> start at result, hop backward `right` steps
    return { direction: -1, steps: question.right };
  }

  // Subtraction
  if (question.unknownSlot === 'result') {
    return { direction: -1, steps: question.right };
  }
  // ? - right = result -> start at result, hop forward `right` steps to find original number
  return { direction: 1, steps: question.right };
}

export function TambahKurangVisualAid({
  question,
  questionIndex,
  maxNumber,
  soundEnabled,
  autoReadQuestion = false,
  encourageAid = false,
}: TambahKurangVisualAidProps) {
  const lineMax = Math.max(
    10,
    maxNumber,
    question.left,
    question.right,
    question.result
  );
  const activeItem = useMemo(
    () => findFriendlyItemByNameOrStory(question.itemName, question.storyText, questionIndex),
    [question.itemName, question.storyText, questionIndex]
  );
  const emoji = question.itemEmoji ?? activeItem.emoji;
  const itemName = question.itemName ?? activeItem.name;

  const [activeTab, setActiveTab] = useState<AidTab>('benda');
  const [items, setItems] = useState<BendaItem[]>(() => buildInitialBendaItems(question));

  const startPos = useMemo(() => getNumberLineStart(question, lineMax), [question, lineMax]);
  const [lalaPos, setLalaPos] = useState<number>(startPos);
  const [hops, setHops] = useState<HopRecord[]>([]);
  const [hopPulse, setHopPulse] = useState<number>(0);

  const [isAutoCounting, setIsAutoCounting] = useState(false);
  const [autoCountHint, setAutoCountHint] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [miniLalaFailed, setMiniLalaFailed] = useState(false);
  const [dismissedEncouragePrompt, setDismissedEncouragePrompt] = useState(false);

  const autoTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const speechNoticeTimerRef = useRef<number | null>(null);
  const autoReadTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const ownsSpeechRef = useRef(false);
  const speechAttemptIdRef = useRef(0);
  const prevQuestionIdRef = useRef(question.id);

  const clearAutoReadTimer = useCallback(() => {
    if (autoReadTimerRef.current !== null) {
      window.clearTimeout(autoReadTimerRef.current);
      autoReadTimerRef.current = null;
    }
  }, []);

  const stopAutoCount = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    setIsAutoCounting(false);
    setAutoCountHint(null);
  }, []);

  // Reset manipulatives & number line cleanly whenever entering the next question
  useEffect(() => {
    stopAutoCount();
    clearAutoReadTimer();
    speechAttemptIdRef.current += 1;
    if (prevQuestionIdRef.current !== question.id) {
      prevQuestionIdRef.current = question.id;
      audioManager.stopAll();
    }
    ownsSpeechRef.current = false;
    setIsSpeaking(false);
    setSpeechNotice(null);
    setItems(buildInitialBendaItems(question));
    setLalaPos(startPos);
    setHops([]);
    setHopPulse(0);
    setDismissedEncouragePrompt(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, startPos, stopAutoCount, clearAutoReadTimer]);

  // Reset dismissed flag whenever encourageAid turns off (e.g. after correct answer)
  useEffect(() => {
    if (!encourageAid) {
      setDismissedEncouragePrompt(false);
    }
  }, [encourageAid]);

  // Clear speaking badge immediately if user mutes sound
  useEffect(() => {
    if (!soundEnabled) {
      clearAutoReadTimer();
      speechAttemptIdRef.current += 1;
      ownsSpeechRef.current = false;
      setIsSpeaking(false);
      setSpeechNotice(null);
    }
  }, [soundEnabled, clearAutoReadTimer]);

  // Cleanup timers & question speech on unmount without interrupting session celebration fanfare
  useEffect(() => {
    return () => {
      if (autoTimerRef.current !== null) {
        window.clearInterval(autoTimerRef.current);
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
      if (speechNoticeTimerRef.current !== null) {
        window.clearTimeout(speechNoticeTimerRef.current);
      }
      if (autoReadTimerRef.current !== null) {
        window.clearTimeout(autoReadTimerRef.current);
      }
      if (ownsSpeechRef.current) {
        ownsSpeechRef.current = false;
        audioManager.stopVoicePlayback();
      }
    };
  }, []);

  // Keep Lala's current tick centered smoothly inside horizontal scroll container
  const TICK_SPACING = 46;
  const LINE_PAD_X = 28;

  useEffect(() => {
    if (activeTab !== 'garis') return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const targetX = LINE_PAD_X + lalaPos * TICK_SPACING;
    const desiredScrollLeft = Math.max(0, targetX - container.clientWidth / 2);
    container.scrollTo({ left: desiredScrollLeft, behavior: 'smooth' });
  }, [activeTab, lalaPos]);

  const handleTabChange = (nextTab: AidTab) => {
    if (nextTab === activeTab) return;
    stopAutoCount();
    setActiveTab(nextTab);
  };

  // --- BENDA HANDLERS ---
  const isAddition = question.operator === '+';

  const resetBenda = () => {
    stopAutoCount();
    setItems(buildInitialBendaItems(question));
  };

  const toggleBendaItem = (id: string) => {
    stopAutoCount();
    const next = items.map((item) =>
      item.id === id ? { ...item, moved: !item.moved } : item
    );
    const stepCounter = isAddition
      ? next.filter((i) => i.moved).length
      : next.filter((i) => !i.moved).length;
    setItems(next);
    audioManager.playItemClick(stepCounter);
  };

  const groupAItems = items.filter((i) => i.source === 'groupA' && !i.moved);
  const groupBItems = isAddition
    ? items.filter((i) => i.source === 'groupB' && !i.moved)
    : items.filter((i) => i.moved); // For subtraction, moved === true means placed in "Ambil Y"

  const basketItems = isAddition
    ? items.filter((i) => i.moved)
    : items.filter((i) => !i.moved);

  const inBasketCount = basketItems.length;

  // --- GARIS BILANGAN HANDLERS ---
  const resetNumberLine = () => {
    stopAutoCount();
    setLalaPos(startPos);
    setHops([]);
    setHopPulse(0);
  };

  const stepNumberLine = (delta: 1 | -1) => {
    stopAutoCount();
    const next = lalaPos + delta;
    if (next < 0 || next > lineMax) return;
    setLalaPos(next);
    setHops((prevHops) => [...prevHops, { from: lalaPos, to: next }]);
    setHopPulse((p) => p + 1);
    audioManager.playNumberLineHop(delta, next);
  };

  // --- HITUNG BERSAMA (AUTO STEP-BY-STEP) ---
  const handleHitungBersama = () => {
    setDismissedEncouragePrompt(true);
    if (isAutoCounting) {
      stopAutoCount();
      return;
    }

    if (activeTab === 'benda') {
      const fresh = buildInitialBendaItems(question);
      setItems(fresh);
      setIsAutoCounting(true);

      // Build ordered sequence of item IDs to animate one-by-one
      let sequenceIds: string[] = [];
      if (isAddition) {
        if (question.unknownSlot === 'result') {
          sequenceIds = fresh.map((i) => i.id);
        } else if (question.unknownSlot === 'left') {
          // Move known right items first, then add left items up to result
          const rightIds = fresh.filter((i) => i.source === 'groupB').map((i) => i.id);
          const leftIds = fresh
            .filter((i) => i.source === 'groupA')
            .slice(0, question.left)
            .map((i) => i.id);
          sequenceIds = [...rightIds, ...leftIds];
        } else {
          // left + ? = result
          const leftIds = fresh.filter((i) => i.source === 'groupA').map((i) => i.id);
          const rightIds = fresh
            .filter((i) => i.source === 'groupB')
            .slice(0, question.right)
            .map((i) => i.id);
          sequenceIds = [...leftIds, ...rightIds];
        }
      } else if (question.unknownSlot === 'result') {
        // Subtraction: take out `right` items from Keranjang into Ambil
        sequenceIds = fresh.slice(0, question.right).map((i) => i.id);
      } else {
        // Missing-number subtraction: return `right` taken items back into Keranjang
        sequenceIds = fresh.filter((i) => i.moved).map((i) => i.id);
      }

      if (sequenceIds.length === 0) {
        setAutoCountHint(
          `Sekarang ada ${fresh.filter((i) => !i.moved).length} ${itemName} di keranjang!`
        );
        finishTimerRef.current = window.setTimeout(() => stopAutoCount(), 1400);
        return;
      }

      let step = 0;
      setAutoCountHint('Yuk, hitung bersama Lala pelan-pelan...');

      autoTimerRef.current = window.setInterval(() => {
        const targetId = sequenceIds[step];
        if (!targetId) {
          stopAutoCount();
          return;
        }

        setItems((prev) =>
          prev.map((item) =>
            item.id === targetId ? { ...item, moved: !item.moved } : item
          )
        );
        audioManager.playItemClick(step + 1);

        step += 1;
        if (isAddition) {
          setAutoCountHint(`Hitung bersama: ${step}...`);
        } else if (question.unknownSlot === 'result') {
          const leftRemaining = Math.max(0, question.left - step);
          setAutoCountHint(`Ambil ${step}... sisa ${leftRemaining} di keranjang.`);
        } else {
          setAutoCountHint(`Kembalikan ${step}... sekarang ${question.result + step} di keranjang.`);
        }

        if (step >= sequenceIds.length) {
          if (autoTimerRef.current !== null) {
            window.clearInterval(autoTimerRef.current);
            autoTimerRef.current = null;
          }
          finishTimerRef.current = window.setTimeout(() => {
            finishTimerRef.current = null;
            setIsAutoCounting(false);
            if (question.unknownSlot === 'result') {
              void audioManager.playPhraseClipIfAvailable(
                isAddition ? 'berapa-semuanya' : 'berapa-tersisa'
              );
            }
          }, 620);
        }
      }, 650);

      return;
    }

    // Tab Garis bilangan auto-hop
    const { direction, steps } = getNumberLineDemoPlan(question);
    setLalaPos(startPos);
    setHops([]);
    setIsAutoCounting(true);

    if (steps <= 0) {
      setAutoCountHint(`Lala tetap di angka ${startPos}.`);
      finishTimerRef.current = window.setTimeout(() => stopAutoCount(), 1200);
      return;
    }

    let step = 0;
    let current = startPos;
    setAutoCountHint(`Lala mulai dari angka ${startPos}...`);

    autoTimerRef.current = window.setInterval(() => {
      const next = current + direction;
      if (next < 0 || next > lineMax || step >= steps) {
        stopAutoCount();
        return;
      }
      const fromVal = current;
      current = next;
      step += 1;

      setLalaPos(next);
      setHops((prev) => [...prev, { from: fromVal, to: next }]);
      setHopPulse((p) => p + 1);
      audioManager.playNumberLineHop(direction, step);

      setAutoCountHint(
        direction > 0
          ? `Lompat maju ${step} langkah → angka ${next}!`
          : `Lompat mundur ${step} langkah → angka ${next}!`
      );

      if (step >= steps) {
        if (autoTimerRef.current !== null) {
          window.clearInterval(autoTimerRef.current);
          autoTimerRef.current = null;
        }
        finishTimerRef.current = window.setTimeout(() => {
          finishTimerRef.current = null;
          setIsAutoCounting(false);
          if (question.unknownSlot === 'result') {
            void audioManager.playPhraseClipIfAvailable(
              isAddition ? 'berapa-semuanya' : 'berapa-tersisa'
            );
          }
        }, 620);
      }
    }, 680);
  };

  const isStoryOrMissing =
    Boolean(question.storyText) || question.unknownSlot !== 'result';

  const startSpeakingQuestion = useCallback(
    async (silentErrors = false) => {
      clearAutoReadTimer();
      if (speechNoticeTimerRef.current !== null) {
        window.clearTimeout(speechNoticeTimerRef.current);
        speechNoticeTimerRef.current = null;
      }

      if (!soundEnabled) {
        if (!silentErrors) {
          setSpeechNotice('Bunyi sedang mati. Aktifkan "🎵 Bunyi aktif" di atas ya.');
          speechNoticeTimerRef.current = window.setTimeout(() => setSpeechNotice(null), 2800);
        }
        return;
      }

      // Synchronously cancel any prior audio queue (MP3 or Web Speech API) so rapid taps never overlap
      audioManager.stopVoicePlayback();
      const attemptId = ++speechAttemptIdRef.current;
      ownsSpeechRef.current = true;

      const spokenText = buildQuestionSpokenText(question);
      const callbacks = {
        onStart: () => {
          if (attemptId !== speechAttemptIdRef.current) return;
          setIsSpeaking(true);
          setSpeechNotice('Membacakan soal...');
        },
        onEnd: () => {
          if (attemptId !== speechAttemptIdRef.current) return;
          ownsSpeechRef.current = false;
          setIsSpeaking(false);
          setSpeechNotice(null);
        },
      };

      const result = isStoryOrMissing
        ? await audioManager.speakStoryOrMissingQuestion(spokenText, callbacks)
        : await audioManager.speakDirectMathQuestion(
            {
              left: question.left,
              operator: question.operator,
              right: question.right,
              endingPhrase: 'sama-dengan-berapa',
              fallbackText: spokenText,
            },
            callbacks
          );

      if (attemptId !== speechAttemptIdRef.current) return;

      if (!result.started && result.reason !== 'cancelled') {
        ownsSpeechRef.current = false;
        setIsSpeaking(false);
        if (!silentErrors) {
          const msg =
            result.reason === 'muted'
              ? 'Bunyi sedang mati. Aktifkan "🎵 Bunyi aktif" di atas ya.'
              : result.reason === 'unsupported'
                ? 'Browser ini belum mendukung fitur baca soal otomatis.'
                : 'Suara bacaan belum bisa diputar saat ini.';
          setSpeechNotice(msg);
          speechNoticeTimerRef.current = window.setTimeout(() => setSpeechNotice(null), 2800);
        }
      }
    },
    [clearAutoReadTimer, isStoryOrMissing, question, soundEnabled]
  );

  // Auto-read question whenever entering a new question if enabled in companion settings
  useEffect(() => {
    if (!autoReadQuestion || !soundEnabled) {
      clearAutoReadTimer();
      return;
    }

    autoReadTimerRef.current = window.setTimeout(() => {
      autoReadTimerRef.current = null;
      void startSpeakingQuestion(true);
    }, 300);

    return () => {
      clearAutoReadTimer();
    };
  }, [question.id, autoReadQuestion, soundEnabled, startSpeakingQuestion, clearAutoReadTimer]);

  // --- DENGAR SOAL ---
  const handleDengarSoal = () => {
    clearAutoReadTimer();
    if (isSpeaking) {
      speechAttemptIdRef.current += 1;
      ownsSpeechRef.current = false;
      audioManager.stopVoicePlayback();
      setIsSpeaking(false);
      setSpeechNotice(null);
      return;
    }

    void startSpeakingQuestion(false);
  };

  // Number line SVG metrics
  const totalWidth = LINE_PAD_X * 2 + lineMax * TICK_SPACING;
  const lineY = 82;
  const netDelta = lalaPos - startPos;

  // Box titles for Benda tab
  const box1Title =
    question.unknownSlot === 'left' ? 'Ada ?' : `Ada ${question.left}`;
  const box2Title = isAddition
    ? question.unknownSlot === 'right'
      ? 'Tambah ?'
      : `Tambah ${question.right}`
    : `Ambil ${question.right}`;

  return (
    <section
      aria-label="Alat bantu visual interaktif"
      className="rounded-3xl border border-[#DCE6FA] bg-[#F8FBFF] p-4 sm:p-5"
    >
      {/* Top Bar: 2 Visual Aid Tabs + Supporting Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Pilih jenis alat bantu"
          className="inline-flex rounded-2xl bg-[#E8F0FE] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'benda'}
            onClick={() => handleTabChange('benda')}
            className={`min-h-[48px] rounded-xl px-4 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              activeTab === 'benda'
                ? 'bg-[#3B66F5] text-white shadow-2xs'
                : 'text-[#1E2B48] hover:text-[#3B66F5]'
            }`}
          >
            {emoji} Benda
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'garis'}
            onClick={() => handleTabChange('garis')}
            className={`min-h-[48px] rounded-xl px-4 py-2 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              activeTab === 'garis'
                ? 'bg-[#3B66F5] text-white shadow-2xs'
                : 'text-[#1E2B48] hover:text-[#3B66F5]'
            }`}
          >
            Garis bilangan
          </button>
        </div>

        {/* Supporting Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleHitungBersama}
            aria-pressed={isAutoCounting}
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              isAutoCounting
                ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-xs'
                : encourageAid && !dismissedEncouragePrompt
                  ? 'animate-soft-aid-pulse border-[#F59E0B] bg-[#FFFBEB] text-[#92400E] ring-2 ring-[#FDE68A]'
                  : 'border-[#C9D8F6] bg-white text-[#1E2B48] hover:border-[#3B66F5] hover:text-[#3B66F5]'
            }`}
          >
            <span aria-hidden="true">{isAutoCounting ? '⏹' : '☝️'}</span>
            <span>{isAutoCounting ? 'Hentikan' : 'Hitung bersama'}</span>
          </button>

          <button
            type="button"
            onClick={handleDengarSoal}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
              isSpeaking
                ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#D7E2F0] bg-white text-[#1E2B48] hover:border-[#93B4F7] hover:text-[#3B66F5]'
            }`}
          >
            <span aria-hidden="true">{isSpeaking ? '⏹' : '🔊'}</span>
            <span>{isSpeaking ? 'Hentikan suara' : 'Dengar soal'}</span>
          </button>
        </div>
      </div>

      {/* Sorotan lembut saat salah percobaan pertama */}
      {encourageAid && !dismissedEncouragePrompt && !isAutoCounting && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#92400E]"
        >
          <span aria-hidden="true">💡</span>
          <span>Coba tekan Hitung bersama untuk memeriksa!</span>
        </p>
      )}

      {/* Optional live hint / speech status line */}
      {(autoCountHint || speechNotice) && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 rounded-xl bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#1D4ED8] tabular-nums"
        >
          {autoCountHint ?? speechNotice}
        </p>
      )}

      {/* Catatan ramah untuk soal cerita / angka hilang */}
      {isStoryOrMissing && (
        <p className="mt-2 text-xs font-semibold text-[#5B6B84]">
          {COMPANION_READ_NOTE}
        </p>
      )}

      {/* TAB 1: BENDA */}
      {activeTab === 'benda' && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Kotak 1: Ada X */}
            <div className="flex min-h-[124px] flex-col rounded-2xl border border-[#D4E2FA] bg-white p-3">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#1E3A8A] tabular-nums">
                  {box1Title}
                </span>
                {isAddition && (
                  <span className="text-[11px] font-bold text-[#64748B] tabular-nums">
                    {groupAItems.length} tersisa
                  </span>
                )}
              </div>

              {isAddition ? (
                <div className="mt-2.5 flex flex-1 flex-wrap content-start gap-1.5">
                  {groupAItems.length > 0 ? (
                    groupAItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleBendaItem(item.id)}
                        aria-label={`Masukkan satu ${itemName} ke keranjang`}
                        className="animate-item-pop flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F3F7FF] text-2xl transition-transform duration-150 hover:scale-105 hover:border-[#3B66F5] active:scale-95 touch-manipulation cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))
                  ) : (
                    <p className="self-center text-xs font-semibold text-[#94A3B8]">
                      Semua sudah masuk keranjang!
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-2.5 flex flex-1 flex-col justify-between gap-2">
                  <div className="flex flex-wrap gap-1 opacity-75">
                    {Array.from(
                      {
                        length:
                          question.unknownSlot === 'left'
                            ? Math.min(question.result, 12)
                            : Math.min(question.left, 15),
                      },
                      (_, idx) => (
                        <span key={idx} aria-hidden="true" className="text-base leading-none">
                          {emoji}
                        </span>
                      )
                    )}
                    {question.unknownSlot !== 'left' && question.left > 15 && (
                      <span className="text-[11px] font-extrabold text-[#64748B]">
                        +{question.left - 15}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-[#64748B]">
                    {question.unknownSlot === 'left'
                      ? `Kembalikan ${itemName} yang diambil ke keranjang.`
                      : `Klik ${itemName} di Keranjang untuk mengambil.`}
                  </p>
                </div>
              )}
            </div>

            {/* Kotak 2: Tambah Y / Ambil Y */}
            <div
              className={`flex min-h-[124px] flex-col rounded-2xl border p-3 ${
                isAddition
                  ? 'border-[#FED7AA] bg-[#FFFBF5]'
                  : 'border-[#FDE68A] bg-[#FEFCE8]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#9A3412] tabular-nums">
                  {box2Title}
                </span>
                <span className="text-[11px] font-bold text-[#B45309] tabular-nums">
                  {isAddition
                    ? `${groupBItems.length} tersisa`
                    : `${groupBItems.length} diambil`}
                </span>
              </div>

              <div className="mt-2.5 flex flex-1 flex-wrap content-start gap-1.5">
                {groupBItems.length > 0 ? (
                  groupBItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBendaItem(item.id)}
                      aria-label={
                        isAddition
                          ? `Masukkan satu ${itemName} ke keranjang`
                          : `Kembalikan satu ${itemName} ke keranjang`
                      }
                      className="animate-item-pop flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#FDBA74] bg-white text-2xl transition-transform duration-150 hover:scale-105 hover:border-[#EA580C] active:scale-95 touch-manipulation cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))
                ) : (
                  <p className="self-center text-xs font-semibold text-[#A16207]/75">
                    {isAddition
                      ? 'Semua sudah masuk keranjang!'
                      : `Klik ${itemName} di Keranjang untuk ambil ${question.right}.`}
                  </p>
                )}
              </div>
            </div>

            {/* Kotak 3: Keranjang */}
            <div className="flex min-h-[124px] flex-col rounded-2xl border-2 border-dashed border-[#86EFAC] bg-[#EFFAF3] p-3">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#14532D]">🧺 Keranjang</span>
                <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                  {inBasketCount}
                </span>
              </div>

              <div className="mt-2.5 flex flex-1 flex-wrap content-start gap-1.5">
                {basketItems.length > 0 ? (
                  basketItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBendaItem(item.id)}
                      aria-label={
                        isAddition
                          ? `Keluarkan satu ${itemName} dari keranjang`
                          : `Ambil satu ${itemName} dari keranjang`
                      }
                      className="animate-item-pop flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#86EFAC] bg-white text-2xl shadow-2xs transition-transform duration-150 hover:scale-105 hover:border-[#15803D] active:scale-95 touch-manipulation cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))
                ) : (
                  <p className="self-center text-xs font-semibold text-[#15803D]/75">
                    {isAddition
                      ? `Klik ${itemName} untuk masukkan ke sini.`
                      : 'Keranjang kosong.'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Live Counter + Reset Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <p
              aria-live="polite"
              className="text-xs font-extrabold text-[#1E2B48] tabular-nums sm:text-sm"
            >
              Sudah masuk <span className="text-[#15803D]">{inBasketCount}</span> {itemName}
              {!isAddition && question.unknownSlot === 'result' && (
                <span className="ml-1.5 font-bold text-[#64748B]">
                  (diambil {groupBItems.length} dari {question.right})
                </span>
              )}
            </p>

            <button
              type="button"
              onClick={resetBenda}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3.5 py-2 text-xs font-bold text-[#5B6B84] transition-colors hover:border-[#93B4F7] hover:text-[#1E2B48] touch-manipulation cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ulangi benda</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: GARIS BILANGAN */}
      {activeTab === 'garis' && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Scrollable horizontal number line */}
          <div
            ref={scrollContainerRef}
            className="w-full overflow-x-auto rounded-2xl border border-[#D7E2F0] bg-white px-2 pt-3 pb-3.5"
          >
            <div className="relative" style={{ width: `${totalWidth}px`, height: '132px' }}>
              {/* SVG Layer: Curved Hop Trails + Base Number Line + Ticks */}
              <svg
                width={totalWidth}
                height="132"
                viewBox={`0 0 ${totalWidth} 132`}
                className="block overflow-visible"
                aria-hidden="true"
              >
                {/* Main horizontal axis */}
                <line
                  x1={LINE_PAD_X}
                  y1={lineY}
                  x2={LINE_PAD_X + lineMax * TICK_SPACING}
                  y2={lineY}
                  stroke="#CBD5E1"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Curved hop arcs */}
                {hops.map((hop, idx) => {
                  const x1 = LINE_PAD_X + hop.from * TICK_SPACING;
                  const x2 = LINE_PAD_X + hop.to * TICK_SPACING;
                  const midX = (x1 + x2) / 2;
                  const isForward = hop.to > hop.from;
                  const peakY = lineY - 34;

                  return (
                    <g key={`${hop.from}-${hop.to}-${idx}`}>
                      <path
                        d={`M ${x1} ${lineY - 4} Q ${midX} ${peakY} ${x2} ${lineY - 4}`}
                        fill="none"
                        stroke={isForward ? '#3B66F5' : '#EA580C'}
                        strokeWidth="2.8"
                        strokeDasharray="5 3"
                        strokeLinecap="round"
                      />
                      <circle
                        cx={x2}
                        cy={lineY - 4}
                        r="3"
                        fill={isForward ? '#3B66F5' : '#EA580C'}
                      />
                    </g>
                  );
                })}

                {/* Ticks & Start marker dot */}
                {Array.from({ length: lineMax + 1 }, (_, n) => {
                  const x = LINE_PAD_X + n * TICK_SPACING;
                  const isStart = n === startPos;
                  const isCurrent = n === lalaPos;
                  return (
                    <g key={n}>
                      <line
                        x1={x}
                        y1={lineY - (n % 5 === 0 ? 10 : 6)}
                        x2={x}
                        y2={lineY + (n % 5 === 0 ? 10 : 6)}
                        stroke={isCurrent ? '#3B66F5' : isStart ? '#F59E0B' : '#94A3B8'}
                        strokeWidth={isCurrent || n % 5 === 0 ? '3' : '2'}
                        strokeLinecap="round"
                      />
                      {isStart && (
                        <circle
                          cx={x}
                          cy={lineY}
                          r="5"
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth="2.5"
                        />
                      )}
                      {isCurrent && (
                        <circle
                          cx={x}
                          cy={lineY}
                          r="6.5"
                          fill="#3B66F5"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Mini Lala Hopping Marker positioned smoothly above current tick */}
              <div
                className="pointer-events-none absolute top-1 -translate-x-1/2 transition-[left] duration-300 ease-out"
                style={{ left: `${LINE_PAD_X + lalaPos * TICK_SPACING}px` }}
              >
                <div
                  key={`lala-hop-${hopPulse}`}
                  className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#3B66F5] bg-[#EEF4FD] shadow-sm ${
                    hopPulse > 0 ? 'animate-lala-hop' : ''
                  }`}
                >
                  {!miniLalaFailed ? (
                    <img
                      src="/images/lala.png?v=2"
                      alt={`Lala di angka ${lalaPos}`}
                      onError={() => setMiniLalaFailed(true)}
                      className="h-10 w-10 object-cover object-top"
                    />
                  ) : (
                    <LalaMiniBadgeSvg ariaLabel={`Lala di angka ${lalaPos}`} className="h-9 w-9" />
                  )}
                </div>
              </div>

              {/* Number Labels Row (0..lineMax) */}
              {Array.from({ length: lineMax + 1 }, (_, n) => {
                const isCurrent = n === lalaPos;
                const isStart = n === startPos;
                return (
                  <span
                    key={n}
                    className={`absolute top-[98px] -translate-x-1/2 text-xs tabular-nums select-none ${
                      isCurrent
                        ? 'rounded-lg bg-[#3B66F5] px-2 py-0.5 font-black text-white shadow-2xs'
                        : isStart
                          ? 'rounded-lg bg-[#FEF3C7] px-1.5 py-0.5 font-extrabold text-[#92400E]'
                          : 'font-bold text-[#475569]'
                    }`}
                    style={{ left: `${LINE_PAD_X + n * TICK_SPACING}px` }}
                  >
                    {n}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Step Controls + Live Position Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={lalaPos <= 0}
                onClick={() => stepNumberLine(-1)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-4 py-2 text-xs font-extrabold text-[#9A3412] shadow-2xs transition-all hover:bg-[#FFEDD5] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm"
              >
                ← Mundur satu langkah
              </button>

              <button
                type="button"
                disabled={lalaPos >= lineMax}
                onClick={() => stepNumberLine(1)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#93C5FD] bg-[#EFF6FF] px-4 py-2 text-xs font-extrabold text-[#1E3A8A] shadow-2xs transition-all hover:bg-[#DBEAFE] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm"
              >
                → Maju satu langkah
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-xs font-extrabold text-[#1E2B48] tabular-nums">
                Di angka <span className="text-[#3B66F5]">{lalaPos}</span>
                {netDelta !== 0 && (
                  <span className="ml-1 font-bold text-[#64748B]">
                    ({netDelta > 0 ? `+${netDelta}` : netDelta} langkah)
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={resetNumberLine}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-white px-3.5 py-2 text-xs font-bold text-[#5B6B84] transition-colors hover:border-[#93B4F7] hover:text-[#1E2B48] touch-manipulation cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ulangi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
