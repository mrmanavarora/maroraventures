import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { formatCompact, formatMonth } from '../lib/format';
import type { MonthRow, PayoffPlan } from '../lib/payoff';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export interface ChartSeries {
  label: string;
  color: string;
  /** One value per point. */
  values: number[];
  thick?: boolean;
  dashed?: boolean;
  area?: boolean;
}

const MAX_POINTS = 30;

function shortMonth(d: Date): string {
  return formatMonth(d).replace(/ 20(\d\d)$/, " '$1");
}

/** Sample indices so long plans stay readable; always keep first and last. */
export function sampleIndices(length: number, max = MAX_POINTS): number[] {
  if (length <= max) return Array.from({ length }, (_, i) => i);
  const step = (length - 1) / (max - 1);
  return Array.from(new Set(Array.from({ length: max }, (_, i) => Math.round(i * step))));
}

/** Build points: index 0 is "today" (starting balances), then each month end. */
export function planToSeries(plan: PayoffPlan, debtNames: Map<string, string>, colors: string[]) {
  const dates = [new Date(plan.months[0].date.getFullYear(), plan.months[0].date.getMonth() - 1, 1), ...plan.months.map((m) => m.date)];
  const balanceOf = (m: MonthRow, id: string) => m.debts.find((d) => d.id === id)?.endBalance ?? 0;
  const start = new Map(plan.months[0].debts.map((d) => [d.id, d.startBalance]));
  const perDebt: ChartSeries[] = plan.priority.map((id, i) => ({
    label: debtNames.get(id) ?? id,
    color: colors[(i + 1) % colors.length],
    values: [start.get(id) ?? 0, ...plan.months.map((m) => balanceOf(m, id))],
  }));
  const total: ChartSeries = {
    label: 'Total',
    color: colors[0],
    values: [plan.startingBalance, ...plan.months.map((m) => m.totalBalance)],
    thick: true,
    area: true,
  };
  return { dates, series: [total, ...perDebt] };
}

export function BalanceChart({ series, dates, height = 200 }: { series: ChartSeries[]; dates: Date[]; height?: number }) {
  const { colors } = useTheme();
  const { data, money } = useStore();
  const [width, setWidth] = useState(0);
  const idx = useMemo(() => sampleIndices(dates.length), [dates.length]);
  const yAxisWidth = 44;
  const plotWidth = Math.max(0, width - yAxisWidth - 16);
  const spacing = idx.length > 1 ? plotWidth / (idx.length - 1) : plotWidth;

  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const dataSet = series.map((s) => ({
    data: idx.map((i) => ({ value: s.values[i] ?? 0 })),
    color: s.color,
    thickness: s.thick ? 3 : 1.75,
    strokeDashArray: s.dashed ? [6, 4] : undefined,
    hideDataPoints: true,
    areaChart: !!s.area,
    startFillColor: s.color,
    endFillColor: s.color,
    startOpacity: s.area ? 0.25 : 0,
    endOpacity: 0.02,
  }));

  const last = dates[dates.length - 1];
  const summary = `Balance over time chart. Starts at ${money(series[0]?.values[0] ?? 0)} and reaches zero in ${formatMonth(
    last,
    true,
  )}.`;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={summary}>
      {width > 0 && (
        <LineChart
          dataSet={dataSet}
          width={plotWidth}
          height={height}
          spacing={spacing}
          initialSpacing={0}
          endSpacing={0}
          maxValue={max * 1.05}
          noOfSections={4}
          yAxisLabelWidth={yAxisWidth}
          formatYLabel={(l: string) => formatCompact(Number(l), data.currency)}
          yAxisTextStyle={{ color: colors.textMuted, fontSize: 11 }}
          xAxisLabelsHeight={0}
          yAxisColor="transparent"
          xAxisColor={colors.border}
          rulesColor={colors.border}
          rulesType="dashed"
          disableScroll
          isAnimated
          animationDuration={600}
        />
      )}
      {width > 0 && dates.length > 1 && (
        <View style={[styles.axis, { marginLeft: yAxisWidth }]} importantForAccessibility="no-hide-descendants">
          {[0, Math.floor((dates.length - 1) / 2), dates.length - 1].map((i, n) => (
            <AppText key={n} variant="caption" tone="textMuted" style={{ fontSize: 11 }}>
              {shortMonth(dates[i])}
            </AppText>
          ))}
        </View>
      )}
      <View style={styles.legend}>
        {series.map((s) => (
          <View key={s.label} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: s.color, height: s.thick ? 4 : 3 }]} />
            <AppText variant="caption" tone="textMuted" numberOfLines={1}>
              {s.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '45%' },
  swatch: { width: 16, borderRadius: 2 },
});
