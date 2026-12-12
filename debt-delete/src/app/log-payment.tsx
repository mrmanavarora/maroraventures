import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { EmptyState } from '../components/Bits';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { CURRENCIES, parseAmount } from '../lib/format';
import { prioritise } from '../lib/payoff';
import { useStore } from '../state/store';
import { usePlan } from '../state/usePlan';
import { useTheme } from '../theme/ThemeProvider';

export default function LogPayment() {
  const { data, logPayment, money } = useStore();
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const plan = usePlan();
  const open = prioritise(
    data.debts.filter((d) => d.balance > 0),
    data.strategy,
  );
  const [debtId, setDebtId] = useState<string | undefined>(open[0]?.id);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();
  const debt = open.find((d) => d.id === debtId);

  // Suggest this month's planned payment for the selected debt.
  const suggested = plan.ok ? plan.months[0].debts.find((d) => d.id === debtId)?.payment : undefined;

  if (open.length === 0) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.background }}>
        <EmptyState icon="party-popper" title="Nothing left to pay" body="All your debts are cleared.">
          <Button label="Close" onPress={() => router.back()} />
        </EmptyState>
      </View>
    );
  }

  const save = () => {
    const value = parseAmount(amount);
    if (!debt) return setError('Choose which debt you paid.');
    if (Number.isNaN(value) || value <= 0) return setError('Enter the amount you paid.');
    if (value > debt.balance + 0.004)
      return setError(`That's more than the ${money(debt.balance)} left. Enter up to the remaining balance.`);
    logPayment(debt.id, value);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }}>
        <AppText variant="label">Which debt did you pay?</AppText>
        <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
          {open.map((d, i) => {
            const selected = d.id === debtId;
            return (
              <Pressable
                key={d.id}
                onPress={() => {
                  setDebtId(d.id);
                  setError(undefined);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${d.name}, ${money(d.balance)} left${i === 0 ? ', current target' : ''}`}
                style={[
                  styles.option,
                  {
                    borderRadius: radius.md,
                    borderColor: selected ? colors.primary : colors.border,
                    borderWidth: selected ? 2 : 1,
                    backgroundColor: selected ? colors.surfaceAlt : colors.surface,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="label">{d.name}</AppText>
                  <AppText variant="caption" tone="textMuted">
                    {money(d.balance)} left{i === 0 ? ' · current target' : ''}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
        <TextField
          label="Amount paid"
          value={amount}
          onChangeText={(t) => {
            setAmount(t);
            setError(undefined);
          }}
          keyboardType="decimal-pad"
          prefix={CURRENCIES[data.currency].symbol}
          placeholder="0.00"
          error={error}
          hint={suggested ? `Your plan suggests ${money(suggested)} this month.` : undefined}
        />
        {suggested ? (
          <Button label={`Use ${money(suggested)}`} kind="secondary" compact onPress={() => setAmount(String(suggested))} />
        ) : null}
        <Button label="Save payment" icon="check" onPress={save} />
        <Button label="Cancel" kind="ghost" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
});
