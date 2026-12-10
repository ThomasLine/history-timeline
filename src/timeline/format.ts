import type { Precision, TimelineEvent } from './types.ts';

/**
 * Format a decimal year as a human-readable label.
 *
 * Years are stored as plain numbers (negative = BCE), never as JS `Date`.
 * There is no year 0 in the historical calendar, but on our number line
 * 0 is just the boundary between 1 BCE and 1 CE, so we label it "0".
 *
 * @example formatYear(-44) // "44 BCE"
 * @example formatYear(1492.78) // "1492"
 */
export function formatYear(year: number): string {
  const whole = Math.floor(year);
  if (whole < 0) return `${-whole} BCE`;
  return `${whole}`;
}

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// We use a simple 365-day year with no leap days. Decimal years are only a
// position on the timeline, so a calendar-exact model isn't needed; this one
// just has to turn a date into a number and back without drifting.
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const DAYS_PER_YEAR = 365;

/**
 * Turn a calendar date into a decimal year. `year` follows our convention
 * (−44 = 44 BCE); `month` is 1–12. The result points at the *middle* of the
 * day, so small rounding errors never tip it into the day before or after.
 *
 * @example dateToDecimalYear(1492, 10, 12) // ≈ 1492.779
 */
export function dateToDecimalYear(year: number, month: number, day: number): number {
  const daysBefore = MONTH_LENGTHS.slice(0, month - 1).reduce((sum, n) => sum + n, 0);
  return year + (daysBefore + day - 0.5) / DAYS_PER_YEAR;
}

/** The inverse of dateToDecimalYear: decimal year → { year, month (1–12), day }. */
export function decimalYearToDate(value: number): { year: number; month: number; day: number } {
  const year = Math.floor(value);
  let dayOfYear = Math.floor((value - year) * DAYS_PER_YEAR); // 0-based
  let month = 0;
  while (month < 11 && dayOfYear >= MONTH_LENGTHS[month]!) {
    dayOfYear -= MONTH_LENGTHS[month]!;
    month++;
  }
  return { year, month: month + 1, day: dayOfYear + 1 };
}

/**
 * Format an event's date as precisely as we know it.
 *
 * @example formatEventDate(-43.799, 'day') // "15 March 44 BCE"
 * @example formatEventDate(1440, 'decade') // "c. 1440"
 */
export function formatEventDate(value: number, precision: Precision): string {
  const { year, month, day } = decimalYearToDate(value);
  const yearText = formatYear(year);
  switch (precision) {
    case 'day':
      return `${day} ${MONTHS[month - 1]} ${yearText}`;
    case 'month':
      return `${MONTHS[month - 1]} ${yearText}`;
    case 'year':
      return yearText;
    case 'decade':
    case 'century':
      return `c. ${yearText}`;
  }
}

/**
 * Format a period's dates as a range.
 *
 * Day precision shows full dates; everything else shows years. "BCE" is written
 * once when both ends are BCE, and on the first end only when the period crosses
 * into the common era.
 *
 * @example formatPeriod(-336, -323, 'year') // "336–323 BCE"
 * @example formatPeriod(-202, 220, 'year') // "202 BCE – 220"
 * @example formatPeriod(1400, 1600, 'century') // "c. 1400–1600"
 */
export function formatPeriod(start: number, end: number, precision: Precision): string {
  if (precision === 'day' || precision === 'month') {
    return `${formatEventDate(start, precision)} – ${formatEventDate(end, precision)}`;
  }
  const from = Math.floor(start);
  const to = Math.floor(end);
  const prefix = precision === 'decade' || precision === 'century' ? 'c. ' : '';
  if (from === to) return prefix + formatYear(from);
  if (to < 0) return `${prefix}${-from}–${-to} BCE`;
  if (from < 0) return `${prefix}${formatYear(from)} – ${formatYear(to)}`;
  return `${prefix}${from}–${to}`;
}

/** The date text for any event: a single date for points, a range for periods. */
export function formatWhen(event: TimelineEvent): string {
  return event.end === null
    ? formatEventDate(event.start, event.precision)
    : formatPeriod(event.start, event.end, event.precision);
}
