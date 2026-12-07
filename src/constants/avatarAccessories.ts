import type {
  AvatarAccessoryMeta,
  AvatarAccessorySlot,
  AvatarWardrobeState,
} from '../types/app';

export const AVATAR_ACCESSORY_SLOTS: readonly {
  id: AvatarAccessorySlot;
  label: string;
}[] = [
  { id: 'hat', label: 'Topi' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'outfit', label: 'Baju' },
];

export const AVATAR_ACCESSORIES: readonly AvatarAccessoryMeta[] = [
  // TOPI (Hats)
  {
    id: 'topi-bintang',
    slot: 'hat',
    name: 'Topi Bintang',
    description: 'Topi biru ceria dengan pin bintang emas.',
    priceStars: 3,
    previewBg: 'bg-[#EFF6FF]',
  },
  {
    id: 'topi-penjelajah',
    slot: 'hat',
    name: 'Topi Penjelajah',
    description: 'Topi petualang hangat untuk menjelajah angka.',
    priceStars: 5,
    previewBg: 'bg-[#FCF4E3]',
  },
  {
    id: 'mahkota-juara',
    slot: 'hat',
    name: 'Mahkota Juara',
    description: 'Mahkota emas berkilau untuk jawara berhitung.',
    priceStars: 8,
    previewBg: 'bg-[#FEF6DC]',
  },
  {
    id: 'topi-roket',
    slot: 'hat',
    name: 'Topi Roket',
    description: 'Topi antariksa biru dengan antena bintang.',
    priceStars: 10,
    previewBg: 'bg-[#F3F7FF]',
  },

  // KACAMATA (Glasses)
  {
    id: 'kacamata-pintar',
    slot: 'glasses',
    name: 'Kacamata Pintar',
    description: 'Bingkai bulat manis untuk anak yang teliti.',
    priceStars: 3,
    previewBg: 'bg-[#EFF6FF]',
  },
  {
    id: 'kacamata-bintang',
    slot: 'glasses',
    name: 'Kacamata Bintang',
    description: 'Kacamata berbentuk bintang kuning cerah.',
    priceStars: 5,
    previewBg: 'bg-[#FEF6DC]',
  },
  {
    id: 'kacamata-santai',
    slot: 'glasses',
    name: 'Kacamata Pantai',
    description: 'Kacamata biru sejuk bergaya santai.',
    priceStars: 6,
    previewBg: 'bg-[#EFFAF3]',
  },

  // BAJU (Outfits)
  {
    id: 'syal-ceria',
    slot: 'outfit',
    name: 'Syal Ceria',
    description: 'Syal merah-oranye hangat yang rapi.',
    priceStars: 2,
    previewBg: 'bg-[#FFF3E6]',
  },
  {
    id: 'rompi-petualang',
    slot: 'outfit',
    name: 'Rompi Petualang',
    description: 'Rompi hijau hutan dengan kancing emas.',
    priceStars: 4,
    previewBg: 'bg-[#EFFAF3]',
  },
  {
    id: 'jubah-juara',
    slot: 'outfit',
    name: 'Jubah Juara',
    description: 'Jubah pahlawan angka dengan medali bintang.',
    priceStars: 7,
    previewBg: 'bg-[#F3F7FF]',
  },

  // AKSESORIS LANGKA (Hadiah Eksklusif Teka-teki Harian)
  {
    id: 'topi-penyihir-bintang',
    slot: 'hat',
    name: 'Topi Penyihir Bintang',
    description: 'Topi penyihir indigo bertabur bulan sabit emas. Hadiah Teka-teki Harian!',
    priceStars: 0,
    previewBg: 'bg-[#EEF2FF]',
    rarity: 'langka',
  },
  {
    id: 'kacamata-pelangi',
    slot: 'glasses',
    name: 'Kacamata Pelangi',
    description: 'Kacamata kilau warna pelangi langka. Hadiah Teka-teki Harian!',
    priceStars: 0,
    previewBg: 'bg-[#FFF3E6]',
    rarity: 'langka',
  },
  {
    id: 'jubah-galaksi',
    slot: 'outfit',
    name: 'Jubah Galaksi',
    description: 'Jubah malam berbintang berkilau emas. Hadiah Teka-teki Harian!',
    priceStars: 0,
    previewBg: 'bg-[#F3F7FF]',
    rarity: 'langka',
  },
];

export const RARE_AVATAR_ACCESSORIES: readonly AvatarAccessoryMeta[] =
  AVATAR_ACCESSORIES.filter((item) => item.rarity === 'langka');

export const AVATAR_ACCESSORY_BY_ID: Record<string, AvatarAccessoryMeta> =
  AVATAR_ACCESSORIES.reduce<Record<string, AvatarAccessoryMeta>>((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});

export function getNextUnownedRareAccessory(
  ownedIds: readonly string[],
  seedOffset = 0
): AvatarAccessoryMeta | null {
  const unowned = RARE_AVATAR_ACCESSORIES.filter((item) => !ownedIds.includes(item.id));
  if (unowned.length === 0) return null;
  const idx = Math.abs(seedOffset) % unowned.length;
  return unowned[idx] ?? unowned[0];
}

export function createDefaultAvatarWardrobe(): AvatarWardrobeState {
  return {
    ownedIds: [],
    equipped: {
      hat: null,
      glasses: null,
      outfit: null,
    },
  };
}

export function getAvailableStars(totalStars: number, spentStars: number): number {
  const safeTotal = Number.isFinite(totalStars) && totalStars > 0 ? Math.floor(totalStars) : 0;
  const safeSpent = Number.isFinite(spentStars) && spentStars > 0 ? Math.floor(spentStars) : 0;
  return Math.max(0, safeTotal - safeSpent);
}

export function countEquippedAccessories(wardrobe?: AvatarWardrobeState): number {
  if (!wardrobe) return 0;
  let count = 0;
  if (wardrobe.equipped.hat) count += 1;
  if (wardrobe.equipped.glasses) count += 1;
  if (wardrobe.equipped.outfit) count += 1;
  return count;
}
