import type { CategoryColor, Priority, ThemeMode } from '../types';

export interface ThemePalette {
  mode: ThemeMode;
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  activeNavBg: string;
  activeNavText: string;
  danger: string;
  dangerBg: string;
  checkboxBorder: string;
  overlay: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  divider: '#F1F5F9',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  accent: '#2563EB',
  accentText: '#FFFFFF',
  activeNavBg: '#0F172A',
  activeNavText: '#FFFFFF',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  checkboxBorder: '#CBD5E1',
  overlay: 'rgba(15, 23, 42, 0.5)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  background: '#020617',
  surface: '#0F172A',
  surfaceMuted: '#1E293B',
  border: '#1E293B',
  divider: '#1E293B',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accent: '#3B82F6',
  accentText: '#FFFFFF',
  activeNavBg: '#F8FAFC',
  activeNavText: '#020617',
  danger: '#F87171',
  dangerBg: 'rgba(127, 29, 29, 0.35)',
  checkboxBorder: '#475569',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export const PRIORITY_COLORS: Record<
  Priority,
  { label: string; light: string; dark: string }
> = {
  high: { label: 'High', light: '#DC2626', dark: '#F87171' },
  medium: { label: 'Medium', light: '#D97706', dark: '#FBBF24' },
  low: { label: 'Low', light: '#64748B', dark: '#94A3B8' },
};

export const CATEGORY_COLORS: Record<
  CategoryColor,
  { label: string; light: string; dark: string }
> = {
  slate: { label: 'Slate', light: '#64748B', dark: '#94A3B8' },
  blue: { label: 'Blue', light: '#2563EB', dark: '#60A5FA' },
  emerald: { label: 'Emerald', light: '#059669', dark: '#34D399' },
  amber: { label: 'Amber', light: '#D97706', dark: '#FBBF24' },
  rose: { label: 'Rose', light: '#E11D48', dark: '#FB7185' },
  violet: { label: 'Violet', light: '#7C3AED', dark: '#A78BFA' },
};
