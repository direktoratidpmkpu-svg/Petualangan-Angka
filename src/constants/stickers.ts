import type {
  AvatarProgress,
  OperationStats,
  PlacedStickerEntry,
  StickerBookItem,
  StickerBookState,
} from '../types/app';

export const STICKER_BOOK_PAGES: readonly {
  page: 1 | 2;
  title: string;
  subtitle: string;
}[] = [
  {
    page: 1,
    title: 'Halaman 1 · Misi Mini',
    subtitle: 'Hadiah dari misi bersama Lala dan bintang yang kamu kumpulkan',
  },
  {
    page: 2,
    title: 'Halaman 2 · Pencapaian Sesi',
    subtitle: 'Hadiah karena tekun menyelesaikan sesi latihan berhitung',
  },
] as const;

export const STICKER_BOOK_CATALOG: readonly StickerBookItem[] = [
  // Halaman 1: Misi Mini & Hadiah Awal
  {
    id: 'salam-lala',
    page: 1,
    category: 'misi-mini',
    name: 'Pita Salam Lala',
    emoji: '🎀',
    requirementLabel: 'Hadiah pembuka buku stiker',
    earnedStory:
      'Hadiah sambutan dari Lala! Tempelkan di bukumu untuk memulai koleksi stiker petualangan.',
    accentBg: 'bg-[#FFF3E6]',
    accentRing: 'ring-[#FDBA74]',
    sparkleIcons: ['✨', '⭐', '🌸'],
    defaultTiltDeg: -3,
  },
  {
    id: 'misi-keranjang-apel',
    page: 1,
    category: 'misi-mini',
    name: 'Keranjang Apel Lala',
    emoji: '🍎',
    requirementLabel: 'Misi Mini · Kumpulkan 5 bintang',
    earnedStory:
      'Misi Keranjang Apel Lala selesai! Lima apel manis terkumpul karena kamu sabar menghitung.',
    accentBg: 'bg-[#DCFCE7]',
    accentRing: 'ring-[#4ADE80]',
    sparkleIcons: ['🍎', '✨', '⭐'],
    defaultTiltDeg: 3,
  },
  {
    id: 'misi-bekal-piknik',
    page: 1,
    category: 'misi-mini',
    name: 'Bekal Piknik Ceria',
    emoji: '🧺',
    requirementLabel: 'Misi Mini · Kumpulkan 10 bintang',
    earnedStory:
      'Hore! Misi Bekal Piknik selesai! Lala dan teman-teman siap piknik sambil bermain angka.',
    accentBg: 'bg-[#FEF3C7]',
    accentRing: 'ring-[#FBBF24]',
    sparkleIcons: ['🧺', '🌟', '✨'],
    defaultTiltDeg: -2,
  },
  {
    id: 'misi-taman-bintang',
    page: 1,
    category: 'misi-mini',
    name: 'Taman Bintang Lala',
    emoji: '🎠',
    requirementLabel: 'Misi Mini · Kumpulkan 15 bintang',
    earnedStory:
      'Luar biasa! Kamu membuka seluruh Peta Bintang sampai Taman Bintang yang berkilau!',
    accentBg: 'bg-[#EFF6FF]',
    accentRing: 'ring-[#93C5FD]',
    sparkleIcons: ['🎠', '⭐', '🎉'],
    defaultTiltDeg: 4,
  },

  // Halaman 2: Pencapaian Sesi
  {
    id: 'sesi-pertama',
    page: 2,
    category: 'pencapaian-sesi',
    name: 'Medali Sesi Pertama',
    emoji: '🏅',
    requirementLabel: 'Selesaikan 1 sesi latihan',
    earnedStory:
      'Hebat! Kamu menuntaskan sesi latihan pertamamu dengan tenang dan penuh semangat.',
    accentBg: 'bg-[#FEF3C7]',
    accentRing: 'ring-[#FBBF24]',
    sparkleIcons: ['🏅', '✨', '⭐'],
    defaultTiltDeg: -3,
  },
  {
    id: 'sesi-penjelajah-rajin',
    page: 2,
    category: 'pencapaian-sesi',
    name: 'Roket Penjelajah',
    emoji: '🚀',
    requirementLabel: 'Selesaikan 3 sesi latihan',
    earnedStory:
      'Wuuush! Tiga sesi sudah kamu taklukkan. Langkahmu makin lancar setiap hari!',
    accentBg: 'bg-[#EFF6FF]',
    accentRing: 'ring-[#93C5FD]',
    sparkleIcons: ['🚀', '🌟', '✨'],
    defaultTiltDeg: 3,
  },
  {
    id: 'sesi-tambah-kurang',
    page: 2,
    category: 'pencapaian-sesi',
    name: 'Sahabat Tambah & Kurang',
    emoji: '🧩',
    requirementLabel: 'Jawab 5 soal Tambah atau Kurang',
    earnedStory:
      'Keren! Kamu sudah berlatih banyak soal Tambah & Kurang bersama Lala.',
    accentBg: 'bg-[#DCFCE7]',
    accentRing: 'ring-[#4ADE80]',
    sparkleIcons: ['🧩', '✨', '🎉'],
    defaultTiltDeg: -2,
  },
  {
    id: 'sesi-kali-bagi',
    page: 2,
    category: 'pencapaian-sesi',
    name: 'Bintang Kali & Bagi',
    emoji: '🌟',
    requirementLabel: 'Jawab 5 soal Kali atau Bagi',
    earnedStory:
      'Mantap! Kamu berani menjelajahi perkalian dan pembagian dengan santai!',
    accentBg: 'bg-[#FFF3E6]',
    accentRing: 'ring-[#FDBA74]',
    sparkleIcons: ['🌟', '⭐', '✨'],
    defaultTiltDeg: 3,
  },
] as const;

