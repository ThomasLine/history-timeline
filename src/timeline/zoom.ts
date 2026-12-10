import type { TimeRange } from './detail';
import { TIME_MAX, TIME_MIN } from './scale';
import type { Significance, TimelineEvent } from './types';

/**
 * How many years to show around an event for "Zoom to this". Each span is
 * narrow enough that the event passes the level-of-detail filter (DESIGN.md §4):
 * e.g. significance 3 needs ≤ 500 years, so 100 years leaves room for context.
 */
const ZOOM_SPAN: Record<Significance, number> = { 5: 400, 4: 200, 3: 100, 2: 40, 1: 10 };

/** The time range to show for an event, centred on it and kept inside the timeline. */
export function zoomRangeFor(event: TimelineEvent): TimeRange {
  const span = ZOOM_SPAN[event.significance];
  const centre = event.end === null ? event.start : (event.start + event.end) / 2;
  // Shift the window back inside the timeline if it would stick out at either end.
  const start = Math.min(Math.max(centre - span / 2, TIME_MIN), TIME_MAX - span);
  return { start, end: start + span };
}

/**
 * The d3-zoom transform (zoom factor k, pan offset x) that shows `range`
 * on a screen `width` pixels wide.
 *
 * With k = 1 the full timeline fills the width. Showing a range that is
 * 1/k as wide means zooming by k, then shifting left so `range.start` lands at x = 0.
 */
export function transformForRange(range: TimeRange, width: number): { k: number; x: number } {
  const fullSpan = TIME_MAX - TIME_MIN;
  const k = fullSpan / (range.end - range.start);
  const x = -((range.start - TIME_MIN) / fullSpan) * width * k;
  return { k, x };
}
