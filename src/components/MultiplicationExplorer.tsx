import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Play, RotateCcw, Volume2 } from 'lucide-react';
import { FRIENDLY_ITEMS } from '../lib/quizHelpers';
import { audioManager } from '../utils/audioManager';

interface MultiplicationExplorerProps {
  onStartQuiz?: () => void;
  onLalaFeedback?: (message: string, celebrate?: boolean) => void;
}

type VisualLayout = 'kelompok' | 'baris';

const BASE_GROUP_NUMBERS = [1, 2, 3, 4, 5] as const;
const ITEM_PER_GROUP_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function MultiplicationExplorer({
  onStartQuiz,
  onLalaFeedback,
}: MultiplicationExplorerProps) {
  const [groups, setGroups] = useState(3);
  const [perGroup, setPerGroup] = useState(4);
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [layout, setLayout] = useState<VisualLayout>('kelompok');
  const [countedGroups, setCountedGroups] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      audioManager.stopAll();
    };
  }, []);

  const activeItem = FRIENDLY_ITEMS[selectedItemIndex] ?? FRIENDLY_ITEMS[0];
  const total = groups * perGroup;

  // Dynamic group selector buttons: 1–5 by default, expands to 1–10 if swapped > 5
  const groupButtonNumbers = useMemo(
    () => (groups > 5 ? ITEM_PER_GROUP_NUMBERS : BASE_GROUP_NUMBERS),
    [groups]
  );

  // Keep perGroup capped cleanly so total stays comfortable on small screens (max 50 items)
  const isPerGroupAllowed = (candidatePerGroup: number, currentGroups: number) =>
    currentGroups * candidatePerGroup <= 50;

  const isGroupsAllowed = (candidateGroups: number, currentPerGroup: number) =>
    candidateGroups * currentPerGroup <= 50;

  const speakEquation = (g: number, p: number) => {
    const product = g * p;
    const spoken = `${g} dikali ${p} sama dengan ${product}. ${g} kelompok, masing-masing ${p} ${activeItem.name}.`;
    void audioManager.speakExplorationEquation(spoken, {
      onStart: () => {
        if (isMountedRef.current) setIsSpeaking(true);
      },
      onEnd: () => {
        if (isMountedRef.current) setIsSpeaking(false);
      },
    });
  };

  const handleSelectGroups = (nextGroups: number) => {
    audioManager.stopVoicePlayback();
    setIsSpeaking(false);
    let nextPerGroup = perGroup;
    if (!isGroupsAllowed(nextGroups, nextPerGroup)) {
      nextPerGroup = Math.max(1, Math.floor(50 / nextGroups));
      setPerGroup(nextPerGroup);
    }
    setGroups(nextGroups);
    setCountedGroups(0);
    audioManager.playItemClick(nextGroups - 1);
    onLalaFeedback?.(
      `${nextGroups} × ${nextPerGroup} = ${nextGroups * nextPerGroup}. Coba ketuk tiap kelompok untuk menghitung loncat!`,
      false
    );
  };

  const handleSelectPerGroup = (nextPerGroup: number) => {
    audioManager.stopVoicePlayback();
    setIsSpeaking(false);
    let nextGroups = groups;
    if (!isPerGroupAllowed(nextPerGroup, nextGroups)) {
      nextGroups = Math.max(1, Math.floor(50 / nextPerGroup));
      setGroups(nextGroups);
    }
    setPerGroup(nextPerGroup);
    setCountedGroups(0);
    audioManager.playItemClick(nextPerGroup - 1);
    onLalaFeedback?.(
      `${nextGroups} × ${nextPerGroup} = ${nextGroups * nextPerGroup}. Ada ${nextGroups} kelompok berisi ${nextPerGroup} ${activeItem.name}!`,
      false
    );
  };

  const handleSwapFactors = () => {
    if (groups === perGroup) return;
    audioManager.stopVoicePlayback();
    setIsSpeaking(false);
    const nextGroups = perGroup;
    const nextPerGroup = groups;
    setGroups(nextGroups);
    setPerGroup(nextPerGroup);
    setCountedGroups(0);
    audioManager.playNumberLineHop(1, 2);
    onLalaFeedback?.(
      `Wah, lihat! ${groups} × ${perGroup} dan ${nextGroups} × ${nextPerGroup} hasilnya tetap sama, yaitu ${total}!`,
      true
    );
  };

  const handleTapGroup = (groupIndexZeroBased: number) => {
    const targetCount = groupIndexZeroBased + 1;
    const nextCount = countedGroups === targetCount ? targetCount - 1 : targetCount;
    setCountedGroups(nextCount);

    if (nextCount === groups) {
      audioManager.playCorrectChime();
      onLalaFeedback?.(
        `Hore! Semuanya ada ${total} ${activeItem.name}. ${groups} × ${perGroup} = ${total}!`,
        true
      );
    } else if (nextCount > 0) {
      audioManager.playItemClick(nextCount - 1);
      onLalaFeedback?.(
        `Hitung loncat: sampai kelompok ${nextCount} ada ${nextCount * perGroup} ${activeItem.name}.`,
        false
      );
    } else {
      audioManager.playItemClick(0);
    }
  };

  const handleStepSkipCount = () => {
    const nextCount = countedGroups >= groups ? 1 : countedGroups + 1;
    setCountedGroups(nextCount);

    if (nextCount === groups) {
      audioManager.playCorrectChime();
      onLalaFeedback?.(
        `Hore! Semua ${groups} kelompok terhitung: totalnya ${total} ${activeItem.name}!`,
        true
      );
    } else {
      audioManager.playItemClick(nextCount - 1);
      onLalaFeedback?.(
        `Kelompok ${nextCount}: sekarang sudah ${nextCount * perGroup} ${activeItem.name}!`,
        false
      );
    }
  };

  const handleResetCount = () => {
    setCountedGroups(0);
    audioManager.playItemClick(0);
  };

  const repeatedAdditionTerms = Array.from({ length: groups }, () => perGroup);
  const skipCountSequence = Array.from({ length: groups }, (_, i) => (i + 1) * perGroup);

  return (
    <section
      aria-labelledby="eksplorasi-perkalian-heading"
      className="flex flex-col gap-5"
    >
      {/* Judul ramah anak */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1 text-xs font-extrabold text-[#8A5E14]">
            <span aria-hidden="true">🔍</span>
            <span>Main bebas tanpa nilai</span>
          </span>
          <h2
            id="eksplorasi-perkalian-heading"
            className="mt-2 text-xl font-black text-[#1E2B48] sm:text-2xl"
          >
            Papan Perkalian Visual
          </h2>
          <p className="mt-1 text-xs font-bold leading-relaxed text-[#5B6B84] sm:text-sm">
            Pilih angka sesukamu untuk melihat susunan kelompok benda dan mendengar hasilnya.
          </p>
        </div>

        {/* Pemilih 6 benda akrab anak */}
        <div
          role="group"
          aria-label="Pilih gambar benda"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FRIENDLY_ITEMS.map((item, idx) => {
            const active = idx === selectedItemIndex;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  setSelectedItemIndex(idx);
                  audioManager.playItemClick(idx);
                }}
                aria-label={`Pakai gambar ${item.name}`}
                aria-pressed={active}
                className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl transition-all touch-manipulation cursor-pointer ${
                  active
                    ? 'border-2 border-[#9A6316] bg-[#FEF6DC] shadow-2xs scale-105'
                    : 'border border-[#D7E2F0] bg-white hover:border-[#E6CE82] hover:bg-[#FFFBF2]'
                }`}
              >
                <span aria-hidden="true">{item.emoji}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pemilih 2 Angka Faktor (Banyak Kelompok × Isi Tiap Kelompok) */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E7DAB8] bg-[#FFFDF8] p-4 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#9A6316] sm:text-sm">
              1. Banyak kelompok (baris): <span className="tabular-nums">{groups}</span>
            </span>
          </div>
          <div
            role="group"
            aria-label="Pilih banyak kelompok"
            className="mt-2 grid grid-cols-5 gap-2"
          >
            {groupButtonNumbers.map((n) => {
              const active = groups === n;
              return (
                <button
                  key={`g-${n}`}
                  type="button"
                  onClick={() => handleSelectGroups(n)}
                  aria-pressed={active}
                  className={`flex min-h-[48px] items-center justify-center rounded-xl text-base font-black tabular-nums transition-all touch-manipulation cursor-pointer ${
                    active
                      ? 'border-2 border-[#9A6316] bg-[#9A6316] text-white shadow-[0_3px_0_0_#754A0E]'
                      : 'border border-[#E6CE82] bg-white text-[#1E2B48] hover:bg-[#FEF6DC] active:scale-[0.97]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#2B54DC] sm:text-sm">
              2. Isi tiap kelompok: <span className="tabular-nums">{perGroup}</span>{' '}
              {activeItem.name}
            </span>
          </div>
          <div
            role="group"
            aria-label="Pilih isi tiap kelompok"
            className="mt-2 grid grid-cols-5 gap-2"
          >
            {ITEM_PER_GROUP_NUMBERS.map((n) => {
              const active = perGroup === n;
              return (
                <button
                  key={`p-${n}`}
                  type="button"
                  onClick={() => handleSelectPerGroup(n)}
                  aria-pressed={active}
                  className={`flex min-h-[48px] items-center justify-center rounded-xl text-base font-black tabular-nums transition-all touch-manipulation cursor-pointer ${
                    active
                      ? 'border-2 border-[#3B66F5] bg-[#3B66F5] text-white shadow-[0_3px_0_0_#2449C4]'
                      : 'border border-[#CFE0FB] bg-white text-[#1E2B48] hover:bg-[#EFF6FF] active:scale-[0.97]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Kartu Persamaan Besar + Penjumlahan Berulang + Tombol Suara & Tukar */}
      <div className="rounded-3xl border border-[#EDD8AD] bg-[#FCF4E3]/70 px-4 py-5 text-center sm:px-6 sm:py-6">
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-center gap-2.5 text-4xl font-black tracking-tight tabular-nums sm:gap-4 sm:text-5xl"
        >
          <span className="text-[#9A6316]">{groups}</span>
          <span className="text-[#64748B]">×</span>
          <span className="text-[#2B54DC]">{perGroup}</span>
          <span className="text-[#64748B]">=</span>
          <span className="inline-flex min-w-[64px] items-center justify-center rounded-2xl border-2 border-[#15803D] bg-[#DCFCE7] px-3.5 py-1 text-[#15803D] shadow-2xs sm:min-w-[78px]">
            {total}
          </span>
        </div>

        <p className="mt-3 text-sm font-extrabold text-[#1E2B48] sm:text-base">
          <span className="text-[#9A6316] tabular-nums">{groups} kelompok</span>, masing-masing{' '}
          <span className="text-[#2B54DC] tabular-nums">
            {perGroup} {activeItem.name}
          </span>{' '}
          = <span className="text-[#15803D] tabular-nums">{total} {activeItem.name}</span>
        </p>

        {/* Penjumlahan berulang yang sinkron dengan kelompok yang sudah diketuk */}
        <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#F0DFB8] bg-white px-3.5 py-2 text-xs font-extrabold tabular-nums sm:text-sm">
          <span className="text-[#64748B] mr-1">Penjumlahan berulang:</span>
          {repeatedAdditionTerms.map((term, idx) => {
            const highlighted = idx < countedGroups;
            return (
              <React.Fragment key={`add-${idx}`}>
                {idx > 0 && <span className="text-[#94A3B8]">+</span>}
                <span
                  className={`rounded-lg px-2 py-0.5 transition-colors ${
                    highlighted
                      ? 'bg-[#DCFCE7] text-[#15803D] ring-1 ring-[#4ADE80]'
                      : 'bg-[#F8FAFC] text-[#1E2B48]'
                  }`}
                >
                  {term}
                </span>
              </React.Fragment>
            );
          })}
          <span className="text-[#94A3B8]">=</span>
          <span className="font-black text-[#15803D]">{total}</span>
        </div>

        {/* Tombol aksi suara, hitung loncat, dan tukar posisi */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => speakEquation(groups, perGroup)}
            className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all touch-manipulation cursor-pointer whitespace-nowrap ${
              isSpeaking
                ? 'border-[#3B66F5] bg-[#3B66F5] text-white shadow-xs'
                : 'border-[#93C5FD] bg-white text-[#1E3A8A] hover:bg-[#EFF6FF] active:scale-[0.98]'
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>{isSpeaking ? 'Sedang dibacakan...' : 'Dengar hasil'}</span>
          </button>

          <button
            type="button"
            onClick={handleStepSkipCount}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_0_#115E2D] transition-all hover:bg-[#166534] active:translate-y-0.5 active:shadow-none touch-manipulation cursor-pointer whitespace-nowrap"
          >
            <span aria-hidden="true">☝️</span>
            <span>
              {countedGroups >= groups
                ? 'Hitung loncat lagi'
                : countedGroups === 0
                  ? 'Hitung loncat'
                  : `Kelompok ${countedGroups + 1} (${(countedGroups + 1) * perGroup})`}
            </span>
          </button>

          {groups !== perGroup && (
            <button
              type="button"
              onClick={handleSwapFactors}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-[#E6CE82] bg-white px-4 py-2.5 text-sm font-extrabold text-[#7A4D0E] transition-colors hover:bg-[#FEF6DC] active:scale-[0.98] touch-manipulation cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span>
                Tukar jadi {perGroup} × {groups}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Area Visual Interaktif (Kelompok atau Baris & Kolom) */}
      <div className="rounded-3xl border border-[#D7E2F0] bg-[#F8FBFF] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Pilih tampilan visual perkalian"
            className="inline-flex rounded-full border border-[#D7E2F0] bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={layout === 'kelompok'}
              onClick={() => setLayout('kelompok')}
              className={`min-h-[38px] rounded-full px-3.5 py-1 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
                layout === 'kelompok'
                  ? 'bg-[#9A6316] text-white'
                  : 'text-[#5B6B84] hover:text-[#1E2B48]'
              }`}
            >
              🧺 Kelompok
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={layout === 'baris'}
              onClick={() => setLayout('baris')}
              className={`min-h-[38px] rounded-full px-3.5 py-1 text-xs font-extrabold transition-colors touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm ${
                layout === 'baris'
                  ? 'bg-[#3B66F5] text-white'
                  : 'text-[#5B6B84] hover:text-[#1E2B48]'
              }`}
            >
              🔢 Baris &amp; Kolom
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-[#15803D] tabular-nums">
              Terhitung: {countedGroups * perGroup} / {total}
            </span>
            {countedGroups > 0 && (
              <button
                type="button"
                onClick={handleResetCount}
                aria-label="Ulangi hitungan kelompok"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#D7E2F0] bg-white px-2.5 py-1 text-xs font-bold text-[#5B6B84] hover:border-[#93C5FD] hover:text-[#1E2B48] touch-manipulation cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ulangi</span>
              </button>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-xs font-semibold text-[#5B6B84]">
          Ketuk kotak kelompok atau baris di bawah ini satu per satu untuk melihat hitungan loncat.
        </p>

        {/* Tampilan 1: Kelompok Benda */}
        {layout === 'kelompok' ? (
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: groups }, (_, groupIdx) => {
              const isCounted = groupIdx < countedGroups;
              const runningTotal = (groupIdx + 1) * perGroup;

              return (
                <button
                  key={`grp-${groupIdx}`}
                  type="button"
                  onClick={() => handleTapGroup(groupIdx)}
                  aria-label={`Kelompok ${groupIdx + 1}, berisi ${perGroup} ${activeItem.name}. Total sampai sini ${runningTotal}.`}
                  className={`flex min-h-[78px] flex-col gap-2 rounded-2xl border-2 p-3 text-left transition-all touch-manipulation cursor-pointer ${
                    isCounted
                      ? 'border-[#4ADE80] bg-[#ECFDF5] shadow-xs'
                      : 'border-[#DCE6FA] bg-white hover:border-[#93C5FD] active:scale-[0.98]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-extrabold ${
                        isCounted ? 'text-[#15803D]' : 'text-[#5B6B84]'
                      }`}
                    >
                      Kelompok {groupIdx + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums ${
                        isCounted
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {isCounted ? `= ${runningTotal}` : `+${perGroup}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: perGroup }, (_, itemIdx) => (
                      <span
                        key={`item-${groupIdx}-${itemIdx}`}
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg ${
                          isCounted
                            ? 'animate-item-pop bg-white/90 shadow-2xs'
                            : 'bg-[#F8FAFC]'
                        }`}
                      >
                        {activeItem.emoji}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Tampilan 2: Baris & Kolom (Array Persegi Panjang) */
          <div className="mt-3.5 flex flex-col gap-2 overflow-x-auto pb-1">
            {Array.from({ length: groups }, (_, rowIdx) => {
              const isCounted = rowIdx < countedGroups;
              const runningTotal = (rowIdx + 1) * perGroup;

              return (
                <button
                  key={`row-${rowIdx}`}
                  type="button"
                  onClick={() => handleTapGroup(rowIdx)}
                  aria-label={`Baris ${rowIdx + 1}, berisi ${perGroup} ${activeItem.name}. Total sampai sini ${runningTotal}.`}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 transition-all touch-manipulation cursor-pointer ${
                    isCounted
                      ? 'border-[#4ADE80] bg-[#ECFDF5]'
                      : 'border-[#DCE6FA] bg-white hover:border-[#93C5FD]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-extrabold text-[#94A3B8] tabular-nums">
                      {rowIdx + 1}.
                    </span>
                    {Array.from({ length: perGroup }, (_, colIdx) => (
                      <span
                        key={`cell-${rowIdx}-${colIdx}`}
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg ${
                          isCounted ? 'animate-item-pop bg-white shadow-2xs' : 'bg-[#F8FAFC]'
                        }`}
                      >
                        {activeItem.emoji}
                      </span>
                    ))}
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums ${
                      isCounted ? 'bg-[#15803D] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    {runningTotal}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Baris loncatan bilangan (Skip counting) */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
          <span className="text-[#5B6B84] mr-1">Loncat {perGroup}:</span>
          {skipCountSequence.map((val, idx) => {
            const reached = idx < countedGroups;
            return (
              <span
                key={`skip-${idx}`}
                className={`rounded-full px-2.5 py-0.5 tabular-nums transition-colors ${
                  reached
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'border border-[#D7E2F0] bg-white text-[#64748B]'
                }`}
              >
                {val}
              </span>
            );
          })}
        </div>
      </div>

      {/* Ajakan lembut jika anak siap lanjut latihan soal */}
      {onStartQuiz && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBEED9] bg-[#EFFAF3] px-4 py-3">
          <p className="text-xs font-bold text-[#14532D] sm:text-sm">
            Sudah puas mencoba? Yuk, kumpulkan bintang di latihan soal Kali!
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#9A6316] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#825210] active:scale-[0.98] touch-manipulation cursor-pointer whitespace-nowrap sm:text-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Latihan soal Kali</span>
          </button>
        </div>
      )}
    </section>
  );
}
