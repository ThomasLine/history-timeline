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
