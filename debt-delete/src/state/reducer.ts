import type { Strategy } from '../lib/payoff';
import type { CurrencyCode } from '../lib/format';
import { round2 } from '../lib/format';
import { initialData, type AppData, type Debt, type DebtDraft, type Milestone, type Payment } from './types';

export type Action =
  | { type: 'hydrate'; data: AppData }
  | { type: 'completeOnboarding' }
  | { type: 'restartOnboarding' }
  | { type: 'setStrategy'; strategy: Strategy }
  | { type: 'setBudget'; amount: number }
  | { type: 'setCurrency'; currency: CurrencyCode }
  | { type: 'addDebt'; id: string; draft: DebtDraft; now: string }
  | { type: 'updateDebt'; id: string; draft: DebtDraft }
  | { type: 'deleteDebt'; id: string }
  | { type: 'logPayment'; payment: Payment }
  | { type: 'deletePayment'; id: string }
  | { type: 'markCelebrated'; milestones?: Milestone[]; debtIds?: string[] }
  | { type: 'loadSample'; debts: Debt[]; monthlyBudget: number }
  | { type: 'reset' };

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'hydrate':
      return action.data;
    case 'completeOnboarding':
      return { ...state, onboarded: true };
    case 'restartOnboarding':
      return { ...state, onboarded: false };
    case 'setStrategy':
      return { ...state, strategy: action.strategy };
    case 'setBudget':
      return { ...state, monthlyBudget: round2(action.amount) };
    case 'setCurrency':
      return { ...state, currency: action.currency };
    case 'addDebt': {
      const debt: Debt = {
        id: action.id,
        ...action.draft,
        balance: round2(action.draft.balance),
        originalBalance: round2(action.draft.balance),
        createdAt: action.now,
      };
      return { ...state, debts: [...state.debts, debt] };
    }
    case 'updateDebt':
      return {
        ...state,
        debts: state.debts.map((d) => {
          if (d.id !== action.id) return d;
          const balance = round2(action.draft.balance);
          return {
            ...d,
            ...action.draft,
            balance,
            // A higher balance (e.g. new spending) raises the 100% mark.
            originalBalance: Math.max(d.originalBalance, balance),
          };
        }),
        celebrated: {
          ...state.celebrated,
          // If an edited debt has a balance again, it can be celebrated again later.
          debtIds: state.celebrated.debtIds.filter((id) => id !== action.id || action.draft.balance <= 0),
        },
      };
    case 'deleteDebt':
      return {
        ...state,
        debts: state.debts.filter((d) => d.id !== action.id),
        payments: state.payments.filter((p) => p.debtId !== action.id),
      };
    case 'logPayment': {
      const { payment } = action;
      const debt = state.debts.find((d) => d.id === payment.debtId);
      if (!debt) return state;
      const applied = round2(Math.min(payment.amount, debt.balance));
      if (applied <= 0) return state;
      return {
        ...state,
        payments: [{ ...payment, amount: applied }, ...state.payments],
        debts: state.debts.map((d) => (d.id === debt.id ? { ...d, balance: round2(d.balance - applied) } : d)),
      };
    }
    case 'deletePayment': {
      const payment = state.payments.find((p) => p.id === action.id);
      if (!payment) return state;
      return {
        ...state,
        payments: state.payments.filter((p) => p.id !== action.id),
        debts: state.debts.map((d) =>
          d.id === payment.debtId
            ? { ...d, balance: Math.min(d.originalBalance, round2(d.balance + payment.amount)) }
            : d,
        ),
        celebrated: {
          ...state.celebrated,
          debtIds: state.celebrated.debtIds.filter((id) => id !== payment.debtId),
        },
      };
    }
    case 'markCelebrated':
      return {
        ...state,
        celebrated: {
          milestones: [...new Set([...state.celebrated.milestones, ...(action.milestones ?? [])])],
          debtIds: [...new Set([...state.celebrated.debtIds, ...(action.debtIds ?? [])])],
        },
      };
    case 'loadSample':
      return {
        ...state,
        debts: action.debts,
        payments: [],
        monthlyBudget: action.monthlyBudget,
        celebrated: { milestones: [], debtIds: [] },
        onboarded: true,
      };
    case 'reset':
      return { ...initialData };
  }
}

/** Accepts unknown persisted JSON and returns valid AppData (or defaults). */
export function migrate(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') return { ...initialData };
  const r = raw as Partial<AppData>;
  return {
    ...initialData,
    ...r,
    version: 1,
    debts: Array.isArray(r.debts) ? r.debts : [],
    payments: Array.isArray(r.payments) ? r.payments : [],
    celebrated: {
      milestones: r.celebrated?.milestones ?? [],
      debtIds: r.celebrated?.debtIds ?? [],
    },
  };
}