export const STICKER_BOOK_BY_ID: Record<string, StickerBookItem> =
  STICKER_BOOK_CATALOG.reduce<Record<string, StickerBookItem>>((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});

export function getStickerProgressHint(
  stickerId: string,
  profile: Pick<AvatarProgress, 'totalStars' | 'completedSessionsCount' | 'operationStats'>
): string {
  const tambahKurangTotal =
    (profile.operationStats.tambah?.totalAttempts ?? 0) +
    (profile.operationStats.kurang?.totalAttempts ?? 0);
  const kaliBagiTotal =
    (profile.operationStats.kali?.totalAttempts ?? 0) +
    (profile.operationStats.bagi?.totalAttempts ?? 0);

  switch (stickerId) {
    case 'salam-lala':
      return 'Siap ditempel sekarang!';
    case 'misi-keranjang-apel': {
      const left = Math.max(0, 5 - profile.totalStars);
      return left === 0 ? 'Misi selesai!' : `Kurang ${left} bintang lagi`;
    }
    case 'misi-bekal-piknik': {
      const left = Math.max(0, 10 - profile.totalStars);
      return left === 0 ? 'Misi selesai!' : `Kurang ${left} bintang lagi`;
    }
    case 'misi-taman-bintang': {
      const left = Math.max(0, 15 - profile.totalStars);
      return left === 0 ? 'Misi selesai!' : `Kurang ${left} bintang lagi`;
    }
    case 'sesi-pertama':
      return profile.completedSessionsCount >= 1
        ? 'Sesi pertama selesai!'
        : 'Selesaikan 1 sesi latihan';
    case 'sesi-penjelajah-rajin': {
      const left = Math.max(0, 3 - profile.completedSessionsCount);
      return left === 0 ? '3 sesi selesai!' : `Kurang ${left} sesi lagi`;
    }
    case 'sesi-tambah-kurang': {
      const left = Math.max(0, 5 - tambahKurangTotal);
      return left === 0 ? '5 soal tercapai!' : `Kurang ${left} soal Tambah/Kurang`;
    }
    case 'sesi-kali-bagi': {
      const left = Math.max(0, 5 - kaliBagiTotal);
      return left === 0 ? '5 soal tercapai!' : `Kurang ${left} soal Kali/Bagi`;
    }
    default:
      return 'Terus bermain bersama Lala';
  }
}

export function evaluateEarnedStickerIds(params: {
  totalStars: number;
  completedSessionsCount: number;
  operationStats: OperationStats;
}): string[] {
  const { totalStars, completedSessionsCount, operationStats } = params;
  const earned: string[] = ['salam-lala'];

  if (totalStars >= 5) earned.push('misi-keranjang-apel');
  if (totalStars >= 10) earned.push('misi-bekal-piknik');
  if (totalStars >= 15) earned.push('misi-taman-bintang');

  if (completedSessionsCount >= 1) earned.push('sesi-pertama');
  if (completedSessionsCount >= 3) earned.push('sesi-penjelajah-rajin');

  const tambahKurangAttempts =
    (operationStats.tambah?.totalAttempts ?? 0) + (operationStats.kurang?.totalAttempts ?? 0);
  if (tambahKurangAttempts >= 5) earned.push('sesi-tambah-kurang');

  const kaliBagiAttempts =
    (operationStats.kali?.totalAttempts ?? 0) + (operationStats.bagi?.totalAttempts ?? 0);
  if (kaliBagiAttempts >= 5) earned.push('sesi-kali-bagi');

  return earned;
}

export function createDefaultStickerBook(params?: {
  totalStars: number;
  completedSessionsCount: number;
  operationStats: OperationStats;
}): StickerBookState {
  const unlockedIds = params
    ? evaluateEarnedStickerIds(params)
    : ['salam-lala'];

  return {
    unlockedIds,
    placed: {},
  };
}

export function syncStickerBookWithProgress(
  existing: StickerBookState | undefined,
  params: {
    totalStars: number;
    completedSessionsCount: number;
    operationStats: OperationStats;
  }
): StickerBookState {
  const earnedSet = new Set<string>(evaluateEarnedStickerIds(params));
  if (existing?.unlockedIds) {
    for (const id of existing.unlockedIds) {
      if (STICKER_BOOK_BY_ID[id]) {
        earnedSet.add(id);
      }
    }
  }

  const placed: Record<string, PlacedStickerEntry> = {};
  if (existing?.placed) {
    for (const [id, entry] of Object.entries(existing.placed)) {
      if (!STICKER_BOOK_BY_ID[id]) continue;
      earnedSet.add(id);
      placed[id] = entry;
    }
  }

  // Keep deterministic catalog ordering
  const orderedUnlocked = STICKER_BOOK_CATALOG.map((s) => s.id).filter((id) =>
    earnedSet.has(id)
  );

  return {
    unlockedIds: orderedUnlocked,
    placed,
  };
}

export function getUnplacedStickerIds(stickerBook: StickerBookState): string[] {
  return stickerBook.unlockedIds.filter((id) => !stickerBook.placed[id]);
}
