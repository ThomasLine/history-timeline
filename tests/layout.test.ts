import { describe, expect, it } from 'vitest';
import { comparePriority, layoutLabels, type LabelLayoutOptions } from '../src/timeline/layout.ts';
import type { TimelineEvent } from '../src/timeline/types.ts';
import { makeEvent } from './helpers.ts';

// Fake measurement: 10 px per character. Real text is measured with canvas in the browser.
const measure = (e: TimelineEvent) => e.title.length * 10;
// Fake scale: 1 year = 1 pixel, so positions are easy to reason about.
const x = (year: number) => year;
const options: LabelLayoutOptions = {
  width: 1000,
  rows: 2,
  textOffset: 0,
  gap: 0,
  edgePadding: 0,
};

/** Map each placed event's id to its row, to keep assertions short. */
const rowsOf = (events: TimelineEvent[], opts: Partial<LabelLayoutOptions> = {}) =>
  Object.fromEntries(
    layoutLabels(events, x, measure, { ...options, ...opts }).map((p) => [p.event.id, p.row]),
  );

// Each title is 10 characters, so each label is 100 px wide.
const ev = (
  id: string,
  start: number,
  significance: 1 | 2 | 3 | 4 | 5 = 3,
  end: number | null = null,
) => makeEvent({ id, title: id.padEnd(10, '.'), start, significance, end });

describe('comparePriority', () => {
  const sorted = (events: TimelineEvent[]) => [...events].sort(comparePriority).map((e) => e.id);

  it('puts higher significance first', () => {
    expect(sorted([ev('low', 0, 2), ev('high', 100, 5)])).toEqual(['high', 'low']);
  });

  it('breaks ties by duration, longest first', () => {
    expect(sorted([ev('short', 0, 3, 10), ev('long', 50, 3, 500)])).toEqual(['long', 'short']);
  });

  it('then by start, earliest first', () => {
    expect(sorted([ev('later', 200), ev('earlier', 100)])).toEqual(['earlier', 'later']);
  });
});

describe('layoutLabels', () => {
  it('puts labels that do not overlap in the same row', () => {
    expect(rowsOf([ev('a', 0), ev('b', 200)])).toEqual({ a: 0, b: 0 });
  });

  it('moves an overlapping label up a row', () => {
    expect(rowsOf([ev('a', 0), ev('b', 50)])).toEqual({ a: 0, b: 1 });
  });

  it('hides the least significant label when all rows are full', () => {
    const events = [ev('minor', 0, 1), ev('major', 30, 5), ev('middle', 60, 3)];
    expect(rowsOf(events)).toEqual({ major: 0, middle: 1 });
  });

  it('keeps the earlier event when significance and duration are equal', () => {
    expect(rowsOf([ev('later', 50), ev('earlier', 0)], { rows: 1 })).toEqual({ earlier: 0 });
  });

  it('respects the gap between labels', () => {
    // a covers 0–100, b starts at 105. Fine without a gap, too close with a 10 px gap.
    expect(rowsOf([ev('a', 0), ev('b', 105)], { gap: 0 })).toEqual({ a: 0, b: 0 });
    expect(rowsOf([ev('a', 0), ev('b', 105)], { gap: 10 })).toEqual({ a: 0, b: 1 });
  });

  it('pushes a label in from the right edge', () => {
    const [p] = layoutLabels([ev('edge', 950)], x, measure, { ...options, edgePadding: 4 });
    expect(p!.x).toBe(950);
    expect(p!.labelX + p!.labelWidth).toBe(996);
  });

  it('pushes a label in from the left edge', () => {
    const [p] = layoutLabels([ev('edge', -20)], x, measure, { ...options, edgePadding: 4 });
    expect(p!.labelX).toBe(4);
  });

  it('places the label text after the stem', () => {
    const [p] = layoutLabels([ev('a', 300)], x, measure, { ...options, textOffset: 6 });
    expect(p!.labelX).toBe(306);
  });

  it('gives the same result whatever the input order', () => {
    const events = [ev('a', 0, 2), ev('b', 40, 4), ev('c', 80, 3), ev('d', 120, 4)];
    const reversed = [...events].reverse();
    expect(rowsOf(reversed)).toEqual(rowsOf(events));
  });

  it('places nothing when there are no rows', () => {
    expect(rowsOf([ev('a', 0)], { rows: 0 })).toEqual({});
  });
});
