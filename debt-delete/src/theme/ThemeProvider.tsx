import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { Strategy } from '../lib/payoff';
import { buildTheme, palettes, type ColorToken, type Theme } from './tokens';

export const THEME_TRANSITION_MS = 300;

interface ThemeContextValue {
  theme: Theme;
  /** 0 = avalanche, 1 = snowball. Animates over THEME_TRANSITION_MS. */
  progress: SharedValue<number>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ mode, children }: { mode: Strategy; children: React.ReactNode }) {
  const progress = useSharedValue(mode === 'snowball' ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(mode === 'snowball' ? 1 : 0, {
      duration: THEME_TRANSITION_MS,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [mode, progress]);

  const value = useMemo(() => ({ theme: buildTheme(mode), progress }), [mode, progress]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

export function useTheme(): Theme {
  return useThemeContext().theme;
}

type AnimatedColorProp = 'backgroundColor' | 'color' | 'borderColor';

/**
 * Animated style that cross-fades a colour token between the two palettes,
 * so mode switches glide instead of snapping.
 */
export function useAnimatedColor(token: ColorToken, prop: AnimatedColorProp = 'backgroundColor') {
  const { progress } = useThemeContext();
  const from = palettes.avalanche[token];
  const to = palettes.snowball[token];
  return useAnimatedStyle(() => ({
    [prop]: interpolateColor(progress.value, [0, 1], [from, to]),
  }));
}
