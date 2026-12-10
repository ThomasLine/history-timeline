import type { TimeRange } from './detail.ts';
import { TIME_MAX, TIME_MIN } from './scale.ts';

/** A named stretch of history the user can jump to (DESIGN.md §5). */
export interface Era extends TimeRange {
  name: string;
}

/**
 * The era shortcuts, from the prototype. They overlap on purpose: each one is a view
 * that tells a story, not a strict division of history. The dataset density tests
 * (tests/dataset.test.ts) check that each of them shows enough events.
 */
export const ERAS: readonly Era[] = [
  { name: 'Ancient world', start: -3300, end: -500 },
  { name: 'Classical', start: -800, end: 600 },
  { name: 'Middle Ages', start: 476, end: 1500 },
  { name: 'Early modern', start: 1450, end: 1800 },
  { name: 'Modern', start: 1750, end: 2030 },
  { name: '20th century', start: 1900, end: 2030 },
  { name: 'All', start: TIME_MIN, end: TIME_MAX },
];

/**
 * The era the view is showing, if any, so its button can be marked as pressed.
 * Matches when both edges are within 2% of the era's span, so a tiny pan or rounding
 * from the zoom animation still counts, but a real move does not.
 */
export function currentEra(range: TimeRange, eras: readonly Era[] = ERAS): Era | null {
  return (
    eras.find((era) => {
      const tolerance = (era.end - era.start) * 0.02;
      return (
        Math.abs(range.start - era.start) <= tolerance && Math.abs(range.end - era.end) <= tolerance
      );
    }) ?? null
  );
}
