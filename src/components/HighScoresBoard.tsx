import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Crown, Swords, Trophy, Users, User } from 'lucide-react';
import { AVATARS } from '../constants/avatars';
import { useProgress } from '../context/ProgressContext';
import type {
  AvatarId,
  EquippedAvatarAccessories,
  OperationCategory,
  OperationTimeRecord,
} from '../types/app';
import { AppLink } from '../context/RouterContext';
import { AvatarPortrait } from './AvatarPortrait';
import {
  formatIndonesianSeconds,
  formatPaceSeconds,
  formatRecordDate,
  LEARNING_MODE_LABEL,
  OPERATION_BOARD_LIST,
  OPERATION_BOARD_META,
} from './NewHighScoreBanner';

type BoardScope = 'personal' | 'all-profiles';

interface RankedDisplayEntry {
  record: OperationTimeRecord;
  avatarId: AvatarId;
  avatarName: string;
  equipped: EquippedAvatarAccessories;
  isCurrentAvatar: boolean;
}

const RANK_MEDAL = ['🥇', '🥈', '🥉'] as const;

export function HighScoresBoard() {
  const { state, activeAvatarId, activeAvatarMeta, activeProfile } = useProgress();
  const [selectedOperation, setSelectedOperation] = useState<OperationCategory>('tambah');
  const [scope, setScope] = useState<BoardScope>('personal');

  const bestPerCategory = useMemo(() => {
    const result: Record<OperationCategory, OperationTimeRecord | null> = {
      tambah: null,
      kurang: null,
      kali: null,
      bagi: null,
    };

    for (const opMeta of OPERATION_BOARD_LIST) {
      const op = opMeta.id;
      if (scope === 'personal') {
        const list = activeProfile.operationHighScores?.[op] ?? [];
        result[op] = list[0] ?? null;
      } else {
        let best: OperationTimeRecord | null = null;
        for (const avatar of AVATARS) {
          const top = state.profiles[avatar.id]?.operationHighScores?.[op]?.[0];
          if (!top) continue;
          if (
            !best ||
            top.avgSecondsPerQuestion < best.avgSecondsPerQuestion ||
            (top.avgSecondsPerQuestion === best.avgSecondsPerQuestion &&
              top.elapsedSeconds < best.elapsedSeconds)
          ) {
            best = top;
          }
        }
        result[op] = best;
      }
    }

    return result;
  }, [activeProfile.operationHighScores, scope, state.profiles]);

  const rankedEntries = useMemo<RankedDisplayEntry[]>(() => {
    if (scope === 'personal') {
      const records = activeProfile.operationHighScores?.[selectedOperation] ?? [];
      return records.slice(0, 5).map((record) => ({
        record,
        avatarId: activeAvatarId,
        avatarName: activeAvatarMeta.name,
        equipped: activeProfile.avatarWardrobe.equipped,
        isCurrentAvatar: true,
      }));
    }

    const combined: RankedDisplayEntry[] = [];
    for (const avatar of AVATARS) {
      const profile = state.profiles[avatar.id];
      const records = profile?.operationHighScores?.[selectedOperation] ?? [];
      for (const record of records) {
        combined.push({
          record,
          avatarId: avatar.id,
          avatarName: avatar.name,
          equipped: profile.avatarWardrobe.equipped,
          isCurrentAvatar: avatar.id === activeAvatarId,
        });
      }
    }

    combined.sort((a, b) => {
      if (a.record.avgSecondsPerQuestion !== b.record.avgSecondsPerQuestion) {
        return a.record.avgSecondsPerQuestion - b.record.avgSecondsPerQuestion;
      }
      if (a.record.elapsedSeconds !== b.record.elapsedSeconds) {
        return a.record.elapsedSeconds - b.record.elapsedSeconds;
      }
      return b.record.recordedAt.localeCompare(a.record.recordedAt);
    });

    return combined.slice(0, 5);
  }, [
    activeAvatarId,
    activeAvatarMeta.name,
    activeProfile.avatarWardrobe.equipped,
    activeProfile.operationHighScores,
    scope,
    selectedOperation,
    state.profiles,
  ]);

  const totalPersonalCategoriesRecorded = useMemo(
    () =>
      OPERATION_BOARD_LIST.filter(
        (item) => (activeProfile.operationHighScores?.[item.id]?.length ?? 0) > 0
      ).length,
    [activeProfile.operationHighScores]
  );

  const activeMeta = OPERATION_BOARD_META[selectedOperation];
  const topEntry = rankedEntries[0] ?? null;

  const handlePresetOperation = () => {
    try {
      window.sessionStorage.setItem('preset-submode', selectedOperation);
    } catch {
      // Ignore storage access errors
    }
  };

  const handlePresetDuel = () => {
    try {
      window.sessionStorage.setItem('preset-duel-op', selectedOperation);
    } catch {
      // Ignore storage access errors
    }
  };

  return (
    <section
      id="papan-rekor-waktu"
      aria-labelledby="high-scores-heading"
      className="rounded-3xl border border-[#C9D8F6] bg-white p-5 shadow-[0_6px_22px_-12px_rgba(30,43,72,0.16)] sm:p-6"
    >
      {/* Header + Scope Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="high-scores-heading"
                className="text-lg font-black tracking-tight text-[#1E2B48] sm:text-xl"
              >
                Papan Rekor Waktu
              </h2>
              <span className="rounded-full border border-[#DCE6FA] bg-[#F7FAFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B66F5] tabular-nums">
                {totalPersonalCategoriesRecorded}/4 kategori tercatat
              </span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-[#5B6B84] sm:text-[13px]">
              Rekor waktu tercepatmu di setiap operasi matematika — pecahkan rekormu sendiri!
            </p>
          </div>
        </div>

        {/* Scope Switcher: Rekor Saya vs Semua Profil */}
        <div
          role="group"
          aria-label="Pilih tampilan papan peringkat"
          className="inline-flex self-start rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-1 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setScope('personal')}
            aria-pressed={scope === 'personal'}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              scope === 'personal'
                ? 'bg-[#3B66F5] text-white shadow-sm'
                : 'text-[#5B6B84] hover:text-[#1E2B48]'
            }`}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            Rekor {activeAvatarMeta.name}
          </button>
          <button
            type="button"
            onClick={() => setScope('all-profiles')}
            aria-pressed={scope === 'all-profiles'}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              scope === 'all-profiles'
                ? 'bg-[#3B66F5] text-white shadow-sm'
                : 'text-[#5B6B84] hover:text-[#1E2B48]'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Semua Profil
          </button>
        </div>
      </div>

      {/* 4 Operation Category Tabs */}
      <div
        role="tablist"
        aria-label="Kategori operasi matematika"
        className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {OPERATION_BOARD_LIST.map((op) => {
          const isSelected = selectedOperation === op.id;
          const best = bestPerCategory[op.id];

          return (
            <button
              key={op.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedOperation(op.id)}
              className={`group flex flex-col items-start rounded-2xl border-2 px-3 py-2.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#3B66F5] bg-[#EFF6FF] shadow-[0_4px_12px_-6px_rgba(59,102,245,0.35)]'
                  : 'border-[#DCE6FA] bg-[#F7FAFF] hover:border-[#93C5FD] hover:bg-white'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-xl border text-base font-black ${
                    isSelected
                      ? 'border-[#3B66F5] bg-[#3B66F5] text-white'
                      : `${op.accentBorder} ${op.accentBg} ${op.accentText}`
                  }`}
                >
                  {op.symbol}
                </span>
                {best && (
                  <span className="text-[11px] font-black text-[#8A5E14]" aria-hidden="true">
                    🥇
                  </span>
                )}
              </div>

              <span className="mt-2 text-xs font-black text-[#1E2B48] sm:text-[13px]">
                {op.label}
              </span>

              <span className="mt-0.5 text-[11px] font-bold text-[#5B6B84] tabular-nums">
                {best ? formatPaceSeconds(best.avgSecondsPerQuestion) : 'Belum ada rekor'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Leaderboard Body */}
      <div className="mt-4">
        {rankedEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9D8F6] bg-[#F7FAFF] px-4 py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DCE6FA] bg-white text-2xl font-black text-[#3B66F5]">
              {activeMeta.symbol}
            </div>
            <p className="mt-3 text-sm font-black text-[#1E2B48]">
              Belum ada rekor waktu untuk {activeMeta.label}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs font-semibold leading-relaxed text-[#5B6B84]">
              Selesaikan satu sesi {activeMeta.label.toLowerCase()} di latihan biasa, Duel Lala, atau Mode Kilat — waktu tercepatmu akan langsung tersimpan di sini!
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <AppLink
                to={activeMeta.playHref}
                onClick={handlePresetOperation}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#2B54DC]"
              >
                Mulai {activeMeta.label} &amp; Cetak Rekor
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </AppLink>
              <AppLink
                to="/duel-lala"
                onClick={handlePresetDuel}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EFF6FF]"
              >
                <Swords className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                Duel Lala
              </AppLink>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Highlight Champion Banner */}
            {topEntry && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6CE82] bg-[#FFFBF2] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6CE82] bg-[#FEF6DC] text-[#8A5E14]">
                    <Crown className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8A5E14]">
                      Rekor Tercepat · {activeMeta.label}
                    </p>
                    <p className="text-sm font-black text-[#1E2B48] tabular-nums">
                      {formatPaceSeconds(topEntry.record.avgSecondsPerQuestion)}{' '}
                      <span className="text-xs font-bold text-[#5B6B84]">
                        ({formatIndonesianSeconds(topEntry.record.elapsedSeconds)} ·{' '}
                        {topEntry.record.questionCount} soal)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <AvatarPortrait
                    avatarId={topEntry.avatarId}
                    equipped={topEntry.equipped}
                    size="xs"
                  />
                  <span className="text-xs font-extrabold text-[#1E2B48]">
                    {topEntry.avatarName}
                    {topEntry.isCurrentAvatar && scope === 'all-profiles' ? ' (Kamu)' : ''}
                  </span>
                </div>
              </div>
            )}

            {/* Ranked List (Top 5) */}
            <ol className="space-y-2" aria-label={`5 rekor tercepat ${activeMeta.label}`}>
              {rankedEntries.map((entry, idx) => {
                const rank = idx + 1;
                const isFirst = rank === 1;
                const modeLabel = LEARNING_MODE_LABEL[entry.record.mode] ?? 'Latihan';

                return (
                  <li
                    key={`${entry.avatarId}-${entry.record.id}`}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                      isFirst
                        ? 'border-[#E6CE82] bg-[#FEF6DC]/60'
                        : 'border-[#DCE6FA] bg-[#F7FAFF]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-black tabular-nums ${
                          isFirst
                            ? 'border border-[#E6CE82] bg-white text-[#8A5E14]'
                            : 'border border-[#DCE6FA] bg-white text-[#475569]'
                        }`}
                        aria-label={`Peringkat ${rank}`}
                      >
                        {rank <= 3 ? RANK_MEDAL[rank - 1] : `#${rank}`}
                      </span>

                      {scope === 'all-profiles' && (
                        <AvatarPortrait
                          avatarId={entry.avatarId}
                          equipped={entry.equipped}
                          size="xs"
                        />
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {scope === 'all-profiles' && (
                            <span className="text-xs font-black text-[#1E2B48]">
                              {entry.avatarName}
                              {entry.isCurrentAvatar ? ' (Kamu)' : ''}
                            </span>
                          )}
                          <span className="rounded-lg border border-[#DCE6FA] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#3B66F5]">
                            {modeLabel}
                          </span>
                          <span className="text-[11px] font-bold text-[#5B6B84] tabular-nums">
                            {entry.record.questionCount} soal
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {formatRecordDate(entry.record.recordedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-sm font-black text-[#1E2B48]">
                        {formatPaceSeconds(entry.record.avgSecondsPerQuestion)}
                      </p>
                      <p className="text-[11px] font-bold text-[#5B6B84]">
                        Total {formatIndonesianSeconds(entry.record.elapsedSeconds)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Quick Challenge CTA Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] font-semibold text-[#64748B]">
                Diurutkan dari kecepatan rata-rata per soal agar adil di semua jumlah soal.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <AppLink
                  to={activeMeta.playHref}
                  onClick={handlePresetOperation}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#3B66F5] px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#2B54DC]"
                >
                  Pecahkan Rekor {activeMeta.shortLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </AppLink>
                <AppLink
                  to="/duel-lala"
                  onClick={handlePresetDuel}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E2B48] transition-colors hover:bg-[#EFF6FF]"
                >
                  <Swords className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                  Duel Lala
                </AppLink>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
