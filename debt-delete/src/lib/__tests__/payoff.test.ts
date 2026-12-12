import {
  calculatePayoff,
  compareStrategies,
  minimumCoversInterest,
  monthlyInterest,
  prioritise,
  sumMinimums,
  type PayoffDebt,
  type PayoffPlan,
} from '../payoff';

const start = new Date(2026, 0, 15); // 15 Jan 2026 → month 1 is Feb 2026

const debts: PayoffDebt[] = [
  { id: 'card', name: 'Credit card', balance: 3000, apr: 24, minPayment: 90 },
  { id: 'loan', name: 'Personal loan', balance: 8000, apr: 7, minPayment: 200 },
  { id: 'store', name: 'Store card', balance: 600, apr: 29.9, minPayment: 25 },
  { id: 'car', name: 'Car finance', balance: 5000, apr: 9.9, minPayment: 150 },
];

function plan(d: PayoffDebt[], budget: number, s: 'avalanche' | 'snowball'): PayoffPlan {
  const r = calculatePayoff(d, budget, s, { startDate: start });
  if (!r.ok) throw new Error(`expected plan, got ${r.reason}`);
  return r;
}

describe('helpers', () => {
  it('computes monthly interest as APR / 12', () => {
    expect(monthlyInterest(1200, 12)).toBe(12);
    expect(monthlyInterest(1000, 19.9)).toBe(16.58);
  });

  it('detects minimums that do not cover interest', () => {
    expect(minimumCoversInterest(1000, 24, 25)).toBe(true);
    expect(minimumCoversInterest(1000, 24, 20)).toBe(false); // exactly the interest
    expect(minimumCoversInterest(1000, 24, 15)).toBe(false);
    expect(minimumCoversInterest(1000, 24, 20.01)).toBe(true);
    expect(minimumCoversInterest(1200, 12, 12)).toBe(false); // exactly interest → never shrinks
  });

  it('sums minimums of open debts only', () => {
    expect(sumMinimums([...debts, { balance: 0, minPayment: 50 }])).toBe(465);
  });
});

