import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { memo, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/AppText';
import { BalanceChart, planToSeries } from '../../components/BalanceChart';
import { Disclaimer, SectionTitle, Stat } from '../../components/Bits';
import { Card } from '../../components/Card';
import { PlanUnavailable } from '../../components/PlanStatus';
import { Screen } from '../../components/Screen';
import { formatDuration, formatMonth } from '../../lib/format';
import type { MonthRow, PayoffPlan } from '../../lib/payoff';
import { useStore } from '../../state/store';
import { usePlan } from '../../state/usePlan';
import { useTheme } from '../../theme/ThemeProvider';

function Summary({ plan }: { plan: PayoffPlan }) {
  const { money } = useStore();
  const theme = useTheme();
  return (
    <Card level={3} style={{ gap: theme.spacing.md }}>
      <View accessible accessibilityLabel={`Debt-free date: ${formatMonth(plan.debtFreeDate, true)}`}>
        <AppText variant="caption" tone="textMuted">
          Debt-free by
        </AppText>
        <AppText variant="hero" tone="primary" adjustsFontSizeToFit numberOfLines={1}>
          {formatMonth(plan.debtFreeDate, true)}
        </AppText>
      </View>
      <View style={styles.stats}>
        <Stat label="Time to freedom" value={formatDuration(plan.monthsToFreedom)} />
        <Stat label="Total interest" value={money(plan.totalInterest, { whole: plan.totalInterest >= 1000 })} />
      </View>
      <View style={styles.stats}>
        <Stat label="Starting debt" value={money(plan.startingBalance, { whole: true })} />
        <Stat label="Total you'll pay" value={money(plan.totalPaid, { whole: true })} />
      </View>
    </Card>
  );
}

function PayoffOrder({ plan }: { plan: PayoffPlan }) {
  const { colors, spacing } = useTheme();
  return (
    <Card style={{ gap: spacing.md }}>
      <SectionTitle>Order debts get cleared</SectionTitle>
      {plan.order.map((o, i) => (
        <View
          key={o.id}
          style={styles.orderRow}
          accessible
          accessibilityLabel={`${i + 1}. ${o.name}, cleared ${formatMonth(o.date, true)}, month ${o.month}`}
        >
          <View style={[styles.badge, { backgroundColor: i === 0 ? colors.primary : colors.surfaceAlt }]}>
            <AppText variant="label" tone={i === 0 ? 'onPrimary' : 'text'}>
              {i + 1}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label" numberOfLines={1}>
              {o.name}
            </AppText>
            <AppText variant="caption" tone="textMuted">
              Cleared {formatMonth(o.date)} · month {o.month}
            </AppText>
          </View>
          <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.success} />
        </View>
      ))}
    </Card>
  );
}

const MonthCard = memo(function MonthCard({ row, names }: { row: MonthRow; names: Map<string, string> }) {
  const { money } = useStore();
  const { colors, spacing } = useTheme();
  return (
    <Card style={{ gap: spacing.sm, marginBottom: spacing.md }}>
      <View style={styles.monthHeader}>
        <AppText variant="heading" style={{ flex: 1 }}>
          {formatMonth(row.date)}
        </AppText>
        <AppText variant="caption" tone="textMuted">
          Month {row.month}
        </AppText>
      </View>
      <View style={[styles.tableRow, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 4 }]}>
        <AppText variant="caption" tone="textMuted" style={styles.colName}>
          Debt
        </AppText>
        <AppText variant="caption" tone="textMuted" style={styles.colNum}>
          Pay
        </AppText>
        <AppText variant="caption" tone="textMuted" style={styles.colNum}>
          Left
        </AppText>
      </View>
      {row.debts.map((d) => (
        <View
          key={d.id}
          style={styles.tableRow}
          accessible
          accessibilityLabel={`${names.get(d.id)}: pay ${money(d.payment)}, ${d.clearedThisMonth ? 'paid off' : `${money(d.endBalance)} left`}`}
        >
          <View style={[styles.colName, styles.nameCell]}>
            {d.clearedThisMonth && <MaterialCommunityIcons name="check-decagram" size={16} color={colors.success} />}
            <AppText variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
              {names.get(d.id)}
            </AppText>
          </View>
          <AppText variant="caption" style={styles.colNum}>
            {money(d.payment)}
          </AppText>
          <AppText variant="caption" tone={d.clearedThisMonth ? 'success' : 'textMuted'} style={styles.colNum}>
            {d.clearedThisMonth ? 'Cleared!' : money(d.endBalance, { whole: true })}
          </AppText>
        </View>
      ))}
      <View style={[styles.tableRow, { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 }]}>
        <AppText variant="label" style={styles.colName}>
          Total
        </AppText>
        <AppText variant="label" style={styles.colNum}>
          {money(row.totalPayment)}
        </AppText>
        <AppText variant="label" style={styles.colNum}>
          {money(row.totalBalance, { whole: true })}
        </AppText>
      </View>
      <AppText variant="caption" tone="textMuted">
        Interest this month: {money(row.totalInterest)}
      </AppText>
    </Card>
  );
});

export default function PlanScreen() {
  const plan = usePlan();
  const theme = useTheme();
  const { data } = useStore();
  const insets = useSafeAreaInsets();
  const names = useMemo(() => new Map(data.debts.map((d) => [d.id, d.name])), [data.debts]);
  const chart = useMemo(
    () => (plan.ok ? planToSeries(plan, names, theme.colors.series) : null),
    [plan, names, theme.colors.series],
  );

  const subtitle = `${theme.label}: ${theme.tagline}`;

  if (!plan.ok) {
    return (
      <Screen title="Payoff plan" subtitle={subtitle}>
        <PlanUnavailable failure={plan} />
      </Screen>
    );
  }

  const pad = theme.spacing.lg;
  return (
    <Screen title="Payoff plan" subtitle={subtitle} noScroll>
      <FlatList
        data={plan.months}
        keyExtractor={(m) => String(m.month)}
        renderItem={({ item }) => <MonthCard row={item} names={names} />}
        initialNumToRender={6}
        windowSize={7}
        contentContainerStyle={{ padding: pad, paddingLeft: pad + insets.left, paddingRight: pad + insets.right, paddingBottom: theme.spacing.xxl }}
        ListHeaderComponent={
          <View style={{ gap: pad, marginBottom: pad }}>
            <Summary plan={plan} />
            {chart && (
              <Card style={{ gap: theme.spacing.md }}>
                <SectionTitle>Balance over time</SectionTitle>
                <BalanceChart series={chart.series} dates={chart.dates} />
              </Card>
            )}
            <PayoffOrder plan={plan} />
            <SectionTitle>Month by month</SectionTitle>
          </View>
        }
        ListFooterComponent={<Disclaimer />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  monthHeader: { flexDirection: 'row', alignItems: 'baseline' },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  colName: { flex: 1.4 },
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  colNum: { flex: 1, textAlign: 'right' },
});
