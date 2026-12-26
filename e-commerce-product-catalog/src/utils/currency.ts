const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Converts a dollar amount to integer cents cleanly to avoid IEEE-754 drift.
 */
export function toCents(dollars: number): number {
  if (!Number.isFinite(dollars) || dollars < 0) {
    return 0;
  }
  return Math.round(dollars * 100);
}

/**
 * Formats integer cents as USD currency (e.g., 1999 -> "$19.99").
 */
export function formatCents(cents: number): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return usdFormatter.format(safeCents / 100);
}
