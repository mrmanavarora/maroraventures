import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import type { Strategy } from '../lib/payoff';
import { useStore } from '../state/store';
import { useThemeContext } from '../theme/ThemeProvider';
import { palettes } from '../theme/tokens';
import { softShadow } from './Card';

const OPTIONS: { mode: Strategy; label: string; icon: 'image-filter-hdr' | 'snowflake'; hint: string }[] = [
  { mode: 'avalanche', label: 'Avalanche', icon: 'image-filter-hdr', hint: 'Highest interest rate first' },
  { mode: 'snowball', label: 'Snowball', icon: 'snowflake', hint: 'Smallest balance first' },
];

const PAD = 4;

/** Prominent segmented control that switches strategy (and the whole theme). */
export function ModeToggle() {
  const { data, dispatch } = useStore();
  const { progress, theme } = useThemeContext();
  const [width, setWidth] = useState(0);
  const segment = Math.max(0, (width - PAD * 2) / 2);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], ['#0B1626', '#C7DFF5']),
  }));
  const thumb = useAnimatedStyle(() => ({
    width: segment,
    transform: [{ translateX: progress.value * segment }],
    backgroundColor: interpolateColor(progress.value, [0, 1], [palettes.avalanche.primary, palettes.snowball.primary]),
  }));

  const select = (mode: Strategy) => {
    if (mode === data.strategy) return;
    Haptics.selectionAsync().catch(() => {});
    dispatch({ type: 'setStrategy', strategy: mode });
  };

  return (
    <Animated.View
      accessibilityRole="radiogroup"
      accessibilityLabel="Payoff method"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { borderRadius: theme.radius.pill }, track]}
    >
      <Animated.View style={[styles.thumb, { borderRadius: theme.radius.pill }, softShadow('#000', 1), thumb]} />
      {OPTIONS.map((o) => {
        const selected = data.strategy === o.mode;
        const color = selected ? theme.colors.onPrimary : theme.dark ? '#D5DFEA' : palettes.snowball.text;
        return (
          <Pressable
            key={o.mode}
            onPress={() => select(o.mode)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, selected }}
            accessibilityLabel={`${o.label} method`}
            accessibilityHint={o.hint}
            hitSlop={4}
            style={styles.option}
          >
            <View style={styles.inner}>
              <MaterialCommunityIcons name={o.icon} size={18} color={color} />
              <Animated.Text maxFontSizeMultiplier={1.3} style={[styles.label, { color }]}>
                {o.label}
              </Animated.Text>
            </View>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: PAD, alignSelf: 'stretch' },
  thumb: { position: 'absolute', top: PAD, bottom: PAD, left: PAD },
  option: { flex: 1, minHeight: 44, justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  label: { fontSize: 15, fontWeight: '700' },
});
