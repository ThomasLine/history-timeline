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
  return centredRange(centre, span);
}

/**
 * A range `span` years wide around `centre`, shifted back inside the timeline if it
 * would stick out at either end (and cut to the timeline if it is wider than all of it).
 */
export function centredRange(centre: number, span: number): TimeRange {
  const width = Math.min(span, TIME_MAX - TIME_MIN);
  const start = Math.min(Math.max(centre - width / 2, TIME_MIN), TIME_MAX - width);
  return { start, end: start + width };
}

/** How far one key press moves: zoom by a factor 2, pan a fifth of the view. */
const KEY_ZOOM = 2;
const KEY_PAN = 0.2;

/**
 * The view after a keyboard shortcut (DESIGN.md §5), or null if the key isn't one.
 * + / − zoom around the centre, ← / → pan, 0 shows all of history.
 * `=` counts as + because on many keyboards + needs Shift.
 */
export function rangeForKey(key: string, range: TimeRange): TimeRange | null {
  const span = range.end - range.start;
  const centre = (range.start + range.end) / 2;
  switch (key) {
    case '+':
    case '=':
      return centredRange(centre, Math.max(span / KEY_ZOOM, MIN_SPAN));
    case '-':
      return centredRange(centre, span * KEY_ZOOM);
    case 'ArrowLeft':
      return centredRange(centre - span * KEY_PAN, span);
    case 'ArrowRight':
      return centredRange(centre + span * KEY_PAN, span);
    case '0':
      return { start: TIME_MIN, end: TIME_MAX };
    default:
      return null;
  }
}

/** Slow start, fast middle, slow end: t in 0..1 → 0..1. */
export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
}

/**
 * The range to show at step `t` (0..1) of an animated move from `from` to `to`.
 *
 * The centre moves in a straight line, but the *width* changes on a log scale: going
 * from 5,000 to 500 years takes as long as from 500 to 50. With a straight line the
 * zoom would rush through the wide views and crawl at the end, where you look closest.
 */
export function interpolateRange(from: TimeRange, to: TimeRange, t: number): TimeRange {
  // exp(log(x)) is not always exactly x, so return the ends as they are: the animation
  // then lands precisely on the target.
  if (t <= 0) return { ...from };
  if (t >= 1) return { ...to };
  const fromSpan = from.end - from.start;
  const toSpan = to.end - to.start;
  const span = Math.exp(Math.log(fromSpan) + (Math.log(toSpan) - Math.log(fromSpan)) * t);
  const fromCentre = (from.start + from.end) / 2;
  const centre = fromCentre + ((to.start + to.end) / 2 - fromCentre) * t;
  return { start: centre - span / 2, end: centre + span / 2 };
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
