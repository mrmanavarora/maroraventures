import React from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedColor, useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { ModeToggle } from './ModeToggle';
import { Motif } from './Motif';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showToggle?: boolean;
  right?: React.ReactNode;
}

/** Themed header with the mode motif and the Avalanche/Snowball toggle. */
export function ScreenHeader({ title, subtitle, showToggle = true, right }: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { spacing, radius } = useTheme();
  const bg = useAnimatedColor('header');
  return (
    <Animated.View
      style={[
        styles.header,
        {
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: spacing.lg + Math.max(insets.left, insets.right),
          paddingBottom: spacing.lg,
          borderBottomLeftRadius: radius.lg,
          borderBottomRightRadius: radius.lg,
        },
        bg,
      ]}
    >
      <Motif />
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <AppText variant="title" tone="onHeader" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="onHeaderMuted" style={{ marginTop: 2 }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      {showToggle ? (
        <View style={{ marginTop: spacing.md }}>
          <ModeToggle />
        </View>
      ) : null}
    </Animated.View>
  );
}

interface ScreenProps extends HeaderProps {
  children: React.ReactNode;
  scrollProps?: ScrollViewProps;
  /** Render children without a ScrollView (e.g. when they contain a FlatList). */
  noScroll?: boolean;
}

export function Screen({ children, scrollProps, noScroll, ...header }: ScreenProps) {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const bg = useAnimatedColor('background');
  const content = {
    padding: spacing.lg,
    paddingLeft: spacing.lg + insets.left,
    paddingRight: spacing.lg + insets.right,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  };
  return (
    <Animated.View style={[styles.flex, bg]}>
      <ScreenHeader {...header} />
      {noScroll ? (
        <View style={styles.flex}>{children}</View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={content}
          keyboardShouldPersistTaps="handled"
          {...scrollProps}
        >
          {children}
        </ScrollView>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { overflow: 'hidden', zIndex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
