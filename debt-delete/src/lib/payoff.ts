/**
 * Debt payoff engine.
 *
 * Pure, framework-free functions: no React, no storage, no dates from the
 * system clock unless passed in. All money is handled internally in integer
 * minor units (pence/cents) to avoid floating-point drift, and converted back
 * to major units (pounds) in the results.
 */

export type Strategy = 'avalanche' | 'snowball';

export interface PayoffDebt {
  id: string;
  name: string;
  /** Current balance in major units (e.g. pounds). */
  balance: number;
  /** Annual percentage rate, e.g. 19.9 for 19.9%. */
  apr: number;
  /** Minimum monthly payment in major units. */
  minPayment: number;
}

export interface DebtMonth {
  id: string;
  startBalance: number;
  interest: number;
  payment: number;
  endBalance: number;
  /** True in the month this debt reaches zero. */
  clearedThisMonth: boolean;
}

export interface MonthRow {
  /** 1-based month index from the start date. */
  month: number;
  /** First day of this month in the schedule. */
  date: Date;
  debts: DebtMonth[];
  totalPayment: number;
  totalInterest: number;
  /** Total of all balances at the end of the month. */
  totalBalance: number;
}

export interface PayoffOrderItem {
  id: string;
  name: string;
  /** Month (1-based) in which the debt is cleared. */
  month: number;
  date: Date;
}

export interface PayoffPlan {
  ok: true;
  strategy: Strategy;
  months: MonthRow[];
  /** Debts in the order they are cleared. */
  order: PayoffOrderItem[];
  /** Order in which extra money is targeted (the strategy's priority list). */
  priority: string[];
  totalInterest: number;
  totalPaid: number;
  monthsToFreedom: number;
  debtFreeDate: Date;
  startingBalance: number;
}

export type PayoffFailureReason = 'no-debts' | 'budget-below-minimums' | 'never-pays-off';

export interface PayoffFailure {
  ok: false;
  strategy: Strategy;
  reason: PayoffFailureReason;
  /** Sum of minimum payments (major units). */
  minimumsTotal: number;
  /** How much more budget is needed to cover minimums (major units), if relevant. */
  shortfall: number;
}

export type PayoffResult = PayoffPlan | PayoffFailure;

export interface PayoffOptions {
  /** Schedule start. Month 1 is the month after this date. Defaults to now. */
  startDate?: Date;
  /** Safety cap on schedule length. Defaults to 600 months (50 years). */
  maxMonths?: number;
}

export const DEFAULT_MAX_MONTHS = 600;

const toMinor = (n: number): number => Math.round(n * 100);
const toMajor = (n: number): number => n / 100;

/** Returns the first day of the month `offset` months after `start`. */
export function addMonths(start: Date, offset: number): Date {
  return new Date(start.getFullYear(), start.getMonth() + offset, 1);
}

/** Monthly interest (major units) a balance accrues at an APR. */
export function monthlyInterest(balance: number, apr: number): number {
  return toMajor(Math.round((toMinor(balance) * apr) / 1200));
}

/** True when a minimum payment does not even cover one month's interest. */
export function minimumCoversInterest(balance: number, apr: number, minPayment: number): boolean {
  if (balance <= 0) return true;
  return toMinor(minPayment) > Math.round((toMinor(balance) * apr) / 1200);
}

export function sumMinimums(debts: Pick<PayoffDebt, 'balance' | 'minPayment'>[]): number {
  return toMajor(
    debts.filter((d) => d.balance > 0).reduce((sum, d) => sum + toMinor(d.minPayment), 0),
  );
}

/**
 * Sort debts into strategy priority order (who gets the extra money first).
 *
 * - Avalanche: highest APR first. Ties → smaller balance first → input order.
 * - Snowball: smallest balance first. Ties → higher APR first → input order.
 */
export function prioritise<T extends Pick<PayoffDebt, 'balance' | 'apr'>>(
  debts: T[],
  strategy: Strategy,
): T[] {
  return debts
    .map((debt, index) => ({ debt, index }))
    .sort((a, b) => {
      const byApr = b.debt.apr - a.debt.apr;
      const byBalance = toMinor(a.debt.balance) - toMinor(b.debt.balance);
      const primary = strategy === 'avalanche' ? byApr : byBalance;
      const secondary = strategy === 'avalanche' ? byBalance : byApr;
      return primary || secondary || a.index - b.index;
    })
    .map((x) => x.debt);
}

/**
 * Simulate paying off `debts` with a fixed `monthlyBudget` using a strategy.
 *
 * Each month:
 *  1. Interest accrues on each open balance at APR / 12.
 *  2. Every open debt receives its minimum payment (capped at its balance).
 *  3. Whatever is left of the budget goes to the highest-priority open debt;
 *     if that clears it, the remainder cascades to the next one. Because the
 *     budget stays constant, a cleared debt's minimum automatically "rolls
 *     over" into the next target.
 *  4. The final payment on a debt is only what's owed (partial payment).
 */
