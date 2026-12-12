import type { Debt } from './types';

export function sampleDebts(now = new Date()): { debts: Debt[]; monthlyBudget: number } {
  const createdAt = now.toISOString();
  const mk = (
    id: string,
    name: string,
    balance: number,
    apr: number,
    minPayment: number,
    category: Debt['category'],
  ): Debt => ({ id: `sample-${id}`, name, balance, originalBalance: balance, apr, minPayment, category, createdAt });

  return {
    debts: [
      mk('card', 'Barclaycard', 3200, 24.9, 96, 'Credit card'),
      mk('store', 'Store card', 650, 29.9, 25, 'Credit card'),
      mk('overdraft', 'Overdraft', 1100, 39.9, 40, 'Overdraft'),
      mk('car', 'Car finance', 7400, 8.9, 210, 'Car finance'),
      mk('loan', 'Personal loan', 4800, 6.4, 145, 'Loan'),
    ],
    monthlyBudget: 750,
  };
}
