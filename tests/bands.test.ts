import { describe, expect, it } from 'vitest';
import { layoutBands, type BandLayoutOptions } from '../src/timeline/bands.ts';
import type { Significance, TimelineEvent } from '../src/timeline/types.ts';
import { makeEvent } from './helpers.ts';

// Fake measurement: 10 px per character. Fake scale: 1 year = 1 pixel.
const measure = (e: TimelineEvent) => e.title.length * 10;
const x = (year: number) => year;
const options: BandLayoutOptions = { width: 1000, rows: 2, labelPadding: 0, gap: 0, minWidth: 0 };

// Titles are 5 characters, so every label is 50 px wide.
const period = (id: string, start: number, end: number, significance: Significance = 3) =>
  makeEvent({ id, title: id.padEnd(5, '.'), start, end, significance });

const layout = (events: TimelineEvent[], opts: Partial<BandLayoutOptions> = {}) =>
  layoutBands(events, x, measure, { ...options, ...opts });
const summary = (events: TimelineEvent[], opts: Partial<BandLayoutOptions> = {}) =>
  Object.fromEntries(layout(events, opts).map((b) => [b.event.id, `${b.row}:${b.label}`]));

describe('layoutBands', () => {
  it('puts periods that do not overlap in the same row', () => {
    expect(summary([period('a', 0, 100), period('b', 200, 300)])).toEqual({
      a: '0:inside',
      b: '0:inside',
    });
  });

  it('moves an overlapping period to the next row', () => {
    expect(summary([period('a', 0, 100), period('b', 50, 150)])).toEqual({
      a: '0:inside',
      b: '1:inside',
    });
  });

  it('places the most significant period first, then the longest', () => {
    const events = [
      period('short', 0, 100, 3),
      period('long', 0, 300, 3),
      period('major', 0, 60, 5),
    ];
    expect(summary(events, { rows: 2 })).toEqual({ major: '0:inside', long: '1:inside' });
  });

  it('puts the label after the band when it does not fit inside', () => {
    // 20 px band, 50 px label: label goes to the right, reserving space up to x = 70.
    expect(summary([period('a', 0, 20)])).toEqual({ a: '0:outside' });
    // A band starting at 60 would collide with that label, so it moves to row 1.
    expect(summary([period('a', 0, 20), period('b', 60, 200, 1)])).toEqual({
      a: '0:outside',
      b: '1:inside',
    });
  });

  it('drops the label when there is no room for it anywhere', () => {
    // Row 0 has a band from 25 px; one row only, so 'a' can only fit without a label.
    expect(summary([period('blocker', 25, 400, 5), period('a', 0, 20)], { rows: 1 })).toEqual({
      blocker: '0:inside',
      a: '0:none',
    });
  });

  it('puts the label before the band when it would run off the right edge', () => {
    const [band] = layout([period('a', 980, 995)]);
    expect(band!.label).toBe('outside');
    expect(band!.labelX).toBe(930); // 50 px label ending where the band starts
  });

  it('drops the label when neither side has room', () => {
    // A 50 px screen: the 50 px label fits neither after the band (20 + 50 > 50)
    // nor before it (10 − 50 < 0), and the 10 px band is too narrow to hold it.
    expect(summary([period('a', 10, 20)], { width: 50 })).toEqual({ a: '0:none' });
  });

  it('hides a period when every row is full', () => {
    expect(
      summary([period('a', 0, 100, 5), period('b', 0, 100, 4), period('c', 0, 100, 3)]),
    ).toEqual({ a: '0:inside', b: '1:inside' });
  });

  it('clips bands to the screen and keeps the label visible', () => {
    const [band] = layout([period('a', -500, 300)]);
    expect(band!.x1).toBe(-4);
    expect(band!.labelX).toBe(0);
  });

  it('skips periods entirely off screen', () => {
    expect(layout([period('a', -500, -100), period('b', 1100, 1200)])).toEqual([]);
  });

  it('widens very short periods so they stay visible', () => {
    const [band] = layout([period('a', 500, 501)], { minWidth: 4 });
    expect(band!.x2 - band!.x1).toBe(4);
    expect((band!.x1 + band!.x2) / 2).toBe(500.5);
  });

  it('gives the same result whatever the input order', () => {
    const events = [period('a', 0, 100, 2), period('b', 50, 300, 4), period('c', 80, 90, 3)];
    expect(summary([...events].reverse())).toEqual(summary(events));
  });
});
