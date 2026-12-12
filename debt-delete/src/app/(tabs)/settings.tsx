import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { Disclaimer, SectionTitle } from '../../components/Bits';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { CURRENCIES, type CurrencyCode } from '../../lib/format';
import { useStore } from '../../state/store';
import { useTheme } from '../../theme/ThemeProvider';

export default function SettingsScreen() {
  const { data, dispatch, loadSample, resetAll } = useStore();
  const { colors, spacing, radius } = useTheme();

  const confirmSample = () => {
    if (data.debts.length === 0) return loadSample();
    Alert.alert('Replace your debts with samples?', 'Your current debts and payments will be replaced by five example debts.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Load samples', onPress: loadSample },
    ]);
  };

  const confirmReset = () =>
    Alert.alert('Reset all data?', 'This permanently deletes every debt, payment and setting on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Are you sure?', "This can't be undone.", [
            { text: 'Keep my data', style: 'cancel' },
            { text: 'Delete everything', style: 'destructive', onPress: () => resetAll() },
          ]),
      },
    ]);

  return (
    <Screen title="Settings" subtitle="Everything is stored only on this device">
      <SectionTitle>Currency</SectionTitle>
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Currency">
          {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code, i) => {
            const c = CURRENCIES[code];
            const selected = data.currency === code;
            return (
              <Pressable
                key={code}
                onPress={() => dispatch({ type: 'setCurrency', currency: code })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${c.name}, ${code}`}
                style={[
                  styles.option,
                  { paddingHorizontal: spacing.lg, borderTopColor: colors.border, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 },
                ]}
              >
                <View style={[styles.symbol, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm }]}>
                  <AppText variant="label">{c.symbol}</AppText>
                </View>
                <AppText variant="body" style={{ flex: 1 }}>
                  {c.name}
                </AppText>
                <AppText variant="caption" tone="textMuted">
                  {code}
                </AppText>
                <MaterialCommunityIcons
                  name={selected ? 'check-circle' : 'circle-outline'}
                  size={22}
                  color={selected ? colors.primary : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
      </Card>
      <AppText variant="caption" tone="textMuted">
        Changing currency changes the symbol only; amounts are not converted.
      </AppText>

      <SectionTitle>About the methods</SectionTitle>
      <Card style={{ gap: spacing.md }}>
        <View style={styles.method}>
          <MaterialCommunityIcons name="image-filter-hdr" size={24} color={colors.primary} />
          <AppText variant="body" style={{ flex: 1 }}>
            <AppText variant="label">Avalanche: </AppText>
            pay minimums on everything, then put every extra penny on the highest interest rate. Saves the most interest.
          </AppText>
        </View>
        <View style={styles.method}>
          <MaterialCommunityIcons name="snowflake" size={24} color={colors.primary} />
          <AppText variant="body" style={{ flex: 1 }}>
            <AppText variant="label">Snowball: </AppText>
            pay minimums on everything, then clear the smallest balance first. Quick wins build momentum.
          </AppText>
        </View>
        <Button label="Show the intro again" kind="secondary" icon="play-circle-outline" onPress={() => dispatch({ type: 'restartOnboarding' })} />
      </Card>

      <SectionTitle>Data</SectionTitle>
      <Card style={{ gap: spacing.sm }}>
        <Button label="Load sample debts" kind="secondary" icon="flask-outline" onPress={confirmSample} />
        <Button label="Reset all data" kind="danger" icon="delete-forever-outline" onPress={confirmReset} accessibilityHint="Asks for confirmation before deleting" />
      </Card>

      <Disclaimer />
      <AppText variant="caption" tone="textMuted" center>
        Debt Delete v{Constants.expoConfig?.version ?? '1.0.0'}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8 },
  symbol: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  method: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
