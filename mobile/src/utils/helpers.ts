import { Colors } from '@/theme/colors';

/**
 * Check if NEPSE market is currently open.
 * Market hours: Sunday-Thursday, 11:00 AM - 3:00 PM NST
 */
export function isMarketOpen(): boolean {
  const now = new Date();
  // Nepal is UTC+5:45
  const utcOffset = 5.75;
  const nepalTime = new Date(
    now.getTime() + now.getTimezoneOffset() * 60000 + utcOffset * 3600000,
  );

  const day = nepalTime.getDay();
  const hour = nepalTime.getHours();
  const minute = nepalTime.getMinutes();

  // Market is closed on Friday (5) and Saturday (6)
  if (day === 5 || day === 6) return false;

  // Market hours: 11:00 - 15:00
  const marketStart = 11;
  const marketEnd = 15;
  const currentMinutes = hour * 60 + minute;
  const startMinutes = marketStart * 60;
  const endMinutes = marketEnd * 60;

  return currentMinutes >= startMinutes && currentMinutes < endMinutes;
}

/**
 * Get color string for a price change value.
 * Positive -> green (profit), Negative -> red (loss), Zero -> gray.
 */
export function getColorForChange(change: number): string {
  if (change > 0) return Colors.profit;
  if (change < 0) return Colors.loss;
  return Colors.textSecondary;
}

/**
 * Generate a random unique ID string.
 */
export function generateId(): string {
  return (
    Math.random().toString(36).substring(2, 9) +
    Date.now().toString(36)
  );
}

/**
 * Debounce a function.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}