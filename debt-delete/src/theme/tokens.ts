import type { Strategy } from '../lib/payoff';

/**
 * Design tokens. Both palettes share the same keys so the UI can swap or
 * interpolate between them. Text/background pairs are checked against WCAG
 * AA (4.5:1 for body text) in src/theme/__tests__/contrast.test.ts.
 */
export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  success: string;
  warning: string;
  warningBg: string;
  danger: string;
  track: string;
  header: string;
  onHeader: string;
  onHeaderMuted: string;
  motif: string;
  tabBar: string;
  tabInactive: string;
  shadow: string;
  /** Series colours for per-debt chart lines. */
  series: string[];
}

export interface Theme {
  mode: Strategy;
  dark: boolean;
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  type: typeof type;
  /** Material icon name that represents this mode. */
  icon: 'image-filter-hdr' | 'snowflake';
  label: string;
  tagline: string;
}

/** Avalanche: deep mountain blues, slate and stone greys, crisp white. */
const avalanche: Palette = {
  background: '#0F1B2B',
  surface: '#1A2A3F',
  surfaceAlt: '#24364D',
  border: '#33475F',
  text: '#FFFFFF',
  textMuted: '#B9C6D6',
  primary: '#8EC1F0',
  onPrimary: '#0B1A2C',
  accent: '#E8EEF5',
  success: '#7FD8AE',
  warning: '#FFD27A',
  warningBg: '#3A3220',
  danger: '#FF9D94',
  track: '#2C3E55',
  header: '#13233A',
  onHeader: '#FFFFFF',
  onHeaderMuted: '#B9C6D6',
  motif: '#3C5677',
  tabBar: '#13233A',
  tabInactive: '#A3B2C4',
  shadow: '#000000',
  series: ['#8EC1F0', '#E8EEF5', '#7FD8AE', '#FFD27A', '#C9A7F5', '#FF9D94'],
};

/** Snowball: bright wintry whites, soft sky blues, frosty pale tones. */
const snowball: Palette = {
  background: '#F3F8FD',
  surface: '#FFFFFF',
  surfaceAlt: '#E7F1FB',
  border: '#D3E2F1',
  text: '#0E2A47',
  textMuted: '#4A6178',
  primary: '#1C6BB5',
  onPrimary: '#FFFFFF',
  accent: '#0E2A47',
  success: '#17784A',
  warning: '#8A5A00',
  warningBg: '#FFF4DB',
  danger: '#B3261E',
  track: '#DCE9F6',
  header: '#DDEDFB',
  onHeader: '#0E2A47',
  onHeaderMuted: '#3F5870',
  motif: '#B5D4F2',
  tabBar: '#FFFFFF',
  tabInactive: '#5A6F84',
  shadow: '#2A5A8A',
  series: ['#1C6BB5', '#0E8A8A', '#7A4CC2', '#C25B12', '#17784A', '#B3261E'],
};

export const palettes: Record<Strategy, Palette> = { avalanche, snowball };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const type = {
  hero: { fontSize: 40, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  label: { fontSize: 14, fontWeight: '600' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  stat: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.3 },
};

export function buildTheme(mode: Strategy): Theme {
  return {
    mode,
    dark: mode === 'avalanche',
    colors: palettes[mode],
    spacing,
    radius,
    type,
    icon: mode === 'avalanche' ? 'image-filter-hdr' : 'snowflake',
    label: mode === 'avalanche' ? 'Avalanche' : 'Snowball',
    tagline:
      mode === 'avalanche'
        ? 'Highest interest first. Saves the most money.'
        : 'Smallest balance first. Quick wins build momentum.',
  };
}

export type ColorToken = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];
