import type { TimeRange } from './detail.ts';
import { TIME_MAX, TIME_MIN } from './scale.ts';

// Geometry for the overview strip (DESIGN.md §5): all of history in one row, with the
// current view drawn as a window. Pure functions, so the maths is tested without a DOM.

/** The narrowest the window is drawn, so it stays visible and easy to grab. */
export const MIN_WINDOW_PX = 8;

const FULL_SPAN = TIME_MAX - TIME_MIN;

/** Pixel position of a year on a strip `width` pixels wide. */
export function overviewX(year: number, width: number): number {
  return ((year - TIME_MIN) / FULL_SPAN) * width;
}

/** The year under pixel `x` of the strip, kept inside the timeline. */
export function yearAtX(x: number, width: number): number {
  const year = TIME_MIN + (x / width) * FULL_SPAN;
  return Math.min(Math.max(year, TIME_MIN), TIME_MAX);
}

/**
 * Where to draw the window for the current view. A narrow view (say 20 years, a fraction
 * of a pixel) still gets MIN_WINDOW_PX, centred on the view and kept inside the strip.
 */
export function overviewWindow(range: TimeRange, width: number): { x: number; width: number } {
  const x1 = overviewX(range.start, width);
  const x2 = overviewX(range.end, width);
  const w = Math.min(Math.max(x2 - x1, MIN_WINDOW_PX), width);
  const x = Math.min(Math.max((x1 + x2) / 2 - w / 2, 0), width - w);
  return { x, width: w };
}
