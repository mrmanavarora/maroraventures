import React from 'react';
import { StyleSheet, type TextProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedColor, useTheme } from '../theme/ThemeProvider';
import type { ColorToken } from '../theme/tokens';

type Variant = 'hero' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'stat';

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: ColorToken;
  center?: boolean;
}

/**
 * Text with theme typography and a colour that animates with the mode.
 * Font scaling is on (dynamic type), capped for the very largest numbers so
 * layouts don't break.
 */
export function AppText({ variant = 'body', tone = 'text', center, style, ...rest }: AppTextProps) {
  const theme = useTheme();
  const colorStyle = useAnimatedColor(tone, 'color');
  const big = variant === 'hero' || variant === 'stat' || variant === 'title';
  return (
    <Animated.Text
      maxFontSizeMultiplier={big ? 1.4 : 2}
      {...rest}
      style={[theme.type[variant], center && styles.center, style, colorStyle]}
    />
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