export function calculatePayoff(
  debts: PayoffDebt[],
  monthlyBudget: number,
  strategy: Strategy,
  options: PayoffOptions = {},
): PayoffResult {
  const startDate = options.startDate ?? new Date();
  const maxMonths = options.maxMonths ?? DEFAULT_MAX_MONTHS;
  const active = debts.filter((d) => toMinor(d.balance) > 0);
  const minimumsMinor = active.reduce((s, d) => s + toMinor(d.minPayment), 0);
  const budgetMinor = toMinor(monthlyBudget);

  const fail = (reason: PayoffFailureReason): PayoffFailure => ({
    ok: false,
    strategy,
    reason,
    minimumsTotal: toMajor(minimumsMinor),
    shortfall: toMajor(Math.max(0, minimumsMinor - budgetMinor)),
  });

  if (active.length === 0) return fail('no-debts');
  if (budgetMinor < minimumsMinor || budgetMinor <= 0) return fail('budget-below-minimums');

  const priority = prioritise(active, strategy);
  const balances = new Map<string, number>(active.map((d) => [d.id, toMinor(d.balance)]));
  const startingMinor = [...balances.values()].reduce((a, b) => a + b, 0);

  const months: MonthRow[] = [];
  const order: PayoffOrderItem[] = [];
  let totalInterestMinor = 0;
  let totalPaidMinor = 0;

  for (let m = 1; m <= maxMonths; m++) {
    const date = addMonths(startDate, m);
    const rows = new Map<string, DebtMonth>();
    let remaining = budgetMinor;

    // 1. Interest, then 2. minimums.
    for (const d of priority) {
      const start = balances.get(d.id)!;
      if (start <= 0) continue;
      const interest = Math.round((start * d.apr) / 1200);
      const owed = start + interest;
      const payment = Math.min(toMinor(d.minPayment), owed, remaining);
      remaining -= payment;
      balances.set(d.id, owed - payment);
      rows.set(d.id, {
        id: d.id,
        startBalance: start,
        interest,
        payment,
        endBalance: owed - payment,
        clearedThisMonth: false,
      });
    }

    // 3. Extra money, cascading down the priority list.
    for (const d of priority) {
      if (remaining <= 0) break;
      const bal = balances.get(d.id)!;
      const row = rows.get(d.id);
      if (!row || bal <= 0) continue;
      const extra = Math.min(bal, remaining);
      remaining -= extra;
      row.payment += extra;
      row.endBalance -= extra;
      balances.set(d.id, bal - extra);
    }

    let monthInterest = 0;
    let monthPayment = 0;
    for (const row of rows.values()) {
      monthInterest += row.interest;
      monthPayment += row.payment;
      if (row.endBalance === 0) {
        row.clearedThisMonth = true;
        const debt = priority.find((d) => d.id === row.id)!;
        order.push({ id: row.id, name: debt.name, month: m, date });
      }
    }
    totalInterestMinor += monthInterest;
    totalPaidMinor += monthPayment;

    const totalBalance = [...balances.values()].reduce((a, b) => a + b, 0);
    months.push({
      month: m,
      date,
      // Keep debts in the caller's original order for stable display.
      debts: active
        .map((d) => rows.get(d.id))
        .filter((r): r is DebtMonth => !!r)
        .map((r) => ({
          ...r,
          startBalance: toMajor(r.startBalance),
          interest: toMajor(r.interest),
          payment: toMajor(r.payment),
          endBalance: toMajor(r.endBalance),
        })),
      totalPayment: toMajor(monthPayment),
      totalInterest: toMajor(monthInterest),
      totalBalance: toMajor(totalBalance),
    });

    if (totalBalance === 0) {
      return {
        ok: true,
        strategy,
        months,
        order,
        priority: priority.map((d) => d.id),
        totalInterest: toMajor(totalInterestMinor),
        totalPaid: toMajor(totalPaidMinor),
        monthsToFreedom: m,
        debtFreeDate: date,
        startingBalance: toMajor(startingMinor),
      };
    }

    // Bail out early if the debt is growing year on year: it will never clear.
    if (m >= 24 && m % 12 === 0) {
      const yearAgo = months[m - 13].totalBalance;
      if (toMinor(months[m - 1].totalBalance) >= toMinor(yearAgo)) return fail('never-pays-off');
    }
  }

  return fail('never-pays-off');
}

export interface StrategyComparison {
  avalanche: PayoffResult;
  snowball: PayoffResult;
  /** Interest avalanche saves vs snowball (negative if snowball is cheaper). */
  interestSavedByAvalanche: number;
  /** Months avalanche saves vs snowball (negative if snowball is faster). */
  monthsSavedByAvalanche: number;
}

export function compareStrategies(
  debts: PayoffDebt[],
  monthlyBudget: number,
  options: PayoffOptions = {},
): StrategyComparison {
  const avalanche = calculatePayoff(debts, monthlyBudget, 'avalanche', options);
  const snowball = calculatePayoff(debts, monthlyBudget, 'snowball', options);
  const both = avalanche.ok && snowball.ok;
  return {
    avalanche,
    snowball,
    interestSavedByAvalanche: both
      ? toMajor(toMinor(snowball.totalInterest) - toMinor(avalanche.totalInterest))
      : 0,
    monthsSavedByAvalanche: both ? snowball.monthsToFreedom - avalanche.monthsToFreedom : 0,
  };
}
