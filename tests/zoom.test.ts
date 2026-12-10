import { describe, expect, it } from 'vitest';
import { scaleLinear } from 'd3-scale';
import { zoomIdentity } from 'd3-zoom';
import rawEvents from '../data/events.json';
import { filterByDetail } from '../src/timeline/detail.ts';
import { validateEvents } from '../src/timeline/events.ts';
import { MIN_SPAN, TIME_MAX, TIME_MIN } from '../src/timeline/scale.ts';
import {
  easeInOut,
  interpolateRange,
  rangeForKey,
  transformForRange,
  zoomRangeFor,
} from '../src/timeline/zoom.ts';
import { makeEvent } from './helpers.ts';

describe('rangeForKey', () => {
  const view = { start: 1000, end: 1400 };

  it('zooms in and out by a factor 2 around the centre', () => {
    expect(rangeForKey('+', view)).toEqual({ start: 1100, end: 1300 });
    expect(rangeForKey('=', view)).toEqual({ start: 1100, end: 1300 });
    expect(rangeForKey('-', view)).toEqual({ start: 800, end: 1600 });
  });

  it('pans a fifth of the view', () => {
    expect(rangeForKey('ArrowLeft', view)).toEqual({ start: 920, end: 1320 });
    expect(rangeForKey('ArrowRight', view)).toEqual({ start: 1080, end: 1480 });
  });

  it('shows everything on 0', () => {
    expect(rangeForKey('0', view)).toEqual({ start: TIME_MIN, end: TIME_MAX });
  });

  it('respects the limits: no narrower than MIN_SPAN, no further than the ends', () => {
    expect(rangeForKey('+', { start: 1000, end: 1003 })).toEqual({
      start: 1001.5 - MIN_SPAN / 2,
      end: 1001.5 + MIN_SPAN / 2,
    });
    expect(rangeForKey('ArrowRight', { start: 1930, end: TIME_MAX })?.end).toBe(TIME_MAX);
    expect(rangeForKey('-', { start: TIME_MIN, end: TIME_MAX })).toEqual({
      start: TIME_MIN,
      end: TIME_MAX,
    });
  });

  it('ignores other keys', () => {
    expect(rangeForKey('a', view)).toBeNull();
    expect(rangeForKey('Enter', view)).toBeNull();
  });
});

describe('easeInOut', () => {
  it('starts at 0, ends at 1 and passes the middle at 0.5', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.1)).toBeLessThan(0.1); // slow start
    expect(easeInOut(0.9)).toBeGreaterThan(0.9); // slow end
  });
});

describe('interpolateRange', () => {
  const all = { start: -3000, end: 2000 };
  const narrow = { start: 1450, end: 1500 };

  it('starts at `from` and ends at `to`', () => {
    expect(interpolateRange(all, narrow, 0)).toEqual(all);
    expect(interpolateRange(all, narrow, 1)).toEqual(narrow);
  });

  it('changes the width on a log scale: halfway from 5000 to 50 years is 500', () => {
    const mid = interpolateRange(all, narrow, 0.5);
    expect(mid.end - mid.start).toBeCloseTo(500);
  });

  it('moves the centre in a straight line', () => {
    const mid = interpolateRange(all, narrow, 0.5);
    expect((mid.start + mid.end) / 2).toBeCloseTo((-500 + 1475) / 2);
  });
});

describe('zoomRangeFor', () => {
  it('centres the range on a point event', () => {
    const range = zoomRangeFor(makeEvent({ id: 'a', start: 1500, significance: 3 }));
    expect(range).toEqual({ start: 1450, end: 1550 });
  });

  it('centres the range on the middle of a period', () => {
    const range = zoomRangeFor(makeEvent({ id: 'a', start: 1900, end: 1950, significance: 3 }));
    expect((range.start + range.end) / 2).toBe(1925);
  });

  it('shows a whole period with some space around it', () => {
    const range = zoomRangeFor(makeEvent({ id: 'a', start: 1900, end: 2000, significance: 4 }));
    expect(range.start).toBeCloseTo(1885);
    expect(range.end).toBeCloseTo(2015);
  });

  it('caps a long, minor period at the widest span its significance allows', () => {
    // 422 years × 1.3 would be 549 years, but significance 3 is only shown up to 500.
    const range = zoomRangeFor(makeEvent({ id: 'han', start: -202, end: 220, significance: 3 }));
    expect(range.end - range.start).toBe(500);
  });

  it('leaves every event in the dataset visible after zooming to it', () => {
    for (const event of validateEvents(rawEvents)) {
      expect(filterByDetail([event], zoomRangeFor(event)), event.id).toEqual([event]);
    }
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
