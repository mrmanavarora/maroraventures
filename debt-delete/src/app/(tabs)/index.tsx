import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { AppText } from '../../components/AppText';
import { Banner, EmptyState, SectionTitle, Stat } from '../../components/Bits';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import { CURRENCIES } from '../../lib/format';
import { minimumCoversInterest, monthlyInterest, prioritise } from '../../lib/payoff';
import { validateBudget } from '../../lib/validation';
import { useStore } from '../../state/store';
import type { Debt } from '../../state/types';
import { useMinimumsTotal } from '../../state/usePlan';
import { useTheme } from '../../theme/ThemeProvider';

function BudgetCard() {
  const { data, dispatch, money } = useStore();
  const minimums = useMinimumsTotal();
  const { spacing } = useTheme();
  const [text, setText] = useState(data.monthlyBudget ? String(data.monthlyBudget) : '');
  const [error, setError] = useState<string>();

  useEffect(() => {
    setText(data.monthlyBudget ? String(data.monthlyBudget) : '');
  }, [data.monthlyBudget]);

  const commit = () => {
    const r = validateBudget(text, minimums, (n) => money(n));
    if (!r.ok) return setError(r.message);
    setError(undefined);
    dispatch({ type: 'setBudget', amount: r.value });
  };

  const extra = data.monthlyBudget - minimums;
  const belowMinimums = data.monthlyBudget > 0 && extra < 0;

  return (
    <Card level={2} style={{ gap: spacing.sm }}>
      <SectionTitle>Monthly budget</SectionTitle>
      <AppText variant="caption" tone="textMuted">
        The total you can put towards your debts each month.
      </AppText>
      <TextField
        label="Amount per month"
        value={text}
        onChangeText={(t) => {
          setText(t);
          if (error) setError(undefined);
        }}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="decimal-pad"
        returnKeyType="done"
        placeholder={minimums ? String(Math.ceil(minimums)) : '500'}
        prefix={CURRENCIES[data.currency].symbol}
        error={error}
        hint={minimums > 0 ? `Must be at least your minimums: ${money(minimums)}` : undefined}
      />
      {belowMinimums ? (
        <Banner tone="danger">
          Your budget is {money(-extra)} short of your minimum payments. Increase it to build a plan.
        </Banner>
      ) : data.monthlyBudget > 0 && minimums > 0 ? (
        <View style={styles.stats}>
          <Stat label="Minimums" value={money(minimums, { whole: minimums >= 1000 })} />
          <Stat label="Extra firepower" value={money(extra, { whole: extra >= 1000 })} tone="primary" />
        </View>
      ) : null}
    </Card>
  );
}

function DebtCard({ debt, rank }: { debt: Debt; rank?: number }) {
  const { money } = useStore();
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const cleared = debt.balance <= 0;
  const warn = !cleared && !minimumCoversInterest(debt.balance, debt.apr, debt.minPayment);
  const label = `${debt.name}. Balance ${money(debt.balance)}. ${debt.apr}% APR. Minimum ${money(debt.minPayment)} a month.${
    rank === 1 ? ' Current target.' : ''
  }${cleared ? ' Paid off.' : ''}${warn ? ' Warning: minimum does not cover interest.' : ''}`;

  return (
    <Animated.View entering={FadeIn} layout={LinearTransition}>
      <Pressable
        onPress={() => router.push({ pathname: '/debt-form', params: { id: debt.id } })}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens this debt to edit or delete it"
      >
        {({ pressed }) => (
          <Card style={{ gap: spacing.sm, opacity: pressed ? 0.85 : 1 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <AppText variant="heading" numberOfLines={1}>
                  {debt.name}
                </AppText>
                {debt.category ? (
                  <AppText variant="caption" tone="textMuted">
                    {debt.category}
                  </AppText>
                ) : null}
              </View>
              {cleared ? (
                <View style={[styles.pill, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
                  <MaterialCommunityIcons name="check-circle" size={14} color={colors.success} />
                  <AppText variant="caption" tone="success">
                    Paid off
                  </AppText>
                </View>
              ) : rank ? (
                <View style={[styles.pill, { backgroundColor: rank === 1 ? colors.primary : colors.surfaceAlt, borderRadius: radius.pill }]}>
                  {rank === 1 && <MaterialCommunityIcons name={theme.icon} size={14} color={colors.onPrimary} />}
                  <AppText variant="caption" tone={rank === 1 ? 'onPrimary' : 'textMuted'}>
                    {rank === 1 ? 'Target' : `#${rank}`}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText variant="stat">{money(debt.balance)}</AppText>
            <View style={styles.meta}>
              <AppText variant="caption" tone="textMuted">
                {debt.apr}% APR
              </AppText>
              <AppText variant="caption" tone="textMuted">
                Min {money(debt.minPayment)}/mo
              </AppText>
            </View>
            {warn && (
              <Banner>
                Minimum doesn't cover the {money(monthlyInterest(debt.balance, debt.apr))} monthly interest.
              </Banner>
            )}
          </Card>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function DebtsScreen() {
  const { data, money, loadSample } = useStore();
  const { spacing } = useTheme();
  const open = data.debts.filter((d) => d.balance > 0);
  const ranks = new Map(prioritise(open, data.strategy).map((d, i) => [d.id, i + 1]));
  const total = open.reduce((s, d) => s + d.balance, 0);
  const sorted = [...data.debts].sort((a, b) => (ranks.get(a.id) ?? 999) - (ranks.get(b.id) ?? 999));

  return (
    <Screen
      title="Your debts"
      subtitle={open.length ? `${money(total)} across ${open.length} debt${open.length === 1 ? '' : 's'}` : 'Let’s get started'}
    >
      {data.debts.length === 0 ? (
        <EmptyState
          icon="credit-card-plus-outline"
          title="Add your first debt"
          body="Start with any card, loan or overdraft. You'll need the balance, interest rate (APR) and minimum monthly payment."
        >
          <Button label="Add a debt" icon="plus" onPress={() => router.push('/debt-form')} />
          <Button label="Load sample debts" kind="secondary" icon="flask-outline" onPress={loadSample} />
        </EmptyState>
      ) : (
        <>
          <BudgetCard />
          <SectionTitle
            right={<Button label="Add" icon="plus" compact onPress={() => router.push('/debt-form')} accessibilityHint="Add a new debt" />}
          >
            In payoff order
          </SectionTitle>
          <View style={{ gap: spacing.md }}>
            {sorted.map((d) => (
              <DebtCard key={d.id} debt={d} rank={ranks.get(d.id)} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stats: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4 },
});
