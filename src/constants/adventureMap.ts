import type { RoutePath } from '../types/app';

export type AdventureIslandVariant =
  | 'apel'
  | 'pelangi'
  | 'bambu'
  | 'karang'
  | 'kincir'
  | 'awan'
  | 'kastil'
  | 'galaksi';

export interface AdventureIsland {
  id: string;
  order: number;
  requiredSessions: number;
  name: string;
  shortName: string;
  emoji: string;
  variant: AdventureIslandVariant;
  /** Center X coordinate in the 920×440 SVG ocean map */
  x: number;
  /** Center Y coordinate in the 920×440 SVG ocean map */
  y: number;
  /** Label vertical placement relative to island center */
  labelPosition: 'top' | 'bottom';
  /** Warm story shown when the child has unlocked this island */
  storyUnlocked: string;
  /** Encouraging teaser shown while this island is still veiled in clouds */
  storyLocked: string;
  /** Friendly suggested quiz route to sail toward this island */
  recommendedRoute: RoutePath;
  recommendedModeLabel: string;
}

export const ADVENTURE_ISLANDS: readonly AdventureIsland[] = [
  {
    id: 'pulau-apel',
    order: 1,
    requiredSessions: 1,
    name: 'Pulau Apel Ceria',
    shortName: 'Pulau Apel',
    emoji: '🍎',
    variant: 'apel',
    x: 165,
    y: 128,
    labelPosition: 'bottom',
    storyUnlocked:
      'Hore! Kapal Lala berlabuh di Pulau Apel Ceria! Pohon apelnya berbuah manis berkat sesi belajarmu yang pertama.',
    storyLocked:
      'Selesaikan 1 sesi kuis apa saja untuk berlayar pertama kali ke Pulau Apel Ceria bersama Lala!',
    recommendedRoute: '/tambah-kurang',
    recommendedModeLabel: 'Tambah & Kurang',
  },
  {
    id: 'pulau-pelangi',
    order: 2,
    requiredSessions: 2,
    name: 'Pulau Bukit Pelangi',
    shortName: 'Pulau Pelangi',
    emoji: '🌈',
    variant: 'pelangi',
    x: 375,
    y: 96,
    labelPosition: 'bottom',
    storyUnlocked:
      'Indah sekali! Lengkungan pelangi menyambutmu di Pulau Bukit Pelangi karena kamu makin rajin berlatih angka.',
    storyLocked:
      'Selesaikan sesi kedua untuk membuka jembatan warna di Pulau Bukit Pelangi!',
    recommendedRoute: '/tebak-gambar',
    recommendedModeLabel: 'Tebak Gambar',
  },
  {
    id: 'pulau-bambu',
    order: 3,
    requiredSessions: 3,
    name: 'Pulau Hutan Bambu',
    shortName: 'Hutan Bambu',
    emoji: '🎋',
    variant: 'bambu',
    x: 595,
    y: 120,
    labelPosition: 'bottom',
    storyUnlocked:
      'Angin sepoi-sepoi berhembus di Pulau Hutan Bambu! Teman-teman panda ikut bertepuk tangan atas ketekunanmu.',
    storyLocked:
      'Terus berlayar hingga 3 sesi selesai agar kabut di Pulau Hutan Bambu terbuka!',
    recommendedRoute: '/kali-bagi',
    recommendedModeLabel: 'Kali & Bagi',
  },
  {
    id: 'pulau-karang',
    order: 4,
    requiredSessions: 4,
    name: 'Pulau Mercusuar Karang',
    shortName: 'Pulau Karang',
    emoji: '🐚',
    variant: 'karang',
    x: 795,
    y: 168,
    labelPosition: 'bottom',
    storyUnlocked:
      'Lampu mercusuar menyala terang di Pulau Karang! Kamu sudah menempuh separuh perjalanan samudra angka.',
    storyLocked:
      'Kumpulkan 4 sesi selesai untuk menyalakan lampu di Pulau Mercusuar Karang!',
    recommendedRoute: '/duel-lala',
    recommendedModeLabel: 'Duel Lala',
  },
  {
    id: 'pulau-kincir',
    order: 5,
    requiredSessions: 5,
    name: 'Pulau Kincir Matahari',
    shortName: 'Pulau Kincir',
    emoji: '🌻',
    variant: 'kincir',
    x: 720,
    y: 325,
    labelPosition: 'top',
    storyUnlocked:
      'Kincir angin berputar ceria di tengah bunga matahari! Kemampuan berhitungmu makin cepat dan mantap.',
    storyLocked:
      'Selesaikan 5 sesi belajar untuk memutar baling-baling di Pulau Kincir Matahari!',
    recommendedRoute: '/tantangan-waktu',
    recommendedModeLabel: 'Tantangan Waktu',
  },
  {
    id: 'pulau-awan',
    order: 6,
    requiredSessions: 6,
    name: 'Pulau Balon Awan',
    shortName: 'Pulau Awan',
    emoji: '🎈',
    variant: 'awan',
    x: 515,
    y: 348,
    labelPosition: 'top',
    storyUnlocked:
      'Wuuush! Balon udara melayang di atas Pulau Awan! Lala bangga sekali melihatmu tak pernah menyerah belajar.',
    storyLocked:
      'Selesaikan 6 sesi belajar untuk menerbangkan balon warna-warni di Pulau Balon Awan!',
    recommendedRoute: '/mode-kilat',
    recommendedModeLabel: 'Mode Kilat',
  },
  {
    id: 'pulau-kastil',
    order: 7,
    requiredSessions: 7,
    name: 'Pulau Kastil Bintang',
    shortName: 'Kastil Bintang',
    emoji: '🏰',
    variant: 'kastil',
    x: 305,
    y: 322,
    labelPosition: 'top',
    storyUnlocked:
      'Gerbang Kastil Bintang terbuka lebar untukmu! Kamu sudah menjadi penjelajah angka yang sangat hebat.',
    storyLocked:
      'Tinggal sedikit lagi menuju 7 sesi selesai untuk membuka gerbang Pulau Kastil Bintang!',
    recommendedRoute: '/kali-bagi',
    recommendedModeLabel: 'Kali & Bagi',
  },
  {
    id: 'pulau-galaksi',
    order: 8,
    requiredSessions: 8,
    name: 'Pulau Puncak Galaksi',
    shortName: 'Puncak Galaksi',
    emoji: '🪐',
    variant: 'galaksi',
    x: 112,
    y: 334,
    labelPosition: 'top',
    storyUnlocked:
      'Luar biasa! Kamu berhasil mencapai Pulau Puncak Galaksi, puncak tertinggi di Peta Petualangan Lala! Seluruh samudra angka telah kamu jelajahi.',
    storyLocked:
      'Selesaikan 8 sesi belajar untuk mencapai pulau rahasia terakhir: Pulau Puncak Galaksi!',
    recommendedRoute: '/mode-kilat',
    recommendedModeLabel: 'Mode Kilat',
  },
];

