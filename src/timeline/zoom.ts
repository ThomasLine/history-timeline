import type { TimeRange } from './detail.ts';
import { MIN_SPAN, TIME_MAX, TIME_MIN } from './scale.ts';
import type { Significance, TimelineEvent } from './types.ts';

/**
 * How many years to show around a point event for "Zoom to this". Each span is
 * narrow enough that the event passes the level-of-detail filter (DESIGN.md §4):
 * e.g. significance 3 needs ≤ 500 years, so 100 years leaves room for context.
 */
const ZOOM_SPAN: Record<Significance, number> = { 5: 400, 4: 200, 3: 100, 2: 40, 1: 10 };

/** The widest view in which an event of each significance still passes the filter. */
const MAX_VISIBLE_SPAN: Record<Significance, number> = {
  5: TIME_MAX - TIME_MIN,
  4: 2000,
  3: 500,
  2: 100,
  1: 20,
};

/**
 * The time range to show for an event, kept inside the timeline.
 *
 * Points: a fixed span by significance, centred on the event.
 * Periods: the whole period plus 15% on each side, but never wider than the
 * level-of-detail filter allows for its significance. A long, minor period
 * (the Han dynasty: 422 years, significance 3) is then shown in part rather
 * than not at all.
 */
export function zoomRangeFor(event: TimelineEvent): TimeRange {
  let span: number;
  let centre: number;
  if (event.end === null) {
    span = ZOOM_SPAN[event.significance];
    centre = event.start;
  } else {
    const duration = event.end - event.start;
    span = Math.min(duration * 1.3, MAX_VISIBLE_SPAN[event.significance]);
    span = Math.max(span, MIN_SPAN);
    centre = (event.start + event.end) / 2;
  }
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
