export type Theme = 'day' | 'sepia' | 'night';

export interface ThemeColors {
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  border: string;
  overlay: string;
}

export const THEMES: Record<Theme, ThemeColors> = {
  day: {
    bg: '#ffffff',
    surface: '#f5f5f5',
    text: '#1a1a1a',
    textMuted: '#888888',
    accent: '#0077b6',
    border: '#e0e0e0',
    overlay: 'rgba(0,0,0,0.5)',
  },
  sepia: {
    bg: '#f4ecd8',
    surface: '#e8d5b0',
    text: '#3e2723',
    textMuted: '#8d6e63',
    accent: '#8d6534',
    border: '#d4b896',
    overlay: 'rgba(0,0,0,0.4)',
  },
  night: {
    bg: '#1a1a2e',
    surface: '#16213e',
    text: '#e0e0e0',
    textMuted: '#888899',
    accent: '#4cc9f0',
    border: '#2a2a4e',
    overlay: 'rgba(0,0,0,0.7)',
  },
};
