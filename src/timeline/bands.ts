import { comparePriority, type MeasureLabel } from './layout.ts';
import type { TimelineEvent } from './types.ts';

export interface BandLayoutOptions {
  /** Screen width in pixels. */
  width: number;
  /** How many band rows fit below the axis. */
  rows: number;
  /** Space between the band edge and its label text. */
  labelPadding: number;
  /** Minimum free space between two bands (or band and label) in the same row. */
  gap: number;
  /** Bands narrower than this are widened around their centre, so short events stay visible. */
  minWidth: number;
}

export const DEFAULT_BAND_LAYOUT: Omit<BandLayoutOptions, 'width' | 'rows'> = {
  labelPadding: 8,
  gap: 4,
  minWidth: 4,
};

export type BandLabel = 'inside' | 'outside' | 'none';

export interface PlacedBand {
  event: TimelineEvent;
  /** Left and right edge of the band on screen, clipped to just outside the screen. */
  x1: number;
  x2: number;
  /** 0 = the row closest to the axis. */
  row: number;
  /** Where the title goes: inside the band, just after it, or nowhere. */
  label: BandLabel;
  /** x where the label text starts (only meaningful when label isn't 'none'). */
  labelX: number;
}

/**
 * Place periods as bands in rows below the axis. Same idea as layoutLabels
 * for points: most important first, each in the first row where it fits,
 * hidden if no row has room.
 *
 * The label goes inside the band if it fits there, otherwise right after the
 * band if that space is free and on screen, otherwise the band has no label
 * (it's still drawn, clickable, and shows its title on hover).
 */
export function layoutBands(
  events: TimelineEvent[],
  x: (year: number) => number,
  measure: MeasureLabel,
  options: BandLayoutOptions,
): PlacedBand[] {
  const { width, rows, labelPadding, gap, minWidth } = options;
  const taken: [number, number][][] = Array.from({ length: rows }, () => []);
  const isFree = (row: number, left: number, right: number) =>
    taken[row]!.every(([a, b]) => right + gap <= a || left - gap >= b);
  const placed: PlacedBand[] = [];

  for (const event of [...events].sort(comparePriority)) {
    let x1 = x(event.start);
    let x2 = x(event.end ?? event.start);
    if (x2 - x1 < minWidth) {
      const centre = (x1 + x2) / 2;
      x1 = centre - minWidth / 2;
      x2 = centre + minWidth / 2;
    }
    // Clip to the screen (with a little overhang, so cut-off bands don't show a rounded end).
    x1 = Math.max(x1, -4);
    x2 = Math.min(x2, width + 4);
    if (x2 <= 0 || x1 >= width) continue;

    const labelWidth = measure(event) + 2 * labelPadding;
    const visibleLeft = Math.max(x1, 0);
    const visibleRight = Math.min(x2, width);

    // Try the options in order of preference; the first that fits in some row wins.
    // `left`/`right` is the space the band plus its label takes up in the row.
    const attempts: { label: BandLabel; left: number; right: number; labelX: number }[] = [];
    if (visibleRight - visibleLeft >= labelWidth) {
      attempts.push({ label: 'inside', left: x1, right: x2, labelX: visibleLeft + labelPadding });
    } else {
      // Label after the band, or before it near the right edge of the screen.
      if (x2 + labelWidth <= width) {
        attempts.push({
          label: 'outside',
          left: x1,
          right: x2 + labelWidth,
          labelX: x2 + labelPadding / 2,
        });
      }
      if (x1 - labelWidth >= 0) {
        attempts.push({
          label: 'outside',
          left: x1 - labelWidth,
          right: x2,
          labelX: x1 - labelWidth + labelPadding / 2,
        });
      }
    }
    attempts.push({ label: 'none', left: x1, right: x2, labelX: x2 });

    for (const attempt of attempts) {
      const row = taken.findIndex((_, r) => isFree(r, attempt.left, attempt.right));
      if (row === -1) continue;
      taken[row]!.push([attempt.left, attempt.right]);
      placed.push({ event, x1, x2, row, label: attempt.label, labelX: attempt.labelX });
      break;
    }
  }

  return placed;
}