export const TOTAL_ADVENTURE_ISLANDS = ADVENTURE_ISLANDS.length;

/** Returns how many islands are unlocked for a given completed sessions count */
export function getUnlockedIslandCount(completedSessionsCount: number): number {
  const safeCount = Math.max(0, Math.floor(completedSessionsCount));
  return ADVENTURE_ISLANDS.filter((island) => safeCount >= island.requiredSessions).length;
}

/** Returns the island unlocked at an exact session count (1..8), or null if beyond map end */
export function getIslandUnlockedAtSession(
  completedSessionsCount: number
): AdventureIsland | null {
  return (
    ADVENTURE_ISLANDS.find((island) => island.requiredSessions === completedSessionsCount) ??
    null
  );
}

/** Returns the highest unlocked island so far, or null if 0 sessions completed */
export function getLatestUnlockedIsland(
  completedSessionsCount: number
): AdventureIsland | null {
  const unlocked = ADVENTURE_ISLANDS.filter(
    (island) => completedSessionsCount >= island.requiredSessions
  );
  return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
}

/** Returns the next locked island waiting to be unlocked, or null if all 8 are open */
export function getNextLockedIsland(
  completedSessionsCount: number
): AdventureIsland | null {
  return (
    ADVENTURE_ISLANDS.find((island) => completedSessionsCount < island.requiredSessions) ??
    null
  );
}
