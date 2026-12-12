import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { formatMoney } from '../lib/format';
import type { PayoffDebt } from '../lib/payoff';
import { migrate, reducer, type Action } from './reducer';
import { sampleDebts } from './sample';
import { initialData, type AppData, type DebtDraft } from './types';

export const STORAGE_KEY = 'debt-delete/v1';

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface StoreValue {
  data: AppData;
  hydrated: boolean;
  dispatch: (action: Action) => void;
  /** Format an amount in the user's currency. */
  money: (amount: number, opts?: { whole?: boolean }) => string;
  /** Open debts in the shape the payoff engine expects. */
  payoffDebts: PayoffDebt[];
  addDebt: (draft: DebtDraft) => string;
  logPayment: (debtId: string, amount: number) => void;
  loadSample: () => void;
  resetAll: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, dispatch] = useReducer(reducer, initialData);
  const [hydrated, setHydrated] = useState(false);
  const skipNextSave = useRef(true);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled) return;
        if (raw) dispatch({ type: 'hydrate', data: migrate(JSON.parse(raw)) });
      })
      .catch((e) => console.warn('Failed to load saved data', e))
      .finally(() => !cancelled && setHydrated(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((e) => console.warn('Failed to save data', e));
  }, [data, hydrated]);

  const money = useCallback(
    (amount: number, opts?: { whole?: boolean }) => formatMoney(amount, data.currency, opts),
    [data.currency],
  );

  const payoffDebts = useMemo<PayoffDebt[]>(
    () =>
      data.debts
        .filter((d) => d.balance > 0)
        .map(({ id, name, balance, apr, minPayment }) => ({ id, name, balance, apr, minPayment })),
    [data.debts],
  );

  const value = useMemo<StoreValue>(
    () => ({
      data,
      hydrated,
      dispatch,
      money,
      payoffDebts,
      addDebt: (draft) => {
        const id = newId();
        dispatch({ type: 'addDebt', id, draft, now: new Date().toISOString() });
        return id;
      },
      logPayment: (debtId, amount) =>
        dispatch({
          type: 'logPayment',
          payment: { id: newId(), debtId, amount, date: new Date().toISOString() },
        }),
      loadSample: () => dispatch({ type: 'loadSample', ...sampleDebts() }),
      resetAll: async () => {
        await AsyncStorage.removeItem(STORAGE_KEY);
        dispatch({ type: 'reset' });
      },
    }),
    [data, hydrated, money, payoffDebts],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
