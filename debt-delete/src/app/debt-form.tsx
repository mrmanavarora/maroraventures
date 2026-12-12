import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { Banner } from '../components/Bits';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { CURRENCIES } from '../lib/format';
import { validateDebt, type DebtFormValues } from '../lib/validation';
import { useStore } from '../state/store';
import { DEBT_CATEGORIES, type DebtCategory } from '../state/types';
import { useTheme } from '../theme/ThemeProvider';

export default function DebtForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, dispatch, addDebt, money } = useStore();
  const existing = data.debts.find((d) => d.id === id);
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();

  const [values, setValues] = useState<DebtFormValues>({
    name: existing?.name ?? '',
    balance: existing ? String(existing.balance) : '',
    apr: existing ? String(existing.apr) : '',
    minPayment: existing ? String(existing.minPayment) : '',
  });
  const [category, setCategory] = useState<DebtCategory | undefined>(existing?.category);
  const [touched, setTouched] = useState<Partial<Record<keyof DebtFormValues, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const balanceRef = useRef<TextInputInstance>(null);
  const aprRef = useRef<TextInputInstance>(null);
  const minRef = useRef<TextInputInstance>(null);

  const result = useMemo(() => validateDebt(values, (n) => money(n)), [values, money]);
  const show = (k: keyof DebtFormValues) => (submitted || touched[k] ? result.errors[k] : undefined);
  const set = (k: keyof DebtFormValues) => (t: string) => setValues((v) => ({ ...v, [k]: t }));
  const blur = (k: keyof DebtFormValues) => () => setTouched((t) => ({ ...t, [k]: true }));
  const symbol = CURRENCIES[data.currency].symbol;

  const save = () => {
    setSubmitted(true);
    if (!result.parsed) return;
    const draft = { ...result.parsed, category };
    if (existing) dispatch({ type: 'updateDebt', id: existing.id, draft });
    else addDebt(draft);
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`Delete ${existing.name}?`, 'This also removes any payments you logged against it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'deleteDebt', id: existing.id });
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Edit debt' : 'Add a debt' }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.sm }}
      >
        <TextField
          label="Name"
          value={values.name}
          onChangeText={set('name')}
          onBlur={blur('name')}
          placeholder="e.g. Credit card"
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => balanceRef.current?.focus()}
          error={show('name')}
          maxLength={40}
        />
        <TextField
          ref={balanceRef}
          label="Current balance"
          value={values.balance}
          onChangeText={set('balance')}
          onBlur={blur('balance')}
          keyboardType="decimal-pad"
          placeholder="0.00"
          prefix={symbol}
          error={show('balance')}
        />
        <TextField
          ref={aprRef}
          label="Interest rate (APR)"
          value={values.apr}
          onChangeText={set('apr')}
          onBlur={blur('apr')}
          keyboardType="decimal-pad"
          placeholder="e.g. 19.9"
          suffix="%"
          error={show('apr')}
          hint="Use 0 for interest-free debts."
        />
        <TextField
          ref={minRef}
          label="Minimum monthly payment"
          value={values.minPayment}
          onChangeText={set('minPayment')}
          onBlur={blur('minPayment')}
          keyboardType="decimal-pad"
          placeholder="0.00"
          prefix={symbol}
          error={show('minPayment')}
        />

        {result.interestWarning ? <Banner>{result.interestWarning}</Banner> : null}

        <AppText variant="label" style={{ marginTop: spacing.sm }}>
          Category (optional)
        </AppText>
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Category">
          {DEBT_CATEGORIES.map((c) => {
            const selected = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(selected ? undefined : c)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={c}
                style={[
                  styles.chip,
                  {
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <AppText variant="caption" tone={selected ? 'onPrimary' : 'text'}>
                  {c}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <Button label={existing ? 'Save changes' : 'Add debt'} icon="check" onPress={save} />
          {existing ? <Button label="Delete debt" kind="danger" icon="trash-can-outline" onPress={remove} /> : null}
          <Button label="Cancel" kind="ghost" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1 },
});
