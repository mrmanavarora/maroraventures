import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { Disclaimer } from '../components/Bits';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Motif } from '../components/Motif';
import type { Strategy } from '../lib/payoff';
import { useStore } from '../state/store';
import { useAnimatedColor, useTheme } from '../theme/ThemeProvider';

const METHODS: { mode: Strategy; title: string; icon: 'image-filter-hdr' | 'snowflake'; body: string }[] = [
  {
    mode: 'avalanche',
    title: 'Avalanche',
    icon: 'image-filter-hdr',
    body: 'Pay minimums on everything, then throw every spare penny at the debt with the highest interest rate. Mathematically, it saves you the most.',
  },
  {
    mode: 'snowball',
    title: 'Snowball',
    icon: 'snowflake',
    body: 'Pay minimums on everything, then clear the smallest balance first. Quick wins keep you motivated as your payments snowball.',
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const { data, dispatch, loadSample } = useStore();
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();
  const bg = useAnimatedColor('background');
  const hero = useAnimatedColor('header');

  const finish = () => dispatch({ type: 'completeOnboarding' });

  return (
    <Animated.View style={[styles.flex, bg]}>
      <Animated.View style={[styles.hero, { paddingTop: insets.top + spacing.xl, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg }, hero]}>
        <Motif />
        <View style={[styles.logo, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name={theme.icon} size={34} color={colors.onPrimary} />
        </View>
        <AppText variant="hero" tone="onHeader" center accessibilityRole="header">
          Debt Delete
        </AppText>
        <AppText variant="body" tone="onHeaderMuted" center>
          Your plan to pay it all off.
        </AppText>
      </Animated.View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <View style={styles.dots} accessible accessibilityLabel={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === step ? colors.primary : colors.track, width: i === step ? 24 : 8 }]} />
          ))}
        </View>

        {step === 0 && (
          <Animated.View key="s0" entering={FadeInRight} exiting={FadeOutLeft} style={{ gap: spacing.lg }}>
            <AppText variant="title">Clear your debts, one by one.</AppText>
            <AppText variant="body" tone="textMuted">
              Add what you owe and how much you can pay each month. Debt Delete builds a month-by-month plan, shows your
              debt-free date and cheers you on as you go. Everything stays on this phone.
            </AppText>
            <Button label="Next" icon="arrow-right" onPress={() => setStep(1)} />
          </Animated.View>
        )}

        {step === 1 && (
          <Animated.View key="s1" entering={FadeInRight} exiting={FadeOutLeft} style={{ gap: spacing.md }}>
            <AppText variant="title">Pick your method</AppText>
            <AppText variant="body" tone="textMuted">
              You can switch any time. The whole app changes to match.
            </AppText>
            {METHODS.map((m) => {
              const selected = data.strategy === m.mode;
              return (
                <Pressable
                  key={m.mode}
                  onPress={() => dispatch({ type: 'setStrategy', strategy: m.mode })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${m.title}. ${m.body}`}
                >
                  <Card level={selected ? 3 : 1} style={{ borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 2 : StyleSheet.hairlineWidth, gap: spacing.sm }}>
                    <View style={styles.row}>
                      <MaterialCommunityIcons name={m.icon} size={26} color={colors.primary} />
                      <AppText variant="heading" style={styles.flex}>
                        {m.title}
                      </AppText>
                      <MaterialCommunityIcons
                        name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                        size={24}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                    </View>
                    <AppText variant="body" tone="textMuted">
                      {m.body}
                    </AppText>
                  </Card>
                </Pressable>
              );
            })}
            <Button label="Next" icon="arrow-right" onPress={() => setStep(2)} />
            <Button label="Back" kind="ghost" onPress={() => setStep(0)} />
          </Animated.View>
        )}

        {step === 2 && (
          <Animated.View key="s2" entering={FadeInRight} exiting={FadeOutLeft} style={{ gap: spacing.md }}>
            <AppText variant="title">Before you start</AppText>
            <Disclaimer />
            <AppText variant="body" tone="textMuted">
              Next, add your first debt: a name, the balance, its interest rate (APR) and the minimum monthly payment.
              You'll find these on your latest statement.
            </AppText>
            <Button label="Add my first debt" icon="plus" onPress={finish} />
            <Button
              label="Try it with sample debts"
              kind="secondary"
              icon="flask-outline"
              onPress={loadSample}
              accessibilityHint="Loads five example debts so you can explore the app"
            />
            <Button label="Back" kind="ghost" onPress={() => setStep(1)} />
          </Animated.View>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 28, gap: 6, overflow: 'hidden' },
  logo: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
