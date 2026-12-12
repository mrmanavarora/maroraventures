import type { Strategy } from '../lib/payoff';
import type { CurrencyCode } from '../lib/format';

export const DEBT_CATEGORIES = [
  'Credit card',
  'Loan',
  'Car finance',
  'Student loan',
  'Overdraft',
  'Buy now pay later',
  'Other',
] as const;
export type DebtCategory = (typeof DEBT_CATEGORIES)[number];

export interface Debt {
  id: string;
  name: string;
  /** Current balance, reduced as payments are logged. */
  balance: number;
  /** Highest known balance, used as the 100% mark for progress. */
  originalBalance: number;
  apr: number;
  minPayment: number;
  category?: DebtCategory;
  createdAt: string;
}

export interface Payment {
  id: string;
  debtId: string;
  amount: number;
  /** ISO date string. */
  date: string;
}

export const MILESTONES = [25, 50, 75, 100] as const;
export type Milestone = (typeof MILESTONES)[number];

export interface AppData {
  version: 1;
  debts: Debt[];
  payments: Payment[];
  monthlyBudget: number;
  strategy: Strategy;
  currency: CurrencyCode;
  onboarded: boolean;
  celebrated: {
    milestones: Milestone[];
    debtIds: string[];
  };
}

export const initialData: AppData = {
  version: 1,
  debts: [],
  payments: [],
  monthlyBudget: 0,
  strategy: 'avalanche',
  currency: 'GBP',
  onboarded: false,
  celebrated: { milestones: [], debtIds: [] },
};

export type DebtDraft = Pick<Debt, 'name' | 'balance' | 'apr' | 'minPayment' | 'category'>;
