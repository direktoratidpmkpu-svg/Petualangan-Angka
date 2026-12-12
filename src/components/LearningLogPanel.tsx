import React from 'react';
import { CheckCircle2, ClipboardList, RotateCcw, Trash2, XCircle } from 'lucide-react';
import type { LearningLogEntry, LearningLogMode } from '../types/app';

interface LearningLogPanelProps {
  entries: readonly LearningLogEntry[];
  avatarName: string;
  avatarEmoji: string;
  onClear?: () => void;
  mistakeCount?: number;
  onPracticeMistakes?: () => void;
  headingId?: string;
}

const MODE_LABELS: Record<LearningLogMode, string> = {
  'mengenal-angka': 'Mengenal Angka',
  'tambah-kurang': 'Tambah & Kurang',
  'kali-bagi': 'Kali & Bagi',
  'penjaga-angka': 'Penjaga Angka',
  'duel-lala': 'Duel Lala',
  'tantangan-waktu': 'Tantangan Waktu',
  'tebak-gambar': 'Tebak Gambar',
  'mode-kilat': 'Mode Kilat',
};

function formatLogTime(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    if (sameDay) {
      return `${hours}.${minutes}`;
    }

    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${day}/${month} ${hours}.${minutes}`;
  } catch {
    return '';
  }
}

export function LearningLogPanel({
  entries,
  avatarName,
  avatarEmoji,
  onClear,
  mistakeCount = 0,
  onPracticeMistakes,
  headingId = 'learning-log-heading',
}: LearningLogPanelProps) {
  const correctCount = entries.filter((item) => item.isCorrect).length;
  const wrongCount = entries.length - correctCount;

  return (
    <section aria-labelledby={headingId} className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 shrink-0 text-[#3B66F5]" aria-hidden="true" />
          <h3 id={headingId} className="text-sm font-extrabold text-[#1E2B48] sm:text-base">
            Log Belajar ({avatarEmoji} {avatarName})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {entries.length > 0 ? (
            <span className="text-xs font-bold text-[#5B6B84] tabular-nums">
              <span className="text-[#15803D]">{correctCount} benar</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="text-[#B45309]">{wrongCount} salah</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>{entries.length} terakhir</span>
            </span>
          ) : (
            <span className="text-xs font-bold text-[#64748B]">10 soal terakhir</span>
          )}

          {onPracticeMistakes && mistakeCount > 0 && (
            <button
              type="button"
              onClick={onPracticeMistakes}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#EDD8AD] bg-[#FEF6DC] px-2.5 py-1 text-[11px] font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Latih Ulang ({mistakeCount})</span>
            </button>
          )}

          {onClear && entries.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#D7E2F0] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#5B6B84] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Bersihkan log</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-2.5 overflow-hidden rounded-2xl border border-[#DCE6F5] bg-white">
        {entries.length === 0 ? (
          <div className="px-4 py-5 text-center">
            <p className="text-xs font-bold leading-relaxed text-[#5B6B84] sm:text-[13px]">
              Belum ada riwayat soal untuk {avatarName}.
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#64748B]">
              10 soal terakhir dari semua mode latihan, duel, tebak gambar, dan Mode Kilat akan
              tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <ol
            aria-label={`Daftar ${entries.length} soal terakhir yang dikerjakan ${avatarName}`}
            className="divide-y divide-[#E6EEF8]"
          >
            {entries.map((entry, idx) => {
              const timeLabel = formatLogTime(entry.timestamp);
              const modeLabel = MODE_LABELS[entry.mode] ?? entry.mode;

              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3"
                >
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <span className="w-5 shrink-0 text-right text-xs font-bold text-[#64748B] tabular-nums">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black tracking-tight text-[#1E2B48] tabular-nums sm:text-[15px]">
                        {entry.equation}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#64748B] tabular-nums">
                        <span>{modeLabel}</span>
                        {timeLabel && (
                          <>
                            <span aria-hidden="true" className="mx-1.5">
                              ·
                            </span>
                            <span>{timeLabel}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="ml-auto flex flex-col items-end text-right tabular-nums">
                    {entry.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] whitespace-nowrap">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Benar</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B45309] whitespace-nowrap">
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Salah</span>
                      </span>
                    )}

                    <span className="mt-0.5 text-[11px] font-bold text-[#5B6B84] whitespace-nowrap">
                      {entry.isCorrect ? (
                        <>Jawaban: {entry.correctAnswer}</>
                      ) : entry.selectedAnswer !== null ? (
                        <>
                          Pilih {entry.selectedAnswer} · Benar: {entry.correctAnswer}
                        </>
                      ) : (
                        <>Lala duluan · Benar: {entry.correctAnswer}</>
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