describe('ordering', () => {
  it('avalanche targets the highest APR first', () => {
    expect(prioritise(debts, 'avalanche').map((d) => d.id)).toEqual(['store', 'card', 'car', 'loan']);
  });

  it('snowball targets the smallest balance first', () => {
    expect(prioritise(debts, 'snowball').map((d) => d.id)).toEqual(['store', 'card', 'car', 'loan']);
  });

  it('orders differently when APR and balance disagree', () => {
    const d: PayoffDebt[] = [
      { id: 'big-high', name: 'A', balance: 5000, apr: 30, minPayment: 100 },
      { id: 'small-low', name: 'B', balance: 500, apr: 5, minPayment: 25 },
    ];
    expect(plan(d, 400, 'avalanche').priority).toEqual(['big-high', 'small-low']);
    expect(plan(d, 400, 'snowball').priority).toEqual(['small-low', 'big-high']);
    // Snowball clears the small one first; avalanche clears it later.
    expect(plan(d, 400, 'snowball').order[0].id).toBe('small-low');
    expect(plan(d, 400, 'avalanche').order[0].id).toBe('big-high');
  });

  it('breaks avalanche APR ties by smaller balance, then input order', () => {
    const d: PayoffDebt[] = [
      { id: 'a', name: 'A', balance: 2000, apr: 20, minPayment: 50 },
      { id: 'b', name: 'B', balance: 1000, apr: 20, minPayment: 50 },
      { id: 'c', name: 'C', balance: 1000, apr: 20, minPayment: 50 },
    ];
    expect(prioritise(d, 'avalanche').map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });

  it('breaks snowball balance ties by higher APR, then input order', () => {
    const d: PayoffDebt[] = [
      { id: 'a', name: 'A', balance: 1000, apr: 10, minPayment: 50 },
      { id: 'b', name: 'B', balance: 1000, apr: 25, minPayment: 50 },
      { id: 'c', name: 'C', balance: 1000, apr: 10, minPayment: 50 },
    ];
    expect(prioritise(d, 'snowball').map((x) => x.id)).toEqual(['b', 'a', 'c']);
  });

  it('produces identical plans when all debts tie on both APR and balance', () => {
    const d: PayoffDebt[] = [
      { id: 'a', name: 'A', balance: 1000, apr: 15, minPayment: 30 },
      { id: 'b', name: 'B', balance: 1000, apr: 15, minPayment: 30 },
    ];
    const cmp = compareStrategies(d, 200, { startDate: start });
    expect(cmp.interestSavedByAvalanche).toBe(0);
    expect(cmp.monthsSavedByAvalanche).toBe(0);
    expect((cmp.avalanche as PayoffPlan).order.map((o) => o.id)).toEqual(['a', 'b']);
  });
});

describe('simulation', () => {
  it('pays minimums on every debt and puts all extra on the target', () => {
    const p = plan(debts, 700, 'avalanche');
    const first = p.months[0];
    const byId = Object.fromEntries(first.debts.map((r) => [r.id, r]));
    expect(byId.card.payment).toBe(90);
    expect(byId.loan.payment).toBe(200);
    expect(byId.car.payment).toBe(150);
    expect(byId.store.payment).toBe(700 - 90 - 200 - 150);
    expect(first.totalPayment).toBe(700);
  });

  it('accrues interest monthly at APR / 12', () => {
    const p = plan([{ id: 'x', name: 'X', balance: 1200, apr: 12, minPayment: 100 }], 100, 'snowball');
    expect(p.months[0].debts[0].interest).toBe(12);
    expect(p.months[0].debts[0].endBalance).toBe(1112);
  });

  it('rolls a cleared debt’s payment into the next target', () => {
    const d: PayoffDebt[] = [
      { id: 'small', name: 'Small', balance: 300, apr: 0, minPayment: 50 },
      { id: 'big', name: 'Big', balance: 2000, apr: 0, minPayment: 50 },
    ];
    const p = plan(d, 200, 'snowball');
    // Month 1: small gets 150, big gets 50. Month 2: small gets 150 → cleared.
    expect(p.order[0]).toMatchObject({ id: 'small', month: 2 });
    // Month 3: the whole £200 budget goes to big.
    const m3 = p.months[2].debts.find((r) => r.id === 'big')!;
    expect(m3.payment).toBe(200);
    expect(p.months[2].debts.find((r) => r.id === 'small')).toBeUndefined();
  });

  it('cascades leftover money in the month a debt is cleared', () => {
    const d: PayoffDebt[] = [
      { id: 'tiny', name: 'Tiny', balance: 60, apr: 0, minPayment: 10 },
      { id: 'big', name: 'Big', balance: 1000, apr: 0, minPayment: 10 },
    ];
    const p = plan(d, 100, 'snowball');
    const m1 = Object.fromEntries(p.months[0].debts.map((r) => [r.id, r]));
    expect(m1.tiny.payment).toBe(60);
    expect(m1.tiny.clearedThisMonth).toBe(true);
    expect(m1.big.payment).toBe(40); // 10 minimum + 30 leftover
    expect(p.months[0].totalPayment).toBe(100);
  });

  it('handles a final partial payment', () => {
    const p = plan([{ id: 'x', name: 'X', balance: 250, apr: 0, minPayment: 100 }], 100, 'avalanche');
    expect(p.monthsToFreedom).toBe(3);
    expect(p.months[2].debts[0].payment).toBe(50);
    expect(p.months[2].debts[0].endBalance).toBe(0);
    expect(p.totalPaid).toBe(250);
    expect(p.totalInterest).toBe(0);
  });

  it('final partial payment includes that month’s interest', () => {
    const p = plan([{ id: 'x', name: 'X', balance: 1000, apr: 12, minPayment: 500 }], 500, 'avalanche');
    // M1: 1000 + 10 - 500 = 510. M2: 510 + 5.10 - 500 = 15.10. M3: 15.10 + 0.15 = 15.25 paid.
    expect(p.monthsToFreedom).toBe(3);
    expect(p.months[2].debts[0].payment).toBe(15.25);
    expect(p.totalInterest).toBe(15.25);
    expect(p.totalPaid).toBe(1015.25);
  });

  it('total paid equals starting balance plus interest', () => {
    for (const s of ['avalanche', 'snowball'] as const) {
      const p = plan(debts, 650, s);
      expect(Math.round(p.totalPaid * 100)).toBe(Math.round((p.startingBalance + p.totalInterest) * 100));
      expect(p.months[p.months.length - 1].totalBalance).toBe(0);
      expect(p.order).toHaveLength(4);
    }
  });

  it('avalanche never costs more interest than snowball', () => {
    const cmp = compareStrategies(debts, 650, { startDate: start });
    expect(cmp.interestSavedByAvalanche).toBeGreaterThanOrEqual(0);
  });

  it('sets the debt-free date from the start date', () => {
    const p = plan([{ id: 'x', name: 'X', balance: 300, apr: 0, minPayment: 100 }], 100, 'avalanche');
    expect(p.debtFreeDate.getFullYear()).toBe(2026);
    expect(p.debtFreeDate.getMonth()).toBe(3); // Feb, Mar, Apr
  });

  it('ignores debts that are already paid off', () => {
    const p = plan([...debts, { id: 'zero', name: 'Done', balance: 0, apr: 10, minPayment: 50 }], 600, 'snowball');
    expect(p.priority).not.toContain('zero');
  });
});

describe('invalid budgets', () => {
  it('fails when the budget is below the sum of minimums', () => {
    const r = calculatePayoff(debts, 400, 'avalanche', { startDate: start });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('budget-below-minimums');
      expect(r.minimumsTotal).toBe(465);
      expect(r.shortfall).toBe(65);
    }
  });

  it('accepts a budget exactly equal to the minimums', () => {
    expect(calculatePayoff(debts, 465, 'snowball', { startDate: start }).ok).toBe(true);
  });

  it('fails with no debts', () => {
    const r = calculatePayoff([], 500, 'snowball');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('no-debts');
  });

  it('fails when the balance can never be paid off', () => {
    const r = calculatePayoff([{ id: 'x', name: 'X', balance: 10000, apr: 30, minPayment: 100 }], 100, 'avalanche');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('never-pays-off');
  });
});
