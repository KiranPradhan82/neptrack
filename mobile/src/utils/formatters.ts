import { format } from 'date-fns';

/**
 * Format number as Nepali Rupee currency.
 * e.g. 125000 -> "Rs. 1,25,000.00"
 */
export function formatCurrency(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? '-' : ''}Rs. ${formatted}`;
}

/**
 * Format number with commas.
 * e.g. 125000 -> "1,25,000"
 */
export function formatNumber(num: number): string {
  return Math.abs(num).toLocaleString('en-IN');
}

/**
 * Format percentage with sign.
 * e.g. 5.25 -> "+5.25%", -2.10 -> "-2.10%"
 */
export function formatPercent(num: number): string {
  const sign = num >= 0 ? '+' : '';
  return `${sign}${num.toFixed(2)}%`;
}

/**
 * Format a price.
 * e.g. 550 -> "Rs. 550.00"
 */
export function formatPrice(price: number): string {
  return `Rs. ${price.toFixed(2)}`;
}

/**
 * Format a date string.
 * e.g. "2026-01-15T10:30:00Z" -> "Jan 15, 2026"
 */
export function formatDate(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'MMM dd, yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Format volume in shorthand.
 * e.g. 1200000 -> "1.2M", 50000 -> "50K"
 */
export function formatVolume(vol: number): string {
  if (vol >= 10000000) {
    return `${(vol / 10000000).toFixed(1)}Cr`;
  }
  if (vol >= 1000000) {
    return `${(vol / 1000000).toFixed(1)}M`;
  }
  if (vol >= 1000) {
    return `${(vol / 1000).toFixed(1)}K`;
  }
  return vol.toString();
}