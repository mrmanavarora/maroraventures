import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { pendingCelebrations, type Celebration } from '../lib/progress';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';
import { softShadow } from './Card';

function copy(c: Celebration, mode: 'avalanche' | 'snowball') {
  if (c.kind === 'debt') {
    return {
      title: `${c.name} is cleared!`,
      body:
        mode === 'avalanche'
          ? 'One less peak to climb. Its payment now rolls into your next target.'
          : 'Your snowball just got bigger. Its payment now rolls into the next debt.',
    };
  }
  const lines: Record<number, string> = {
    25: "A quarter of the way there. You've built real momentum.",
    50: 'Halfway! The hardest part is behind you.',
    75: "Three quarters cleared. The finish line is in sight.",
    100: "You're debt-free. Every penny cleared. Incredible work.",
  };
  return { title: c.milestone === 100 ? 'Debt free!' : `${c.milestone}% paid off`, body: lines[c.milestone] };
}

function Particle({ index, icon, color }: { index: number; icon: 'snowflake' | 'triangle'; color: string }) {
  const y = useSharedValue(0);
  const o = useSharedValue(0);
  const x = useMemo(() => ((index * 47) % 100) - 50, [index]);
  useEffect(() => {
    o.value = withDelay(index * 60, withTiming(1, { duration: 200 }));
    y.value = withDelay(index * 60, withTiming(-120 - (index % 3) * 30, { duration: 1400, easing: Easing.out(Easing.quad) }));
    const t = setTimeout(() => (o.value = withTiming(0, { duration: 400 })), 1000 + index * 60);
    return () => clearTimeout(t);
  }, [index, o, y]);
  const style = useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateX: x * 2.4 }, { translateY: y.value }, { rotate: `${y.value * (index % 2 ? 1 : -1)}deg` }],
  }));
  return (
    <Animated.View style={[styles.particle, style]}>
      <MaterialCommunityIcons name={icon} size={10 + (index % 3) * 5} color={color} />
    </Animated.View>
  );
}

/**
 * Watches app data and celebrates each newly-cleared debt and the 25/50/75/100%
 * milestones once, with a light haptic and a short spring animation.
 */
export function CelebrationHost() {
  const { data, dispatch } = useStore();
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const reduceMotion = useReducedMotion();
  const current = useMemo(() => pendingCelebrations(data)[0], [data]);
  const scale = useSharedValue(0.6);
  const key = current ? (current.kind === 'debt' ? current.debtId : `m${current.milestone}`) : null;

  useEffect(() => {
    if (!current) return;
    scale.value = 0.6;
    scale.value = reduceMotion ? 1 : withSpring(1, { damping: 12, stiffness: 160 });
    const big = current.kind === 'debt' || current.milestone === 100;
    (big
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    ).catch(() => {});
    const { title } = copy(current, theme.mode);
    AccessibilityInfo.announceForAccessibility(title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (!current) return null;
  const { title, body } = copy(current, theme.mode);
  const dismiss = () =>
    dispatch(
      current.kind === 'debt'
        ? { type: 'markCelebrated', debtIds: [current.debtId] }
        : { type: 'markCelebrated', milestones: [current.milestone] },
    );
  const particleIcon = theme.mode === 'snowball' ? 'snowflake' : 'triangle';

  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismiss} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessibilityLabel="Dismiss celebration"
          accessibilityRole="button"
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
            softShadow(colors.shadow, 3),
            cardStyle,
          ]}
        >
          {!reduceMotion && (
            <View style={styles.particles} pointerEvents="none">
              {Array.from({ length: 14 }, (_, i) => (
                <Particle key={`${key}-${i}`} index={i} icon={particleIcon} color={colors.series[i % colors.series.length]} />
              ))}
            </View>
          )}
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons
              name={current.kind === 'debt' ? 'check-bold' : theme.mode === 'avalanche' ? 'flag-variant' : 'snowman'}
              size={40}
              color={colors.onPrimary}
            />
          </View>
          <AppText variant="title" center accessibilityRole="header">
            {title}
          </AppText>
          <AppText variant="body" tone="textMuted" center>
            {body}
          </AppText>
          <Button label="Keep going" onPress={dismiss} icon="arrow-right" />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5,12,22,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, alignItems: 'stretch' },
  badge: { width: 80, height: 80, borderRadius: 40, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  particles: { position: 'absolute', top: 70, left: 0, right: 0, alignItems: 'center' },
  particle: { position: 'absolute' },
});
