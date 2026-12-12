import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { useThemeContext } from '../theme/ThemeProvider';
import { palettes } from '../theme/tokens';

/** Layered mountain ridges for Avalanche. */
function Ridges() {
  const c = palettes.avalanche;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice">
      <Path d="M0 120 L0 80 L60 40 L100 70 L160 20 L220 75 L270 45 L330 85 L400 50 L400 120 Z" fill={c.motif} opacity={0.35} />
      <Path d="M0 120 L0 95 L50 70 L110 100 L170 60 L240 100 L300 72 L360 98 L400 80 L400 120 Z" fill={c.motif} opacity={0.6} />
    </Svg>
  );
}

function Flake({ x, y, r }: { x: number; y: number; r: number }) {
  const stroke = palettes.snowball.motif;
  return (
    <G transform={`translate(${x} ${y})`} stroke={stroke} strokeWidth={1.6} strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <Line key={a} x1={-r} y1={0} x2={r} y2={0} transform={`rotate(${a})`} />
      ))}
    </G>
  );
}

/** Drifting snowflakes and soft snowballs for Snowball. */
function Snow() {
  const c = palettes.snowball;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Circle cx={340} cy={100} r={34} fill={c.motif} opacity={0.35} />
      <Circle cx={385} cy={92} r={22} fill={c.motif} opacity={0.45} />
      <Flake x={250} y={30} r={9} />
      <Flake x={300} y={55} r={6} />
      <Flake x={360} y={24} r={11} />
      <Flake x={200} y={70} r={5} />
      <Flake x={150} y={22} r={6} />
    </Svg>
  );
}

/** Background motif that cross-fades between the two modes. */
export function Motif() {
  const { progress } = useThemeContext();
  const ridges = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const snow = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, ridges]}>
        <Ridges />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, snow]}>
        <Snow />
      </Animated.View>
    </View>
  );
}
