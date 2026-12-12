export const CURRENCIES = {
  GBP: { symbol: '£', name: 'British pound', locale: 'en-GB' },
  USD: { symbol: '$', name: 'US dollar', locale: 'en-US' },
  EUR: { symbol: '€', name: 'Euro', locale: 'en-IE' },
  CAD: { symbol: '$', name: 'Canadian dollar', locale: 'en-CA' },
  AUD: { symbol: '$', name: 'Australian dollar', locale: 'en-AU' },
  NZD: { symbol: '$', name: 'New Zealand dollar', locale: 'en-NZ' },
  INR: { symbol: '₹', name: 'Indian rupee', locale: 'en-IN' },
  ZAR: { symbol: 'R', name: 'South African rand', locale: 'en-ZA' },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

export function formatMoney(amount: number, currency: CurrencyCode, opts: { whole?: boolean } = {}): string {
  const { symbol, locale } = CURRENCIES[currency];
  const digits = opts.whole ? 0 : 2;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);
  } catch {
    const sign = amount < 0 ? '-' : '';
    const fixed = Math.abs(amount).toFixed(digits).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${sign}${symbol}${fixed}`;
  }
}

/** Compact label for chart axes, e.g. £12k. */
export function formatCompact(amount: number, currency: CurrencyCode): string {
  const { symbol } = CURRENCIES[currency];
  if (amount >= 1_000_000) return `${symbol}${(amount / 1_000_000).toFixed(1)}m`;
  if (amount >= 1_000) return `${symbol}${Math.round(amount / 1_000)}k`;
  return `${symbol}${Math.round(amount)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatMonth(date: Date, long = false): string {
  return `${(long ? MONTHS_LONG : MONTHS)[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDuration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} yr${y === 1 ? '' : 's'}`);
  if (m || !y) parts.push(`${m} mo${m === 1 ? '' : 's'}`);
  return parts.join(' ');
}

export function formatDurationLong(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} year${y === 1 ? '' : 's'}`);
  if (m || !y) parts.push(`${m} month${m === 1 ? '' : 's'}`);
  return parts.join(' and ');
}

export function formatPercent(n: number): string {
  return `${Math.round(n)}%`;
}

/**
 * Parse a user-typed number. Accepts "1,234.56", "£1234", " 19.9 % ".
 * Returns NaN for empty or invalid input.
 */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[\s,£$€₹%R]/g, '');
  if (cleaned === '' || !/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') return NaN;
  return Number(cleaned);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
