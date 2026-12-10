import { describe, expect, it } from 'vitest';
import { axisTicks, MAX_ZOOM, MIN_SPAN, TIME_MAX, TIME_MIN } from '../src/timeline/scale.ts';

const years = (start: number, end: number, width: number) =>
  axisTicks(start, end, width).map((t) => t.year);

describe('axisTicks', () => {
  it('shows millennia when all of history is visible', () => {
    expect(years(TIME_MIN, TIME_MAX, 1100)).toEqual([-3000, -2000, -1000, 0, 1000, 2000]);
  });

  it('shows single years when zoomed in to a decade', () => {
    expect(years(1990, 2000, 1100)).toEqual([
      1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000,
    ]);
  });

  it('uses a wider step on a narrow screen', () => {
    // 330 px fits 3 labels, so a century needs 50-year steps.
    expect(years(1800, 1900, 330)).toEqual([1800, 1850, 1900]);
  });

  it('labels BCE years', () => {
    const labels = axisTicks(-500, 500, 1100).map((t) => t.label);
    expect(labels).toContain('500 BCE');
    expect(labels).toContain('0');
    expect(labels).toContain('500');
  });

  it('only returns ticks inside the visible range', () => {
    for (const y of years(-123.4, 456.7, 800)) {
      expect(y).toBeGreaterThanOrEqual(-123.4);
      expect(y).toBeLessThanOrEqual(456.7);
    }
  });

  it('never returns negative zero', () => {
    expect(Object.is(years(-500, 500, 220)[1], -0)).toBe(false);
  });
});

describe('zoom limits', () => {
  it('lets you zoom in until MIN_SPAN years fill the screen', () => {
    expect((TIME_MAX - TIME_MIN) / MAX_ZOOM).toBe(MIN_SPAN);
  });
});
