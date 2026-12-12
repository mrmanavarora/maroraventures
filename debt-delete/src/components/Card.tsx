import React from 'react';
import { Platform, StyleSheet, type ViewProps, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedColor, useTheme } from '../theme/ThemeProvider';
import type { ColorToken } from '../theme/tokens';

/** Soft, platform-appropriate elevation. */
export function softShadow(color: string, level: 1 | 2 | 3 = 1): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: color,
      shadowOpacity: 0.08 + level * 0.03,
      shadowRadius: 6 + level * 5,
      shadowOffset: { width: 0, height: 2 + level * 2 },
    },
    android: { elevation: level * 2 },
    default: {},
  })!;
}

interface CardProps extends ViewProps {
  tone?: ColorToken;
  level?: 1 | 2 | 3;
  padded?: boolean;
}

export function Card({ tone = 'surface', level = 1, padded = true, style, children, ...rest }: CardProps) {
  const theme = useTheme();
  const bg = useAnimatedColor(tone);
  return (
    <Animated.View
      {...rest}
      style={[
        styles.card,
        { borderRadius: theme.radius.lg, borderColor: theme.colors.border },
        padded && { padding: theme.spacing.lg },
        softShadow(theme.colors.shadow, level),
        style,
        bg,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
});
