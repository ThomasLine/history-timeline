import type { Significance, TimelineEvent } from './types.ts';

/** The visible part of the timeline, in decimal years. */
export interface TimeRange {
  start: number;
  end: number;
}

/**
 * The lowest significance worth showing when `span` years are visible.
 * See the table in docs/DESIGN.md §4. Each boundary belongs to the wider
 * level: exactly 2000 years visible still needs significance 4, not 5.
 */
export function minSignificance(span: number): Significance {
  if (span > 2000) return 5;
  if (span > 500) return 4;
  if (span > 100) return 3;
  if (span > 20) return 2;
  return 1;
}

/** True if the event (a point, or a period from start to end) touches the range. */
export function overlapsRange(event: TimelineEvent, range: TimeRange): boolean {
  const eventEnd = event.end ?? event.start;
  return eventEnd >= range.start && event.start <= range.end;
}

/**
 * Step 1 of level of detail: keep events that are in view (plus a small
 * margin, so labels don't pop in at the very edge) and important enough
 * for the current zoom level.
 */
export function filterByDetail(events: TimelineEvent[], range: TimeRange): TimelineEvent[] {
  const span = range.end - range.start;
  const margin = span * 0.02;
  const padded = { start: range.start - margin, end: range.end + margin };
  const min = minSignificance(span);
  return events.filter((e) => e.significance >= min && overlapsRange(e, padded));
}
