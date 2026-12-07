import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Lock, RotateCcw, Sparkles } from 'lucide-react';
import {
  getStickerProgressHint,
  getUnplacedStickerIds,
  STICKER_BOOK_BY_ID,
  STICKER_BOOK_CATALOG,
  STICKER_BOOK_PAGES,
} from '../constants/stickers';
import { useProgress } from '../context/ProgressContext';
import { audioManager } from '../utils/audioManager';
import type { StickerBookItem } from '../types/app';

const BURST_VECTORS: readonly { x: string; y: string }[] = [
  { x: '-30px', y: '-26px' },
  { x: '30px', y: '-24px' },
  { x: '-28px', y: '22px' },
  { x: '28px', y: '24px' },
];

export function DigitalStickerBook() {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    placeStickerInBook,
    unplaceStickerInBook,
  } = useProgress();

  const [activePage, setActivePage] = useState<1 | 2>(1);
  const [justStuckId, setJustStuckId] = useState<string | null>(null);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const [wigglingId, setWigglingId] = useState<string | null>(null);
  const [animNonce, setAnimNonce] = useState(0);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    emoji: string;
    text: string;
    tone: 'celebrate' | 'info' | 'locked';
    canReplayId?: string;
  } | null>(null);

  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  // Reset transient animations when switching child avatar profile
  useEffect(() => {
    setJustStuckId(null);
    setPoppingId(null);
    setWigglingId(null);
    setSelectedStickerId(null);
    setStatusMessage(null);
  }, [activeAvatarId]);

  const stickerBook = activeProfile.stickerBook;
  const unlockedSet = useMemo(() => new Set(stickerBook.unlockedIds), [stickerBook.unlockedIds]);
  const unplacedIds = useMemo(() => getUnplacedStickerIds(stickerBook), [stickerBook]);
  const unplacedStickers = useMemo(
    () =>
      unplacedIds
        .map((id) => STICKER_BOOK_BY_ID[id])
        .filter((item): item is StickerBookItem => Boolean(item)),
    [unplacedIds]
  );

  const placedCount = Object.keys(stickerBook.placed).length;
  const totalStickers = STICKER_BOOK_CATALOG.length;

  const pageStickers = useMemo(
    () => STICKER_BOOK_CATALOG.filter((item) => item.page === activePage),
    [activePage]
  );

  const unplacedCountByPage = useMemo(() => {
    const counts: Record<1 | 2, number> = { 1: 0, 2: 0 };
    for (const sticker of unplacedStickers) {
      counts[sticker.page] += 1;
    }
    return counts;
  }, [unplacedStickers]);

  const activePageMeta =
    STICKER_BOOK_PAGES.find((p) => p.page === activePage) ?? STICKER_BOOK_PAGES[0];

  const scheduleClearAnimations = (delayMs: number) => {
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      setJustStuckId(null);
      setPoppingId(null);
      setWigglingId(null);
    }, delayMs);
  };

  const handleStickIntoPage = (sticker: StickerBookItem) => {
    if (!unlockedSet.has(sticker.id)) return;

    // Flip automatically to the sticker's album page so the child sees it stick right onto its spot
    if (activePage !== sticker.page) {
      setActivePage(sticker.page);
    }

    placeStickerInBook(sticker.id);
    audioManager.playStickerStick();

    setSelectedStickerId(sticker.id);
    setPoppingId(null);
    setWigglingId(null);
    setJustStuckId(null);
    setAnimNonce((prev) => prev + 1);

    window.requestAnimationFrame(() => {
      setJustStuckId(sticker.id);
    });
    scheduleClearAnimations(920);

    setStatusMessage({
      emoji: sticker.emoji,
      text: `Plop! Stiker ${sticker.name} berhasil ditempel ke halaman koleksi! ${sticker.earnedStory}`,
      tone: 'celebrate',
      canReplayId: sticker.id,
    });
  };

  const handleTapPlacedSticker = (sticker: StickerBookItem, index: number) => {
    audioManager.playStickerChime(index);
    setSelectedStickerId(sticker.id);
    setJustStuckId(null);
    setWigglingId(null);
    setPoppingId(null);
    setAnimNonce((prev) => prev + 1);

    window.requestAnimationFrame(() => {
      setPoppingId(sticker.id);
    });
    scheduleClearAnimations(760);

    setStatusMessage({
      emoji: sticker.emoji,
      text: sticker.earnedStory,
      tone: 'info',
      canReplayId: sticker.id,
    });
  };

  const handleTapLockedSticker = (sticker: StickerBookItem) => {
    audioManager.playLockedStickerTap();
    setSelectedStickerId(sticker.id);
    setJustStuckId(null);
    setPoppingId(null);
    setWigglingId(null);
    setAnimNonce((prev) => prev + 1);

    window.requestAnimationFrame(() => {
      setWigglingId(sticker.id);
    });
    scheduleClearAnimations(520);

    const hint = getStickerProgressHint(sticker.id, activeProfile);
    setStatusMessage({
      emoji: sticker.emoji,
      text: `Stiker ${sticker.name} belum terbuka. ${hint}. Yuk, main pelan-pelan bersama Lala!`,
      tone: 'locked',
    });
  };

  const handleReplayStick = (stickerId: string) => {
    const sticker = STICKER_BOOK_BY_ID[stickerId];
    if (!sticker) return;
    unplaceStickerInBook(stickerId);
    setJustStuckId(null);
    setPoppingId(null);
    setStatusMessage({
      emoji: sticker.emoji,
      text: `Stiker ${sticker.name} siap ditempel lagi! Ketuk stikernya untuk melihat efek tempelnya.`,
      tone: 'info',
    });
  };

  return (
    <section
      id="buku-stiker-digital"
      aria-labelledby="buku-stiker-heading"
      className="sticker-book-paper relative overflow-hidden rounded-[28px] border border-[#E7DAB8] p-5 shadow-[0_5px_0_0_#EFE0BF] sm:p-6"
    >
      {/* Decorative notebook spiral binding holes along top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none mb-4 flex items-center justify-between px-2 opacity-60 sm:px-6"
      >
        {Array.from({ length: 10 }, (_, idx) => (
          <span
            key={idx}
            className="h-2.5 w-2.5 rounded-full border border-[#D4B06A] bg-[#EEF4FD]"
          />
        ))}
      </div>

      {/* Album Header: Active Child Profile + Clean Metadata + Page Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 shrink-0 text-[#9A6316]" aria-hidden="true" />
            <h2
              id="buku-stiker-heading"
              className="text-base font-black text-[#1E2B48] sm:text-lg"
            >
              Buku Stiker Digital · {activeAvatarMeta.emoji} {activeAvatarMeta.name}
            </h2>
          </div>

          <p className="mt-1 text-xs font-semibold text-[#64748B] tabular-nums">
            <span>
              {placedCount}/{totalStickers} stiker tertempel
            </span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>{activeProfile.completedSessionsCount} sesi selesai</span>
            {unplacedStickers.length > 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span className="font-extrabold text-[#9A6316]">
                  {unplacedStickers.length} stiker baru siap ditempel
                </span>
              </>
            )}
          </p>
        </div>

        {/* Interactive Page Switcher (Segmented Control) */}
        <div
          role="tablist"
          aria-label="Halaman buku stiker"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E7DAB8] bg-[#FCF4E3]/70 p-1"
        >
          {STICKER_BOOK_PAGES.map((pageInfo) => {
            const isSelected = activePage === pageInfo.page;
            const waitingCount = unplacedCountByPage[pageInfo.page];
            const shortLabel = pageInfo.page === 1 ? 'Misi Mini' : 'Pencapaian Sesi';

            return (
              <button
                key={pageInfo.page}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActivePage(pageInfo.page)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] ${
                  isSelected
                    ? 'bg-white text-[#1E2B48] shadow-2xs'
                    : 'text-[#7A5620] hover:text-[#1E2B48]'
                }`}
              >
                {shortLabel}
                {waitingCount > 0 ? ` (${waitingCount})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kantong Stiker Baru (Ready to Peel & Stick Tray) */}
      {unplacedStickers.length > 0 ? (
        <div className="mt-4 rounded-2xl border-2 border-dashed border-[#F59E0B]/40 bg-[#FFF9EB] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#92400E] sm:text-sm">
              Stiker baru siap ditempel — ketuk stiker untuk menempelkannya ke halaman!
            </p>
            <span className="text-[11px] font-bold text-[#A16207] tabular-nums">
              {unplacedStickers.length} menunggu
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2.5">
            {unplacedStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handleStickIntoPage(sticker)}
                aria-label={`Tempel stiker ${sticker.name} ke halaman ${sticker.page}`}
                className={`group relative flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-[#E6CE82] bg-white px-3.5 py-2 text-left shadow-xs transition-all duration-150 hover:-translate-y-1 hover:rotate-1 hover:border-[#F59E0B] hover:shadow-sm active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer`}
              >
                <span
                  aria-hidden="true"
                  className={`sticker-diecut-rim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition-transform duration-150 group-hover:scale-110 ${sticker.accentBg}`}
                >
                  {sticker.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-[#1E2B48] leading-tight">
                    {sticker.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-bold text-[#9A6316]">
                    Ketuk untuk tempel →
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs font-semibold text-[#7A5620]">
          {placedCount === totalStickers
            ? 'Luar biasa! Semua stiker di buku ini sudah tertempel rapi. Ketuk stiker mana saja untuk melihat ceritanya!'
            : `${activePageMeta.subtitle}. Selesaikan misi mini atau sesi latihan untuk mendapat stiker baru.`}
        </p>
      )}

      {/* Active Album Page Header */}
      <div className="mt-5 flex items-baseline justify-between gap-2 border-b border-[#F0DFB8] pb-2">
        <h3 className="text-xs font-extrabold text-[#7A4D0E] sm:text-sm">
          {activePageMeta.title}
        </h3>
        <span className="text-[11px] font-bold text-[#7A5620] tabular-nums">
          Halaman {activePage} / {STICKER_BOOK_PAGES.length}
        </span>
      </div>

      {/* 4 Sticker Collection Slots on Current Page */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3.5">
        {pageStickers.map((sticker, idx) => {
          const isUnlocked = unlockedSet.has(sticker.id);
          const placedEntry = stickerBook.placed[sticker.id];
          const isPlaced = Boolean(placedEntry);
          const isJustStuck = justStuckId === sticker.id;
          const isPopping = poppingId === sticker.id;
          const isWiggling = wigglingId === sticker.id;
          const isSelected = selectedStickerId === sticker.id;
          const tiltDeg = placedEntry?.tiltDeg ?? sticker.defaultTiltDeg;
          const progressHint = getStickerProgressHint(sticker.id, activeProfile);

          if (isPlaced) {
            return (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handleTapPlacedSticker(sticker, idx)}
                aria-label={`Stiker ${sticker.name} sudah tertempel. Ketuk untuk melihat cerita dan efek ceria.`}
                className={`group relative flex min-h-[156px] flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer ${
                  isSelected
                    ? 'border-[#4ADE80] bg-white shadow-sm'
                    : 'border-[#E7DAB8] bg-white/80 hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-white'
                }`}
              >
                {/* Impact ring + radiating sparkles when freshly stuck onto page */}
                <div className="relative flex h-18 w-18 items-center justify-center">
                  {isJustStuck && (
                    <span
                      key={`fx-${sticker.id}-${animNonce}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
                    >
                      <span className="animate-sticker-press-ring absolute h-16 w-16 rounded-2xl border-2 border-[#F59E0B]" />
                      {BURST_VECTORS.map((vec, vIdx) => (
                        <span
                          key={vIdx}
                          className="animate-sticker-burst-ray absolute text-sm"
                          style={
                            {
                              '--burst-x': vec.x,
                              '--burst-y': vec.y,
                              animationDelay: `${140 + vIdx * 35}ms`,
                            } as React.CSSProperties
                          }
                        >
                          {sticker.sparkleIcons[vIdx % sticker.sparkleIcons.length]}
                        </span>
                      ))}
                    </span>
                  )}

                  {/* Die-cut vinyl sticker badge */}
                  <div
                    key={
                      isJustStuck || isPopping
                        ? `badge-${sticker.id}-${animNonce}`
                        : `badge-${sticker.id}`
                    }
                    style={
                      {
                        '--sticker-tilt': `${tiltDeg}deg`,
                        transform: isJustStuck ? undefined : `rotate(${tiltDeg}deg)`,
                      } as React.CSSProperties
                    }
                    className={`sticker-diecut-rim flex h-16 w-16 items-center justify-center rounded-2xl text-3xl transition-transform duration-150 ${
                      sticker.accentBg
                    } ${
                      isJustStuck
                        ? 'animate-sticker-stick-slap'
                        : isPopping
                          ? 'animate-sticker-pop-joy'
                          : 'group-hover:scale-105'
                    }`}
                  >
                    <span aria-hidden="true">{sticker.emoji}</span>
                  </div>
                </div>

                <p className="mt-2.5 text-xs font-extrabold text-[#1E2B48] leading-snug">
                  {sticker.name}
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-[#15803D]">
                  Tertempel rapi
                </p>
              </button>
            );
          }

          if (isUnlocked) {
            return (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handleStickIntoPage(sticker)}
                aria-label={`Tempel stiker ${sticker.name} di slot ini`}
                className="animate-soft-aid-pulse group relative flex min-h-[156px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#F59E0B] bg-[#FFFBEB] p-3 text-center transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FEF3C7] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-dashed border-[#F59E0B]/60 bg-white/80 text-3xl transition-transform duration-150 group-hover:scale-110">
                  <span aria-hidden="true" className="opacity-75">
                    {sticker.emoji}
                  </span>
                </div>

                <p className="mt-2.5 text-xs font-extrabold text-[#1E2B48] leading-snug">
                  {sticker.name}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#9A6316]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Tempel di sini!</span>
                </span>
              </button>
            );
          }

          // Locked slot silhouette
          return (
            <button
              key={sticker.id}
              type="button"
              onClick={() => handleTapLockedSticker(sticker)}
              aria-label={`Stiker ${sticker.name} masih terkunci. ${progressHint}`}
              className={`group relative flex min-h-[156px] flex-col items-center justify-center rounded-2xl border border-dashed p-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer ${
                isSelected
                  ? 'border-[#D4B06A] bg-white/80'
                  : 'border-[#E7DAB8] bg-[#FCF4E3]/65 hover:bg-white/75'
              }`}
            >
              <div
                key={isWiggling ? `lock-${sticker.id}-${animNonce}` : `lock-${sticker.id}`}
                className={`relative flex h-15 w-15 items-center justify-center rounded-2xl border border-dashed border-[#D7E2F0] bg-white/75 text-2xl ${
                  isWiggling ? 'animate-sticker-gentle-wiggle' : ''
                }`}
              >
                <span aria-hidden="true" className="opacity-35 grayscale">
                  {sticker.emoji}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#CBD5E1] text-[#475569]"
                >
                  <Lock className="h-2.5 w-2.5 stroke-[2.8]" />
                </span>
              </div>

              <p className="mt-2.5 text-xs font-extrabold text-[#475569] leading-snug">
                {sticker.name}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#64748B] tabular-nums">
                {progressHint}
              </p>
            </button>
          );
        })}
      </div>

      {/* Warm Story / Feedback Bar + Optional Replay-Stick Action */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-4 flex flex-col gap-2.5 rounded-2xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between ${
            statusMessage.tone === 'celebrate'
              ? 'border-[#86EFAC] bg-[#EFFAF3] text-[#14532D]'
              : statusMessage.tone === 'info'
                ? 'border-[#E7DAB8] bg-white text-[#1E2B48]'
                : 'border-[#E7DAB8] bg-[#FCF4E3]/70 text-[#5B6B84]'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs font-bold leading-relaxed sm:text-sm">
            <span aria-hidden="true" className="shrink-0 text-lg leading-none">
              {statusMessage.emoji}
            </span>
            <p>{statusMessage.text}</p>
          </div>

          {statusMessage.canReplayId && stickerBook.placed[statusMessage.canReplayId] && (
            <button
              type="button"
              onClick={() => handleReplayStick(statusMessage.canReplayId!)}
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-[#D7E2F0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#5B6B84] transition-colors hover:border-[#9A6316] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tempel lagi</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
