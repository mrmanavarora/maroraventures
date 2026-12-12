import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { EmptyState, SectionTitle, Stat } from '../../components/Bits';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { debtProgress, overallProgress } from '../../lib/progress';
import { formatPercent } from '../../lib/format';
import { useStore } from '../../state/store';
import { MILESTONES } from '../../state/types';
import { useTheme } from '../../theme/ThemeProvider';

export default function ProgressScreen() {
  const { data, dispatch, money } = useStore();
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const overall = overallProgress(data.debts);
  const names = new Map(data.debts.map((d) => [d.id, d.name]));

  if (data.debts.length === 0) {
    return (
      <Screen title="Progress" subtitle="Every payment counts">
        <EmptyState icon="chart-line" title="Nothing to track yet" body="Add a debt and log your payments here to watch your balances fall.">
          <Button label="Add a debt" icon="plus" onPress={() => router.push('/debt-form')} />
        </EmptyState>
      </Screen>
    );
  }

  const confirmUndo = (id: string, label: string) =>
    Alert.alert('Remove this payment?', `${label} will be added back to the balance.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => dispatch({ type: 'deletePayment', id }) },
    ]);

  return (
    <Screen title="Progress" subtitle={theme.mode === 'avalanche' ? 'Keep climbing' : 'Watch it melt away'}>
      <Card level={3} style={{ gap: spacing.md }}>
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" tone="textMuted">
              Overall paid off
            </AppText>
            <AppText variant="hero" tone="primary">
              {formatPercent(overall.percent)}
            </AppText>
          </View>
          <MaterialCommunityIcons
            name={overall.percent >= 100 ? 'trophy' : theme.mode === 'avalanche' ? 'image-filter-hdr' : 'snowman'}
            size={48}
            color={colors.primary}
          />
        </View>
        <ProgressBar percent={overall.percent} label="Overall progress" height={14} />
        <View style={styles.milestones}>
          {MILESTONES.map((m) => {
            const hit = overall.percent >= m;
            return (
              <View key={m} style={styles.milestone} accessible accessibilityLabel={`${m}% milestone ${hit ? 'reached' : 'not reached yet'}`}>
                <MaterialCommunityIcons name={hit ? 'star' : 'star-outline'} size={18} color={hit ? colors.primary : colors.textMuted} />
                <AppText variant="caption" tone={hit ? 'text' : 'textMuted'}>
                  {m}%
                </AppText>
              </View>
            );
          })}
        </View>
        <View style={styles.stats}>
          <Stat label="Cleared" value={money(overall.cleared, { whole: overall.cleared >= 1000 })} tone="success" />
          <Stat label="Remaining" value={money(overall.remaining, { whole: overall.remaining >= 1000 })} />
        </View>
      </Card>

      <Button label="Log a payment" icon="cash-plus" onPress={() => router.push('/log-payment')} />

      <SectionTitle>Per debt</SectionTitle>
      <Card style={{ gap: spacing.lg }}>
        {data.debts.map((d) => {
          const pct = debtProgress(d);
          return (
            <View key={d.id} style={{ gap: 6 }}>
              <View style={styles.debtRow}>
                <AppText variant="label" style={{ flex: 1 }} numberOfLines={1}>
                  {d.name}
                </AppText>
                {d.balance <= 0 ? (
                  <AppText variant="caption" tone="success">
                    Paid off ✓
                  </AppText>
                ) : (
                  <AppText variant="caption" tone="textMuted">
                    {money(d.balance)} left
                  </AppText>
                )}
              </View>
              <ProgressBar percent={pct} label={`${d.name}: ${formatPercent(pct)} paid off`} tone={d.balance <= 0 ? 'success' : 'primary'} />
              <AppText variant="caption" tone="textMuted">
                {formatPercent(pct)} of {money(d.originalBalance, { whole: true })} cleared
              </AppText>
            </View>
          );
        })}
      </Card>

      <SectionTitle>Recent payments</SectionTitle>
      {data.payments.length === 0 ? (
        <Card>
          <AppText variant="body" tone="textMuted">
            No payments logged yet. Each time you pay a debt, log it here to update your balances and progress.
          </AppText>
        </Card>
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {data.payments.slice(0, 30).map((p, i) => {
            const label = `${money(p.amount)} to ${names.get(p.debtId) ?? 'a debt'}`;
            const date = new Date(p.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
            return (
              <View
                key={p.id}
                style={[styles.payment, { paddingHorizontal: spacing.lg, borderTopColor: colors.border, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 }]}
              >
                <View style={[styles.payIcon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
                  <MaterialCommunityIcons name="arrow-down" size={18} color={colors.success} />
                </View>
                <View style={{ flex: 1 }} accessible accessibilityLabel={`${label} on ${date}`}>
                  <AppText variant="label" numberOfLines={1}>
                    {names.get(p.debtId) ?? 'Deleted debt'}
                  </AppText>
                  <AppText variant="caption" tone="textMuted">
                    {date}
                  </AppText>
                </View>
                <AppText variant="label" tone="success">
                  −{money(p.amount)}
                </AppText>
                <Pressable
                  onPress={() => confirmUndo(p.id, label)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove payment of ${label}`}
                  hitSlop={8}
                  style={styles.undo}
                >
                  <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  stats: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  milestones: { flexDirection: 'row', justifyContent: 'space-between' },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  debtRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  payment: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  payIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  undo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
});
