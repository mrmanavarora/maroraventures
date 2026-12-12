import { router } from 'expo-router';
import React from 'react';
import type { PayoffFailure } from '../lib/payoff';
import { useStore } from '../state/store';
import { EmptyState } from './Bits';
import { Button } from './Button';

/** Friendly explanation when a plan can't be built yet. */
export function PlanUnavailable({ failure }: { failure: PayoffFailure }) {
  const { data, money, loadSample } = useStore();

  if (failure.reason === 'no-debts') {
    const allCleared = data.debts.length > 0;
    return (
      <EmptyState
        icon={allCleared ? 'party-popper' : 'calendar-blank-outline'}
        title={allCleared ? 'Everything is paid off' : 'No plan yet'}
        body={allCleared ? 'You have no open balances. Enjoy your freedom!' : 'Add your debts and a monthly budget to see your payoff plan.'}
      >
        {!allCleared && (
          <>
            <Button label="Add a debt" icon="plus" onPress={() => router.push('/debt-form')} />
            <Button label="Load sample debts" kind="secondary" icon="flask-outline" onPress={loadSample} />
          </>
        )}
      </EmptyState>
    );
  }

  if (failure.reason === 'budget-below-minimums') {
    return (
      <EmptyState
        icon="wallet-outline"
        title={data.monthlyBudget > 0 ? 'Budget too low' : 'Set your monthly budget'}
        body={
          data.monthlyBudget > 0
            ? `Your budget needs to cover all minimum payments (${money(failure.minimumsTotal)}). You're ${money(
                failure.shortfall,
              )} short.`
            : `Tell us how much you can pay each month. It must be at least ${money(failure.minimumsTotal)}.`
        }
      >
        <Button label="Set budget" icon="pencil" onPress={() => router.navigate('/')} />
      </EmptyState>
    );
  }

  return (
    <EmptyState
      icon="alert-outline"
      title="This plan never finishes"
      body="At this budget, interest grows faster than you can pay it down. Try increasing your monthly budget."
    >
      <Button label="Change budget" icon="pencil" onPress={() => router.navigate('/')} />
    </EmptyState>
  );
}
