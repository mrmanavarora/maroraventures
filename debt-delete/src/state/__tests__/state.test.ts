import { pendingCelebrations, overallProgress } from '../../lib/progress';
import { validateBudget, validateDebt } from '../../lib/validation';
import { parseAmount } from '../../lib/format';
import { migrate, reducer } from '../reducer';
import { sampleDebts } from '../sample';
import { initialData, type AppData } from '../types';

const fmt = (n: number) => `£${n.toFixed(2)}`;

function withDebt(): AppData {
  return reducer(initialData, {
    type: 'addDebt',
    id: 'd1',
    draft: { name: 'Card', balance: 1000, apr: 20, minPayment: 30 },
    now: '2026-01-01T00:00:00.000Z',
  });
}

describe('reducer', () => {
  it('adds a debt with originalBalance set', () => {
    const s = withDebt();
    expect(s.debts[0]).toMatchObject({ id: 'd1', balance: 1000, originalBalance: 1000 });
  });

  it('logging a payment reduces the balance, capped at what is owed', () => {
    let s = withDebt();
    s = reducer(s, { type: 'logPayment', payment: { id: 'p1', debtId: 'd1', amount: 250, date: '' } });
    expect(s.debts[0].balance).toBe(750);
    s = reducer(s, { type: 'logPayment', payment: { id: 'p2', debtId: 'd1', amount: 5000, date: '' } });
    expect(s.debts[0].balance).toBe(0);
    expect(s.payments[0].amount).toBe(750);
  });

  it('deleting a payment restores the balance', () => {
    let s = withDebt();
    s = reducer(s, { type: 'logPayment', payment: { id: 'p1', debtId: 'd1', amount: 250, date: '' } });
    s = reducer(s, { type: 'deletePayment', id: 'p1' });
    expect(s.debts[0].balance).toBe(1000);
    expect(s.payments).toHaveLength(0);
  });

  it('deleting a debt removes its payments', () => {
    let s = withDebt();
    s = reducer(s, { type: 'logPayment', payment: { id: 'p1', debtId: 'd1', amount: 10, date: '' } });
    s = reducer(s, { type: 'deleteDebt', id: 'd1' });
    expect(s.debts).toHaveLength(0);
    expect(s.payments).toHaveLength(0);
  });

  it('editing to a higher balance raises the 100% mark', () => {
    let s = withDebt();
    s = reducer(s, { type: 'updateDebt', id: 'd1', draft: { name: 'Card', balance: 1500, apr: 20, minPayment: 30 } });
    expect(s.debts[0].originalBalance).toBe(1500);
  });

  it('reset returns to defaults; sample data loads and completes onboarding', () => {
    let s = reducer(initialData, { type: 'loadSample', ...sampleDebts() });
    expect(s.debts.length).toBeGreaterThan(0);
    expect(s.onboarded).toBe(true);
    s = reducer(s, { type: 'reset' });
    expect(s).toEqual(initialData);
  });

  it('migrate tolerates junk and partial data', () => {
    expect(migrate(null)).toEqual(initialData);
    expect(migrate({ strategy: 'snowball', debts: 'nope' })).toMatchObject({ strategy: 'snowball', debts: [] });
  });
});

describe('progress & celebrations', () => {
  it('computes overall progress', () => {
    const p = overallProgress([
      { balance: 50, originalBalance: 100 },
      { balance: 0, originalBalance: 100 },
    ]);
    expect(p).toEqual({ original: 200, remaining: 50, cleared: 150, percent: 75 });
  });

  it('celebrates a cleared debt and crossed milestones once', () => {
    let s = withDebt();
    expect(pendingCelebrations(s)).toEqual([]);
    s = reducer(s, { type: 'logPayment', payment: { id: 'p1', debtId: 'd1', amount: 600, date: '' } });
    expect(pendingCelebrations(s).map((c) => (c.kind === 'milestone' ? c.milestone : c.kind))).toEqual([25, 50]);
    s = reducer(s, { type: 'markCelebrated', milestones: [25, 50] });
    s = reducer(s, { type: 'logPayment', payment: { id: 'p2', debtId: 'd1', amount: 400, date: '' } });
    const pending = pendingCelebrations(s);
    expect(pending[0]).toMatchObject({ kind: 'debt', debtId: 'd1' });
    expect(pending.slice(1).map((c) => (c.kind === 'milestone' ? c.milestone : 0))).toEqual([75, 100]);
  });
});

describe('validation', () => {
  it('parses user-typed amounts', () => {
    expect(parseAmount('1,234.50')).toBe(1234.5);
    expect(parseAmount('£ 99')).toBe(99);
    expect(parseAmount('19.9%')).toBe(19.9);
    expect(parseAmount('')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
    expect(parseAmount('1.2.3')).toBeNaN();
  });

  it('validates a debt form', () => {
    const bad = validateDebt({ name: ' ', balance: '0', apr: '120', minPayment: '' }, fmt);
    expect(bad.valid).toBe(false);
    expect(Object.keys(bad.errors).sort()).toEqual(['apr', 'balance', 'minPayment', 'name']);

    const ok = validateDebt({ name: 'Card', balance: '2000', apr: '30', minPayment: '40' }, fmt);
    expect(ok.valid).toBe(true);
    expect(ok.interestWarning).toMatch(/£50\.00/);

    const fine = validateDebt({ name: 'Card', balance: '2000', apr: '20', minPayment: '60' }, fmt);
    expect(fine.interestWarning).toBeUndefined();
  });

  it('requires the budget to cover minimums', () => {
    expect(validateBudget('400', 465, fmt)).toEqual({ ok: false, message: expect.stringMatching(/£465\.00/) });
    expect(validateBudget('465', 465, fmt)).toEqual({ ok: true, value: 465 });
    expect(validateBudget('', 465, fmt).ok).toBe(false);
  });
});
