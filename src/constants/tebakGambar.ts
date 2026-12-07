import type { OperationCategory } from '../types/app';

export type TebakGambarFilter = 'campur' | 'tambah' | 'kurang' | 'kali-bagi';

export interface TebakGambarEmojiItem {
  id: string;
  emoji: string;
  name: string;
  spokenPlural: string;
}

export interface TebakGambarFilterOption {
  id: TebakGambarFilter;
  label: string;
  symbol: string;
  description: string;
}

export interface TebakGambarQuestion {
  id: string;
  operation: OperationCategory;
  operatorSymbol: '+' | '−' | '×' | '÷';
  speechOperator: '+' | '-' | '×' | '÷';
  left: number;
  right: number;
  answer: number;
  item: TebakGambarEmojiItem;
  /** Three unique positive counts displayed as emoji groups (without numeric spoilers) */
  choiceCounts: [number, number, number];
}

export const TEBAK_GAMBAR_SESSION_LENGTH = 6;

export const TEBAK_GAMBAR_ITEMS: readonly TebakGambarEmojiItem[] = [
  { id: 'apel', emoji: '🍎', name: 'apel', spokenPlural: 'apel' },
  { id: 'pisang', emoji: '🍌', name: 'pisang', spokenPlural: 'pisang' },
  { id: 'stroberi', emoji: '🍓', name: 'stroberi', spokenPlural: 'stroberi' },
  { id: 'jeruk', emoji: '🍊', name: 'jeruk', spokenPlural: 'jeruk' },
  { id: 'balon', emoji: '🎈', name: 'balon', spokenPlural: 'balon' },
  { id: 'bintang', emoji: '⭐', name: 'bintang', spokenPlural: 'bintang' },
  { id: 'kue', emoji: '🧁', name: 'kue', spokenPlural: 'kue' },
  { id: 'ikan', emoji: '🐟', name: 'ikan', spokenPlural: 'ikan' },
  { id: 'kupu', emoji: '🦋', name: 'kupu-kupu', spokenPlural: 'kupu-kupu' },
  { id: 'bunga', emoji: '🌸', name: 'bunga', spokenPlural: 'bunga' },
];

export const TEBAK_GAMBAR_FILTER_OPTIONS: readonly TebakGambarFilterOption[] = [
  {
    id: 'campur',
    label: 'Campur',
    symbol: '+ − × ÷',
    description: 'Gabungan operasi seru yang mudah dihitung',
  },
  {
    id: 'tambah',
    label: 'Tambah',
    symbol: '+',
    description: 'Menjumlahkan hingga 12 benda',
  },
  {
    id: 'kurang',
    label: 'Kurang',
    symbol: '−',
    description: 'Mengurangi dengan sisa benda yang jelas',
  },
  {
    id: 'kali-bagi',
    label: 'Kali & Bagi',
    symbol: '× ÷',
    description: 'Kelompok kecil yang mudah dihitung',
  },
];

export const LALA_TEBAK_GAMBAR_CHEERS: readonly string[] = [
  'Hebat! Matamu jeli sekali menghitung gambarnya!',
  'Tepat sekali! Jumlah gambarnya pas dengan hasil hitunganmu!',
  'Keren! Kamu pintar mencocokkan angka dan gambar!',
  'Mantap! Hitungan dan tebakan gambarmu cocok!',
  'Wah, teliti sekali! Satu bintang lagi untukmu!',
];
