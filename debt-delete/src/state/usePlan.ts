import { useMemo } from 'react';
import { calculatePayoff, compareStrategies, sumMinimums, type Strategy } from '../lib/payoff';
import { useStore } from './store';

/** Start of the current month, so plans are stable within a month. */
function monthStart(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function usePlan(strategy?: Strategy) {
  const { data, payoffDebts } = useStore();
  const s = strategy ?? data.strategy;
  return useMemo(
    () => calculatePayoff(payoffDebts, data.monthlyBudget, s, { startDate: monthStart() }),
    [payoffDebts, data.monthlyBudget, s],
  );
}

export function useComparison() {
  const { data, payoffDebts } = useStore();
  return useMemo(
    () => compareStrategies(payoffDebts, data.monthlyBudget, { startDate: monthStart() }),
    [payoffDebts, data.monthlyBudget],
  );
}

export function useMinimumsTotal() {
  const { payoffDebts } = useStore();
  return useMemo(() => sumMinimums(payoffDebts), [payoffDebts]);
}
