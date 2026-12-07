import type { ColorThemeId } from '../types/app';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  /** True visual preview swatch colors (rendered via inline styles so active theme never recolors them) */
  previewCanvas: string;
  previewPrimary: string;
  previewAccent: string;
  dayMetaColor: string;
  nightMetaColor: string;
}

export const COLOR_THEME_OPTIONS: readonly ColorThemeOption[] = [
  {
    id: 'langit',
    label: 'Langit Cerah',
    shortLabel: 'Langit',
    emoji: '☁️',
    description: 'Biru awan lembut & cerah',
    previewCanvas: '#EEF4FD',
    previewPrimary: '#3B66F5',
    previewAccent: '#FACC15',
    dayMetaColor: '#2563EB',
    nightMetaColor: '#0E1A30',
  },
  {
    id: 'hutan',
    label: 'Hutan Hijau',
    shortLabel: 'Hutan',
    emoji: '🌿',
    description: 'Daun segar & nuansa alam teduh',
    previewCanvas: '#EBF7EE',
    previewPrimary: '#15803D',
    previewAccent: '#86EFAC',
    dayMetaColor: '#15803D',
    nightMetaColor: '#0B1E18',
  },
  {
    id: 'laut',
    label: 'Laut Biru',
    shortLabel: 'Laut',
    emoji: '🌊',
    description: 'Ombak biru jernih & sejuk',
    previewCanvas: '#E6F6FA',
    previewPrimary: '#0284C7',
    previewAccent: '#38BDF8',
    dayMetaColor: '#0284C7',
    nightMetaColor: '#081C2B',
  },
  {
    id: 'angkasa',
    label: 'Ruang Angkasa',
    shortLabel: 'Angkasa',
    emoji: '🚀',
    description: 'Langit bintang ungu-indigo seru',
    previewCanvas: '#13173A',
    previewPrimary: '#6D4AFF',
    previewAccent: '#FACC15',
    dayMetaColor: '#13173A',
    nightMetaColor: '#0A0D24',
  },
] as const;

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return (
    value === 'langit' ||
    value === 'hutan' ||
    value === 'laut' ||
    value === 'angkasa'
  );
}

export function getColorThemeOption(id: ColorThemeId): ColorThemeOption {
  return COLOR_THEME_OPTIONS.find((opt) => opt.id === id) ?? COLOR_THEME_OPTIONS[0];
}
