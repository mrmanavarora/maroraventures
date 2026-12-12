import { MILESTONES, type AppData, type Debt, type Milestone } from '../state/types';

export interface OverallProgress {
  original: number;
  remaining: number;
  cleared: number;
  /** 0–100 */
  percent: number;
}

export function debtProgress(debt: Pick<Debt, 'balance' | 'originalBalance'>): number {
  if (debt.originalBalance <= 0) return 100;
  return Math.min(100, Math.max(0, ((debt.originalBalance - debt.balance) / debt.originalBalance) * 100));
}

export function overallProgress(debts: Pick<Debt, 'balance' | 'originalBalance'>[]): OverallProgress {
  const original = debts.reduce((s, d) => s + d.originalBalance, 0);
  const remaining = debts.reduce((s, d) => s + d.balance, 0);
  const cleared = Math.max(0, original - remaining);
  return {
    original,
    remaining,
    cleared,
    percent: original > 0 ? Math.min(100, (cleared / original) * 100) : 0,
  };
}

export type Celebration =
  | { kind: 'debt'; debtId: string; name: string }
  | { kind: 'milestone'; milestone: Milestone };

/** Celebrations earned by `data` that haven't been shown yet (debts first). */
export function pendingCelebrations(data: AppData): Celebration[] {
  const out: Celebration[] = [];
  for (const d of data.debts) {
    if (d.balance <= 0 && !data.celebrated.debtIds.includes(d.id)) {
      out.push({ kind: 'debt', debtId: d.id, name: d.name });
    }
  }
  // Only count logged progress: a fresh, untouched plan never celebrates.
  if (data.payments.length > 0) {
    const { percent } = overallProgress(data.debts);
    for (const m of MILESTONES) {
      if (percent + 1e-9 >= m && !data.celebrated.milestones.includes(m)) {
        out.push({ kind: 'milestone', milestone: m });
      }
    }
  }
  return out;
}
