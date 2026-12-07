import React, { useEffect, useMemo, useState } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_ACCESSORY_BY_ID,
  AVATAR_ACCESSORY_SLOTS,
  createDefaultAvatarWardrobe,
} from '../constants/avatarAccessories';
import { useProgress } from '../context/ProgressContext';
import { audioManager } from '../utils/audioManager';
import { AccessoryThumbnail, AvatarPortrait } from './AvatarPortrait';
import {
  SurpriseGiftBoxModal,
  type SurpriseGiftPayload,
} from './SurpriseGiftBoxModal';
import type { AvatarAccessorySlot } from '../types/app';

type FilterTab = 'semua' | AvatarAccessorySlot;

interface AvatarWardrobeModalProps {
  open: boolean;
  onClose: () => void;
}

const FILTER_TABS: readonly { id: FilterTab; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'hat', label: 'Topi' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'outfit', label: 'Baju' },
];

export function AvatarWardrobeModal({ open, onClose }: AvatarWardrobeModalProps) {
  const {
    activeAvatarId,
    activeAvatarMeta,
    activeProfile,
    availableStars,
    buyAvatarAccessory,
    toggleEquipAvatarAccessory,
  } = useProgress();

  const [activeTab, setActiveTab] = useState<FilterTab>('semua');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [surpriseGift, setSurpriseGift] = useState<SurpriseGiftPayload | null>(null);

  const wardrobe = activeProfile.avatarWardrobe ?? createDefaultAvatarWardrobe();

  useEffect(() => {
    if (!open) {
      setSurpriseGift(null);
      return;
    }
    setFeedbackBanner(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !surpriseGift) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, surpriseGift]);

  const filteredItems = useMemo(() => {
    if (activeTab === 'semua') return AVATAR_ACCESSORIES;
    return AVATAR_ACCESSORIES.filter((item) => item.slot === activeTab);
  }, [activeTab]);

  if (!open) return null;

  const handleBuyOrEquip = (accessoryId: string) => {
    const item = AVATAR_ACCESSORY_BY_ID[accessoryId];
    if (!item) return;

    const isOwned = wardrobe.ownedIds.includes(accessoryId);
    if (isOwned) {
      const wasEquipped = wardrobe.equipped[item.slot] === accessoryId;
      toggleEquipAvatarAccessory(accessoryId);
      audioManager.playItemClick(wasEquipped ? 1 : 4);
      setFeedbackBanner(
        wasEquipped
          ? `${item.name} dilepas dari ${activeAvatarMeta.name}.`
          : `${item.name} kini dipakai oleh ${activeAvatarMeta.name}!`
      );
      return;
    }

    if (item.rarity === 'langka') {
      audioManager.playLockedStickerTap();
      setFeedbackBanner(
        `${item.name} adalah aksesoris langka! Jawab Teka-teki Harian di Beranda untuk mendapatkannya.`
      );
      return;
    }

    const result = buyAvatarAccessory(accessoryId);
    if (result.ok) {
      audioManager.playStickerStick();
      setFeedbackBanner(
        `Hore! ${item.name} berhasil dibeli dengan ${item.priceStars} ★ dan langsung dipakai!`
      );
      setSurpriseGift({
        title: `Hore! ${item.name} Jadi Milikmu!`,
        subtitle: `Aksesoris baru ini langsung dipasang di ${activeAvatarMeta.name}.`,
        accessoryId: item.id,
        isRareAccessory: false,
        alreadyEquipped: true,
      });
    } else {
      audioManager.playLockedStickerTap();
      const needed = Math.max(1, item.priceStars - availableStars);
      setFeedbackBanner(
        `Butuh ${needed} ★ lagi untuk membeli ${item.name}. Yuk main kuis untuk kumpulkan bintang!`
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-wardrobe-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[26px] border border-[#DCE6FA] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6EEF8] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="avatar-wardrobe-title"
              className="flex items-center gap-2 text-lg font-black text-[#1E2B48] sm:text-xl"
            >
              <Sparkles className="h-5 w-5 shrink-0 text-[#9A6316]" aria-hidden="true" />
              <span className="truncate">Lemari Aksesoris · {activeAvatarMeta.name}</span>
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#5B6B84]">
              Beli topi, kacamata, dan baju lucu menggunakan poin bintangmu.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Lemari Aksesoris"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F8FBFF] text-[#5B6B84] transition-colors hover:bg-[#EEF4FD] hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
            {/* Live Avatar Dressing Preview Stage */}
            <div className="flex flex-col items-center rounded-[22px] border border-[#EDD8AD] bg-[#FCF4E3] p-5 text-center md:col-span-5">
              <div className="mt-3 mb-2">
                <AvatarPortrait
                  avatarId={activeAvatarId}
                  equipped={wardrobe.equipped}
                  size="xl"
                />
              </div>

              <h3 className="mt-2 text-base font-black text-[#1E2B48]">
                {activeAvatarMeta.name}
              </h3>

              {/* Spendable Star Balance */}
              <div className="mt-3 w-full rounded-2xl border border-[#E6CE82] bg-[#FEF6DC] px-3.5 py-2.5 tabular-nums">
                <p className="text-[11px] font-bold text-[#8A5E14]">Poin Bintang Tersedia</p>
                <p className="mt-0.5 text-xl font-black text-[#9A6316]">
                  ★ {availableStars}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#7A5620]">
                  Total terkumpul: {activeProfile.totalStars} ★ · Peta Bintang tetap aman
                </p>
              </div>

              {/* Active Equipped Slots Summary */}
              <div className="mt-4 w-full space-y-2 text-left">
                {AVATAR_ACCESSORY_SLOTS.map((slotInfo) => {
                  const equippedId = wardrobe.equipped[slotInfo.id];
                  const equippedMeta = equippedId ? AVATAR_ACCESSORY_BY_ID[equippedId] : null;
                  return (
                    <div
                      key={slotInfo.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#F0DFB8] bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#64748B]">{slotInfo.label}: </span>
                        <span className="font-extrabold text-[#1E2B48]">
                          {equippedMeta ? equippedMeta.name : 'Belum dipakai'}
                        </span>
                      </div>
                      {equippedMeta && (
                        <button
                          type="button"
                          onClick={() => handleBuyOrEquip(equippedMeta.id)}
                          className="shrink-0 rounded-lg border border-[#DCE6FA] bg-[#F8FBFF] px-2.5 py-1 text-[11px] font-extrabold text-[#5B6B84] hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                        >
                          Lepas
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shop & Owned Accessories Grid */}
            <div className="md:col-span-7">
              {/* Interactive Category Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter kategori aksesoris avatar"
                className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#DCE6FA] bg-[#F8FBFF] p-1.5"
              >
                {FILTER_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[38px] flex-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#3B66F5] text-white shadow-2xs'
                          : 'text-[#5B6B84] hover:bg-white hover:text-[#1E2B48]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Feedback Callout */}
              {feedbackBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-3 rounded-xl border border-[#BBE7CE] bg-[#EFFAF3] px-3.5 py-2.5 text-xs font-extrabold text-[#14532D]"
                >
                  {feedbackBanner}
                </div>
              )}

              {/* Accessory Cards */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredItems.map((item) => {
                  const isOwned = wardrobe.ownedIds.includes(item.id);
                  const isEquipped = wardrobe.equipped[item.slot] === item.id;
                  const isRare = item.rarity === 'langka';
                  const canAfford = !isRare && availableStars >= item.priceStars;
                  const missingStars = Math.max(0, item.priceStars - availableStars);

                  return (
                    <article
                      key={item.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                        isEquipped
                          ? 'border-2 border-[#15803D] bg-[#EFFAF3]'
                          : isOwned
                            ? 'border-[#C9D8F6] bg-[#F3F7FF]'
                            : isRare
                              ? 'border-[#EDD8AD] bg-[#FFFBF2]'
                              : 'border-[#DCE6FA] bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#E6EEF8] ${item.previewBg}`}
                        >
                          <AccessoryThumbnail accessoryId={item.id} className="h-11 w-11" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-extrabold text-[#1E2B48]">
                            {item.name}
                          </h4>
                          <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#5B6B84]">
                            {item.description}
                          </p>
                          <p className="mt-1.5 text-[11px] font-extrabold tabular-nums">
                            {isEquipped ? (
                              <span className="inline-flex items-center gap-1 text-[#15803D]">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isRare ? 'Langka · Sedang dipakai' : 'Sedang dipakai'}</span>
                              </span>
                            ) : isOwned ? (
                              <span className="text-[#3B66F5]">
                                {isRare ? 'Langka · Sudah dimiliki' : 'Sudah dimiliki'}
                              </span>
                            ) : isRare ? (
                              <span className="text-[#9A6316]">
                                Langka · Hadiah Teka-teki Harian
                              </span>
                            ) : (
                              <span className="text-[#9A6316]">Harga: {item.priceStars} ★</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        {isEquipped ? (
                          <button
                            type="button"
                            onClick={() => handleBuyOrEquip(item.id)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-xl border border-[#BBE7CE] bg-white px-3 py-1.5 text-xs font-extrabold text-[#15803D] transition-colors hover:bg-[#DCFCE7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] cursor-pointer whitespace-nowrap"
                          >
                            Lepas
                          </button>
                        ) : isOwned ? (
                          <button
                            type="button"
                            onClick={() => handleBuyOrEquip(item.id)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-xl bg-[#3B66F5] px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer whitespace-nowrap"
                          >
                            Pakai Sekarang
                          </button>
                        ) : isRare ? (
                          <button
                            type="button"
                            onClick={() => handleBuyOrEquip(item.id)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#EDD8AD] bg-[#FEF6DC] px-3 py-1.5 text-xs font-extrabold text-[#7A4D0E] transition-colors hover:bg-[#FCF4E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Hadiah Teka-teki Harian</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuyOrEquip(item.id)}
                            aria-disabled={!canAfford}
                            className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#9A6316] text-white hover:bg-[#825210]'
                                : 'border border-[#DCE6FA] bg-[#F8FBFF] text-[#64748B] hover:border-[#EDD8AD]'
                            }`}
                          >
                            {canAfford ? (
                              <span>Beli · {item.priceStars} ★</span>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Butuh {missingStars} ★ lagi</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SurpriseGiftBoxModal
        gift={surpriseGift}
        onClose={() => setSurpriseGift(null)}
      />
    </div>
  );
}
