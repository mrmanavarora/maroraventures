import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { softShadow } from './Card';

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, accessibilityHint, style, compact }: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const bg = {
    primary: colors.primary,
    secondary: colors.surfaceAlt,
    danger: colors.surface,
    ghost: 'transparent',
  }[kind];
  const fg = { primary: 'onPrimary', secondary: 'text', danger: 'danger', ghost: 'primary' } as const;
  const fgColor = colors[fg[kind]];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={{ color: colors.border }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderRadius: radius.md,
          paddingHorizontal: compact ? spacing.md : spacing.lg,
          borderColor: kind === 'danger' ? colors.danger : kind === 'secondary' ? colors.border : 'transparent',
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        kind === 'primary' && !disabled && softShadow(colors.shadow, 1),
        style,
      ]}
    >
      <View style={styles.row}>
        {icon && <MaterialCommunityIcons name={icon} size={20} color={fgColor} />}
        <AppText variant="label" tone={fg[kind]} style={styles.text}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, justifyContent: 'center', borderWidth: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10 },
  text: { fontSize: 16 },
});
