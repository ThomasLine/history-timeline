import { describe, expect, it } from 'vitest';
import { scaleLinear } from 'd3-scale';
import { zoomIdentity } from 'd3-zoom';
import { filterByDetail } from '../src/timeline/detail';
import { TIME_MAX, TIME_MIN } from '../src/timeline/scale';
import { transformForRange, zoomRangeFor } from '../src/timeline/zoom';
import { makeEvent } from './helpers';

describe('zoomRangeFor', () => {
  it('centres the range on a point event', () => {
    const range = zoomRangeFor(makeEvent({ id: 'a', start: 1500, significance: 3 }));
    expect(range).toEqual({ start: 1450, end: 1550 });
  });

  it('centres the range on the middle of a period', () => {
    const range = zoomRangeFor(makeEvent({ id: 'a', start: 1900, end: 1950, significance: 3 }));
    expect((range.start + range.end) / 2).toBe(1925);
  });

  it('keeps the range inside the timeline', () => {
    const early = zoomRangeFor(makeEvent({ id: 'a', start: -3390, significance: 5 }));
    expect(early.start).toBe(TIME_MIN);
    const late = zoomRangeFor(makeEvent({ id: 'b', start: 2025, significance: 5 }));
    expect(late.end).toBe(TIME_MAX);
  });

  it.each([1, 2, 3, 4, 5] as const)(
    'leaves a significance-%i event visible after zooming',
    (significance) => {
      const event = makeEvent({ id: 'a', start: 1000, significance });
      expect(filterByDetail([event], zoomRangeFor(event))).toEqual([event]);
    },
  );
});

describe('transformForRange', () => {
  const width = 1000;

  it('gives the identity transform for the whole timeline', () => {
    const t = transformForRange({ start: TIME_MIN, end: TIME_MAX }, width);
    expect(t.k).toBe(1);
    expect(t.x).toBeCloseTo(0);
  });

  it('makes d3-zoom show exactly the requested range', () => {
    const range = { start: 1400, end: 1600 };
    const { k, x } = transformForRange(range, width);
    const base = scaleLinear().domain([TIME_MIN, TIME_MAX]).range([0, width]);
    const [start, end] = zoomIdentity.translate(x, 0).scale(k).rescaleX(base).domain();
    expect(start).toBeCloseTo(1400);
    expect(end).toBeCloseTo(1600);
  });
});
