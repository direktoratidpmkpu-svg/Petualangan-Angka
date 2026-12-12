import React from 'react';
import { Award, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';

export interface MasteryTopicEntry {
  id: string;
  label: string;
  firstTryCorrect: number;
  total: number;
}

interface MasteryStatusCardProps {
  title?: string;
  topics: readonly MasteryTopicEntry[];
  passThresholdPercent?: number;
  onRetryLabel?: string;
  onRetry?: () => void;
}

export function MasteryStatusCard({
  title = 'Status Penguasaan Materi',
  topics,
  passThresholdPercent = 80,
  onRetryLabel = 'Ulangi Materi Ini',
  onRetry,
}: MasteryStatusCardProps) {
  const validTopics = topics.filter((t) => t.total > 0);
  if (validTopics.length === 0) return null;

  const totalCorrect = validTopics.reduce((sum, t) => sum + t.firstTryCorrect, 0);
  const totalQuestions = validTopics.reduce((sum, t) => sum + t.total, 0);
  const overallPercent =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 100;
  const overallPassed = overallPercent >= passThresholdPercent;

  return (
    <section
      aria-label={title}
      className="mt-5 w-full max-w-md rounded-2xl border border-[#C9D8F6] bg-[#F7FAFF] p-4 text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#C9D8F6] bg-white text-[#3B66F5]">
            <Award className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-xs font-black text-[#1E2B48] sm:text-sm">{title}</h3>
            <p className="text-[11px] font-semibold text-[#5B6B84] tabular-nums">
              Ketelitian awal: {overallPercent}% ({totalCorrect}/{totalQuestions} langsung benar)
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-black whitespace-nowrap ${
            overallPassed
              ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D]'
              : 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]'
          }`}
        >
          {overallPassed ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Lulus ✓</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Perlu Latihan</span>
            </>
          )}
        </span>
      </div>

      <ul className="mt-3 space-y-2">
        {validTopics.map((topic) => {
          const pct = Math.round((topic.firstTryCorrect / topic.total) * 100);
          const passed = pct >= passThresholdPercent;
          return (
            <li
              key={topic.id}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#DCE6FA] bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#1E2B48]">{topic.label}</p>
                <p className="text-[11px] font-semibold text-[#5B6B84] tabular-nums">
                  {topic.firstTryCorrect} dari {topic.total} langsung benar ({pct}%)
                </p>
              </div>
              <span
                className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${
                  passed
                    ? 'border-[#BBE7CE] bg-[#EFFAF3] text-[#15803D]'
                    : 'border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]'
                }`}
              >
                {passed ? 'Lulus ✓' : 'Ulangi'}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold leading-relaxed text-[#5B6B84]">
          {overallPassed
            ? 'Mantap! Anak sudah sangat menguasai materi ini dan siap lanjut ke tantangan berikutnya.'
            : 'Tidak apa-apa! Ulangi sekali lagi pelan-pelan agar makin percaya diri ya.'}
        </p>

        {!overallPassed && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1 text-xs font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{onRetryLabel}</span>
          </button>
        )}
      </div>
    </section>
  );
}
