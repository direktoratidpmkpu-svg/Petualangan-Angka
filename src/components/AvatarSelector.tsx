import React, { useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { countEquippedAccessories } from '../constants/avatarAccessories';
import { AVATARS } from '../constants/avatars';
import { getLalaLevelInfo } from '../constants/lalaXp';
import { getUnplacedStickerIds, STICKER_BOOK_CATALOG } from '../constants/stickers';
import { useProgress } from '../context/ProgressContext';
import { AvatarPortrait } from './AvatarPortrait';
import { AvatarWardrobeModal } from './AvatarWardrobeModal';

interface AvatarSelectorProps {
  compact?: boolean;
  showCaption?: boolean;
  showProfileBar?: boolean;
  onSelect?: () => void;
}

export function AvatarSelector({
  compact = false,
  showCaption = true,
  showProfileBar = true,
  onSelect,
}: AvatarSelectorProps) {
  const {
    state,
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    availableStars,
    selectAvatar,
  } = useProgress();
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  const handleSelect = (avatarId: (typeof AVATARS)[number]['id']) => {
    selectAvatar(avatarId);
    onSelect?.();
  };

  const handleJumpToStickerBook = () => {
    const el = document.getElementById('buku-stiker-digital');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (compact) {
    return (
      <section aria-label="Pilih avatar pemain" className="w-full">
        <div
          role="group"
          aria-label="Pilih avatar pemain"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {AVATARS.map((avatar) => {
            const isActive = avatar.id === activeAvatarId;
            const profile = state.profiles[avatar.id];
            const stars = profile?.totalStars ?? 0;

            return (
              <button
                key={avatar.id}
                type="button"
                onClick={() => handleSelect(avatar.id)}
                aria-pressed={isActive}
                className={`group flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD] cursor-pointer ${
                  isActive
                    ? 'border-2 border-[#3B66F5] bg-[#EFF4FF] shadow-xs'
                    : 'border border-[#D7E2F0] bg-white hover:border-[#93B4F7]'
                }`}
              >
                <AvatarPortrait
                  avatarId={avatar.id}
                  equipped={profile?.avatarWardrobe?.equipped}
                  size="xs"
                />
                <span className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                  {avatar.name}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#64748B] tabular-nums">
                  <span aria-hidden="true" className="text-[#A8751A]">
                    ★
                  </span>
                  <span>{stars}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const placedCount = Object.keys(activeProfile.stickerBook.placed).length;
  const unplacedCount = getUnplacedStickerIds(activeProfile.stickerBook).length;
  const lalaLevel = getLalaLevelInfo(activeProfile.lalaXp ?? 0).level;
  const equippedCount = countEquippedAccessories(activeProfile.avatarWardrobe);

  return (
    <section aria-labelledby="avatar-selector-heading" className="w-full">
      <h2
        id="avatar-selector-heading"
        className="mb-3 text-center text-sm font-extrabold text-[#1E2B48]"
      >
        Siapa yang bermain?
      </h2>

      <div
        role="group"
        aria-label="Pilih avatar pemain"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {AVATARS.map((avatar) => {
          const isActive = avatar.id === activeAvatarId;
          const profile = state.profiles[avatar.id];
          const stars = profile?.totalStars ?? 0;

          return (
            <button
              key={avatar.id}
              type="button"
              onClick={() => handleSelect(avatar.id)}
              aria-pressed={isActive}
              className={`group flex min-h-[108px] flex-col items-center justify-center rounded-2xl px-3 pt-4 pb-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4FD] cursor-pointer ${
                isActive
                  ? 'border-2 border-[#3B66F5] bg-[#EFF4FF] shadow-sm shadow-blue-500/15'
                  : 'border border-[#D7E2F0] bg-white hover:border-[#93B4F7] hover:-translate-y-0.5 shadow-2xs'
              }`}
            >
              <span className="mb-1.5 transition-transform duration-150 group-hover:scale-105">
                <AvatarPortrait
                  avatarId={avatar.id}
                  equipped={profile?.avatarWardrobe?.equipped}
                  size="md"
                />
              </span>

              <span className="text-xs font-extrabold text-[#1E2B48] sm:text-[13px]">
                {avatar.name}
              </span>

              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#64748B] tabular-nums">
                <span aria-hidden="true" className="text-[#A8751A]">
                  ★
                </span>
                <span>{stars}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Ringkasan Profil Aktif, Hias Avatar & Akses Cepat Buku Stiker Digital */}
      {showProfileBar && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E7DAB8] bg-[#FFFDF7] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#5B6B84] tabular-nums">
            <AvatarPortrait
              avatarId={activeAvatarId}
              equipped={activeProfile.avatarWardrobe?.equipped}
              size="xs"
            />
            <div className="min-w-0">
              <span className="font-extrabold text-[#1E2B48]">
                Profil {activeAvatarMeta.name}
              </span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="font-extrabold text-[#3B66F5]">Lv. {lalaLevel}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>
                {placedCount}/{STICKER_BOOK_CATALOG.length} stiker
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWardrobeOpen(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#C9D8F6] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1E3A8A] transition-colors hover:border-[#3B66F5] hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap tabular-nums"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
              <span>
                Hias Avatar{equippedCount > 0 ? ` (${equippedCount})` : ` · ★ ${availableStars}`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleJumpToStickerBook}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-3 py-1.5 text-xs font-extrabold text-[#7A4D0E] transition-colors hover:border-[#9A6316] hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Buku Stiker{unplacedCount > 0 ? ` (${unplacedCount} baru)` : ''}
              </span>
            </button>
          </div>
        </div>
      )}

      {showCaption && (
        <p className="mt-2.5 text-center text-xs font-semibold text-[#64748B]">
          Satu avatar, bintang, aksesoris, dan buku stiker dari semua petualangan.
        </p>
      )}

      <AvatarWardrobeModal open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
    </section>
  );
}

