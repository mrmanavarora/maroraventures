import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { ColorToken } from '../theme/tokens';
import { AppText } from './AppText';
import { Card } from './Card';

/** A big, readable key number with a label. */
export function Stat({ label, value, tone = 'text', hint }: { label: string; value: string; tone?: ColorToken; hint?: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}${hint ? `. ${hint}` : ''}`}>
      <AppText variant="caption" tone="textMuted">
        {label}
      </AppText>
      <AppText variant="stat" tone={tone} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function Banner({
  tone = 'warning',
  icon = 'alert-circle-outline',
  children,
}: {
  tone?: 'warning' | 'danger' | 'info';
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  children: React.ReactNode;
}) {
  const { colors, radius, spacing } = useTheme();
  const fg = tone === 'danger' ? colors.danger : tone === 'info' ? colors.primary : colors.warning;
  const bg = tone === 'warning' ? colors.warningBg : colors.surfaceAlt;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: bg, borderRadius: radius.md, padding: spacing.md, borderColor: fg }]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={fg} style={{ marginTop: 1 }} />
      <AppText variant="caption" tone={tone === 'danger' ? 'danger' : tone === 'info' ? 'text' : 'warning'} style={styles.flex}>
        {children}
      </AppText>
    </View>
  );
}

export function Disclaimer() {
  return (
    <Banner tone="info" icon="information-outline">
      Debt Delete is a planning tool, not financial advice. Figures are estimates: real interest, fees and minimum
      payments can differ. Speak to a qualified adviser or a free debt charity if you're struggling.
    </Banner>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
        {children}
      </AppText>
      {right}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  const { colors, spacing } = useTheme();
  return (
    <Card level={2} style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl }}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt }]}>
        <MaterialCommunityIcons name={icon} size={36} color={colors.primary} />
      </View>
      <AppText variant="heading" center accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" tone="textMuted" center>
        {body}
      </AppText>
      {children ? <View style={{ alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm }}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stat: { flex: 1, minWidth: 130, gap: 2 },
  banner: { flexDirection: 'row', gap: 8, borderWidth: 1 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
});
