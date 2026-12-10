import type { TimelineEvent } from './types.ts';

/** Measures a label's text width in pixels. Injected so this module stays pure and testable. */
export type MeasureLabel = (event: TimelineEvent) => number;

export interface LabelLayoutOptions {
  /** Screen width in pixels. */
  width: number;
  /** How many label rows fit above the axis. */
  rows: number;
  /** Space between the stem and the start of the label text. */
  textOffset: number;
  /** Minimum free space between two labels in the same row. */
  gap: number;
  /** Labels are pushed this far in from the screen edges. */
  edgePadding: number;
}

export const DEFAULT_LAYOUT: Omit<LabelLayoutOptions, 'width' | 'rows'> = {
  textOffset: 6,
  gap: 8,
  edgePadding: 4,
};

export interface PlacedLabel {
  event: TimelineEvent;
  /** x of the event itself (dot and stem). */
  x: number;
  /** x where the label text starts. Usually x + textOffset, but pushed in at the edges. */
  labelX: number;
  labelWidth: number;
  /** 0 = the row closest to the axis. */
  row: number;
}

/**
 * Which event wins when two labels collide (docs/DESIGN.md §4):
 * higher significance, then the longer-lasting one, then the earlier one.
 * The id is a last resort so the order is always the same.
 */
export function comparePriority(a: TimelineEvent, b: TimelineEvent): number {
  const duration = (e: TimelineEvent) => (e.end ?? e.start) - e.start;
  return (
    b.significance - a.significance ||
    duration(b) - duration(a) ||
    a.start - b.start ||
    a.id.localeCompare(b.id)
  );
}

/**
 * Step 2 of level of detail: the collision rule.
 *
 * Events are placed one by one, most important first. Each label goes into the
 * lowest row where it doesn't overlap a label already there. If every row is
 * taken at that spot, the event is hidden. Zooming in spreads events apart, so
 * hidden ones reappear when there is room.
 *
 * @param x maps a decimal year to a pixel position on screen.
 * @returns the labels that fit. Events that didn't fit are left out.
 */
export function layoutLabels(
  events: TimelineEvent[],
  x: (year: number) => number,
  measure: MeasureLabel,
  options: LabelLayoutOptions,
): PlacedLabel[] {
  const { width, rows, textOffset, gap, edgePadding } = options;
  // For each row, the [left, right] pixel spans already taken.
  const taken: [number, number][][] = Array.from({ length: rows }, () => []);
  const placed: PlacedLabel[] = [];

  for (const event of [...events].sort(comparePriority)) {
    const ex = x(event.start);
    const labelWidth = measure(event);

    // Start the label just right of its stem, but keep it on screen.
    const maxLabelX = Math.max(edgePadding, width - edgePadding - labelWidth);
    const labelX = Math.min(Math.max(ex + textOffset, edgePadding), maxLabelX);
    const left = labelX - gap;
    const right = labelX + labelWidth + gap;

    const row = taken.findIndex((spans) => spans.every(([a, b]) => right <= a || left >= b));
    if (row === -1) continue; // No room in any row: hidden at this zoom level.

    taken[row]!.push([labelX, labelX + labelWidth]);
    placed.push({ event, x: ex, labelX, labelWidth, row });
  }

  return placed;
}
