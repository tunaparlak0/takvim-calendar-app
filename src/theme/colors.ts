import { useColorScheme } from 'react-native';
import { CLUBS } from '@/domain/teams';
import type { OccurrenceKind, Settings } from '@/domain/types';

/** One colour per kind of event, used for dots, icons and the legend. */
export const KIND_COLORS: Record<OccurrenceKind, string> = {
  birthday: '#E0567D',
  match: '#F4B400',
  holiday: '#3F9B56',
  wellKnown: '#3F9B56',
  special: '#6C63FF',
};

export const KIND_ICONS: Record<OccurrenceKind, string> = {
  birthday: '🎂',
  match: '⚽',
  holiday: '🎉',
  wellKnown: '📅',
  special: '⭐',
};

export const KIND_LABELS: { kind: OccurrenceKind; label: string }[] = [
  { kind: 'birthday', label: 'Doğum günü' },
  { kind: 'special', label: 'Özel gün' },
  { kind: 'holiday', label: 'Tatil' },
  { kind: 'match', label: 'Maç' },
];

export interface ThemeColors {
  scheme: 'light' | 'dark';
  background: string;
  card: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  chip: string;
  danger: string;
}

const LIGHT: ThemeColors = {
  scheme: 'light',
  background: '#F6F5F2',
  card: '#FFFFFF',
  text: '#1D1D1F',
  muted: '#6B6B70',
  faint: '#8A8A90',
  border: '#E5E4DF',
  chip: '#EFEEE9',
  danger: '#D93025',
};

const DARK: ThemeColors = {
  scheme: 'dark',
  background: '#000000',
  card: '#1C1C1E',
  text: '#F2F2F7',
  muted: '#A1A1A6',
  faint: '#8E8E93',
  border: '#2C2C2E',
  chip: '#2C2C2E',
  danger: '#FF6B5E',
};

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? DARK : LIGHT;
}

/** The followed club's colour, or a neutral one when no club is followed. */
export function accentFor(settings: Settings, scheme: 'light' | 'dark'): string {
  const neutral = scheme === 'dark' ? DARK.text : LIGHT.text;
  if (!settings.matchesEnabled || !settings.team) return neutral;
  const [primary, secondary] = CLUBS[settings.team].colors;
  // Beşiktaş black disappears on a dark background; use its white instead.
  return scheme === 'dark' && settings.team === 'bjk' ? secondary : primary;
}

/** Readable text colour on top of `background` (black or white). */
export function textOn(background: string): string {
  const hex = background.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#1D1D1F' : '#FFFFFF';
}
