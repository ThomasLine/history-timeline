import { formatYear } from './format.ts';

/** The full time range the timeline can show, in decimal years. */
export const TIME_MIN = -3400;
export const TIME_MAX = 2030;

/** The narrowest view we allow, in years. Months come in a later milestone. */
export const MIN_SPAN = 2;

/**
 * The largest zoom factor. Zoom factor 1 shows all of history, so zooming in
 * until only MIN_SPAN years are visible means a factor of (full span / MIN_SPAN).
 */
export const MAX_ZOOM = (TIME_MAX - TIME_MIN) / MIN_SPAN;

/** Possible distances between axis ticks, in years. "Nice" round numbers only. */
const TICK_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];

/** Roughly how many pixels each tick label needs. */
const PIXELS_PER_TICK = 110;

export interface Tick {
  year: number;
  label: string;
}

/**
 * Choose axis ticks for the visible range [start, end] on a screen `width` pixels wide.
 *
 * Picks the smallest "nice" step that keeps labels from crowding, so the axis goes
 * from millennia to centuries to decades to single years as you zoom in.
 */
export function axisTicks(start: number, end: number, width: number): Tick[] {
  const maxTicks = Math.max(2, Math.floor(width / PIXELS_PER_TICK));
  const idealStep = (end - start) / maxTicks;
  const step = TICK_STEPS.find((s) => s >= idealStep) ?? TICK_STEPS[TICK_STEPS.length - 1]!;

  const ticks: Tick[] = [];
  // Loop over whole multiples of the step (not `year += step`) to avoid
  // floating-point drift. `+ 0` turns -0 into 0.
  for (let i = Math.ceil(start / step); i * step <= end; i++) {
    const year = i * step + 0;
    ticks.push({ year, label: formatYear(year) });
  }
  return ticks;
}
