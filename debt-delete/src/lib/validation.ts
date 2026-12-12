import { minimumCoversInterest, monthlyInterest } from './payoff';
import { parseAmount } from './format';

export interface DebtFormValues {
  name: string;
  balance: string;
  apr: string;
  minPayment: string;
}

export type DebtFormErrors = Partial<Record<keyof DebtFormValues, string>>;

export interface DebtValidation {
  errors: DebtFormErrors;
  valid: boolean;
  /** Set when the minimum payment doesn't cover the monthly interest. */
  interestWarning?: string;
  parsed?: { name: string; balance: number; apr: number; minPayment: number };
}

export const MAX_BALANCE = 10_000_000;

export function validateDebt(v: DebtFormValues, fmt: (n: number) => string): DebtValidation {
  const errors: DebtFormErrors = {};
  const name = v.name.trim();
  const balance = parseAmount(v.balance);
  const apr = parseAmount(v.apr);
  const minPayment = parseAmount(v.minPayment);

  if (!name) errors.name = 'Give this debt a name.';
  else if (name.length > 40) errors.name = 'Keep the name under 40 characters.';

  if (Number.isNaN(balance)) errors.balance = 'Enter the current balance.';
  else if (balance <= 0) errors.balance = 'Balance must be more than zero.';
  else if (balance > MAX_BALANCE) errors.balance = 'That balance looks too large.';

  if (Number.isNaN(apr)) errors.apr = 'Enter the interest rate (use 0 if interest-free).';
  else if (apr < 0 || apr > 100) errors.apr = 'APR should be between 0% and 100%.';

  if (Number.isNaN(minPayment)) errors.minPayment = 'Enter the minimum monthly payment.';
  else if (minPayment <= 0) errors.minPayment = 'Minimum payment must be more than zero.';
  else if (!Number.isNaN(balance) && minPayment > balance * 1.1 + 1)
    errors.minPayment = 'Minimum payment is larger than the balance.';

  const valid = Object.keys(errors).length === 0;
  let interestWarning: string | undefined;
  if (!errors.balance && !errors.apr && !errors.minPayment && !minimumCoversInterest(balance, apr, minPayment)) {
    interestWarning = `This minimum doesn't cover the monthly interest of about ${fmt(
      monthlyInterest(balance, apr),
    )}, so on its own the balance would never go down. Extra payments from your budget will be needed.`;
  }

  return {
    errors,
    valid,
    interestWarning,
    parsed: valid ? { name, balance, apr, minPayment } : undefined,
  };
}

export type BudgetValidation = { ok: true; value: number } | { ok: false; message: string };

export function validateBudget(input: string, minimumsTotal: number, fmt: (n: number) => string): BudgetValidation {
  const value = parseAmount(input);
  if (Number.isNaN(value)) return { ok: false, message: 'Enter how much you can pay each month.' };
  if (value <= 0) return { ok: false, message: 'Your budget must be more than zero.' };
  if (value > MAX_BALANCE) return { ok: false, message: 'That budget looks too large.' };
  if (value + 1e-9 < minimumsTotal)
    return {
      ok: false,
      message: `Your budget must cover all minimum payments (${fmt(minimumsTotal)}).`,
    };
  return { ok: true, value };
}
