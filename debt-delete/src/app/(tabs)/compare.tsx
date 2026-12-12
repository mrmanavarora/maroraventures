import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { BalanceChart, type ChartSeries } from '../../components/BalanceChart';
import { Disclaimer, SectionTitle } from '../../components/Bits';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { PlanUnavailable } from '../../components/PlanStatus';
import { Screen } from '../../components/Screen';
import { formatDuration, formatDurationLong, formatMonth } from '../../lib/format';
import type { PayoffPlan, Strategy } from '../../lib/payoff';
import { useStore } from '../../state/store';
import { useComparison } from '../../state/usePlan';
import { useTheme } from '../../theme/ThemeProvider';
import { buildTheme } from '../../theme/tokens';

function Row({ label, a, s, best }: { label: string; a: string; s: string; best?: Strategy | null }) {
  const { colors, spacing } = useTheme();
  const cell = (value: string, mode: Strategy) => (
    <View style={styles.cell}>
      <AppText variant="label" tone={best === mode ? 'primary' : 'text'} style={styles.num} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </AppText>
      {best === mode && <MaterialCommunityIcons name="star-circle" size={14} color={colors.primary} accessibilityLabel="better" />}
    </View>
  );
  return (
    <View
      style={[styles.row, { paddingVertical: spacing.sm, borderTopColor: colors.border }]}
      accessible
      accessibilityLabel={`${label}. Avalanche ${a}. Snowball ${s}.${best ? ` ${best === 'avalanche' ? 'Avalanche' : 'Snowball'} is better.` : ''}`}
    >
      <AppText variant="caption" tone="textMuted" style={styles.rowLabel}>
        {label}
      </AppText>
      {cell(a, 'avalanche')}
      {cell(s, 'snowball')}
    </View>
  );
}

function better(a: number, s: number): Strategy | null {
  if (Math.abs(a - s) < 0.005) return null;
  return a < s ? 'avalanche' : 'snowball';
}

export default function CompareScreen() {
  const cmp = useComparison();
  const { data, dispatch, money } = useStore();
  const theme = useTheme();
  const { colors, spacing } = theme;

  const chart = useMemo(() => {
    if (!cmp.avalanche.ok || !cmp.snowball.ok) return null;
    const len = Math.max(cmp.avalanche.months.length, cmp.snowball.months.length) + 1;
    const values = (p: PayoffPlan) =>
      Array.from({ length: len }, (_, i) => (i === 0 ? p.startingBalance : p.months[i - 1]?.totalBalance ?? 0));
    const longest = cmp.avalanche.months.length >= cmp.snowball.months.length ? cmp.avalanche : cmp.snowball;
    const first = longest.months[0].date;
    const dates = [new Date(first.getFullYear(), first.getMonth() - 1, 1), ...longest.months.map((m) => m.date)];
    const series: ChartSeries[] = [
      { label: 'Avalanche', color: colors.series[0], values: values(cmp.avalanche), thick: true },
      { label: 'Snowball', color: colors.series[1], values: values(cmp.snowball), dashed: true },
    ];
    return { series, dates };
  }, [cmp, colors.series]);

  if (!cmp.avalanche.ok || !cmp.snowball.ok) {
    return (
      <Screen title="Compare methods" subtitle="Avalanche vs Snowball, side by side">
        <PlanUnavailable failure={!cmp.avalanche.ok ? cmp.avalanche : (cmp.snowball as never)} />
      </Screen>
    );
  }

  const a = cmp.avalanche;
  const s = cmp.snowball;
  const saved = cmp.interestSavedByAvalanche;
  const months = cmp.monthsSavedByAvalanche;
  const same = Math.abs(saved) < 0.005 && months === 0;

  const firstWinGap = a.order[0].month - s.order[0].month;
  const firstWin =
    firstWinGap > 0
      ? ` Snowball clears your first debt ${formatDurationLong(firstWinGap)} earlier, which can help motivation.`
      : '';
  let verdict: string;
  if (same) verdict = 'Both methods cost the same here, so pick whichever keeps you motivated.';
  else if (saved >= 0)
    verdict = `Avalanche saves you ${money(saved)} in interest${
      months > 0 ? ` and gets you debt-free ${formatDurationLong(months)} sooner` : ''
    }.${firstWin}`;
  else verdict = `Snowball saves you ${money(-saved)} in interest with these debts.`;

  return (
    <Screen title="Compare methods" subtitle="Avalanche vs Snowball, side by side">
      <Card level={3} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <View style={styles.rowLabel} />
          {(['avalanche', 'snowball'] as const).map((m) => {
            const t = buildTheme(m);
            const active = data.strategy === m;
            return (
              <View key={m} style={styles.cellHead} accessible accessibilityLabel={`${t.label}${active ? ', current method' : ''}`}>
                <MaterialCommunityIcons name={t.icon} size={24} color={colors.primary} />
                <AppText variant="label">{t.label}</AppText>
                {active && (
                  <AppText variant="caption" tone="primary">
                    Current
                  </AppText>
                )}
              </View>
            );
          })}
        </View>
        <Row label="Debt-free" a={formatMonth(a.debtFreeDate)} s={formatMonth(s.debtFreeDate)} best={better(a.monthsToFreedom, s.monthsToFreedom)} />
        <Row label="Months" a={formatDuration(a.monthsToFreedom)} s={formatDuration(s.monthsToFreedom)} best={better(a.monthsToFreedom, s.monthsToFreedom)} />
        <Row
          label="Interest"
          a={money(a.totalInterest, { whole: true })}
          s={money(s.totalInterest, { whole: true })}
          best={better(a.totalInterest, s.totalInterest)}
        />
        <Row
          label="First win"
          a={`Month ${a.order[0].month}`}
          s={`Month ${s.order[0].month}`}
          best={better(a.order[0].month, s.order[0].month)}
        />
      </Card>

      <Card tone="surfaceAlt" style={{ gap: spacing.sm }}>
        <View style={styles.verdictHead}>
          <MaterialCommunityIcons name="lightbulb-on-outline" size={22} color={colors.primary} />
          <AppText variant="heading">The verdict</AppText>
        </View>
        {!same && saved > 0 && (
          <AppText variant="stat" tone="primary">
            {money(saved)} saved
          </AppText>
        )}
        <AppText variant="body">{verdict}</AppText>
      </Card>

      {chart && (
        <Card style={{ gap: spacing.md }}>
          <SectionTitle>Total balance over time</SectionTitle>
          <BalanceChart series={chart.series} dates={chart.dates} height={180} />
        </Card>
      )}

      {(['avalanche', 'snowball'] as const)
        .filter((m) => m !== data.strategy)
        .map((m) => (
          <Button
            key={m}
            label={`Switch to ${buildTheme(m).label}`}
            icon={buildTheme(m).icon}
            kind="secondary"
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              dispatch({ type: 'setStrategy', strategy: m });
            }}
          />
        ))}
      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, minHeight: 44 },
  rowLabel: { flex: 0.9 },
  cellHead: { flex: 1, alignItems: 'center', gap: 2 },
  cell: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  num: { textAlign: 'center', flexShrink: 1 },
  verdictHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
