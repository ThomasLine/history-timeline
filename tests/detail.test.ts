import { describe, expect, it } from 'vitest';
import { filterByDetail, minSignificance, overlapsRange } from '../src/timeline/detail.ts';
import { makeEvent } from './helpers.ts';

describe('minSignificance', () => {
  it.each([
    [5430, 5],
    [2001, 5],
    [2000, 4],
    [501, 4],
    [500, 3],
    [101, 3],
    [100, 2],
    [21, 2],
    [20, 1],
    [2, 1],
  ])('%i years visible → significance %i or more', (span, expected) => {
    expect(minSignificance(span)).toBe(expected);
  });
});

describe('overlapsRange', () => {
  const range = { start: 1000, end: 1100 };

  it('includes a point inside the range', () => {
    expect(overlapsRange(makeEvent({ id: 'a', start: 1050 }), range)).toBe(true);
  });

  it('excludes a point outside the range', () => {
    expect(overlapsRange(makeEvent({ id: 'a', start: 1200 }), range)).toBe(false);
  });

  it('includes a period that starts before and ends after the range', () => {
    expect(overlapsRange(makeEvent({ id: 'a', start: 900, end: 1300 }), range)).toBe(true);
  });

  it('includes a period that only overlaps one edge', () => {
    expect(overlapsRange(makeEvent({ id: 'a', start: 900, end: 1001 }), range)).toBe(true);
  });

  it('excludes a period that ends before the range', () => {
    expect(overlapsRange(makeEvent({ id: 'a', start: 800, end: 900 }), range)).toBe(false);
  });
});

describe('filterByDetail', () => {
  const events = [
    makeEvent({ id: 'big', start: 1500, significance: 5 }),
    makeEvent({ id: 'medium', start: 1500, significance: 3 }),
    makeEvent({ id: 'small', start: 1500, significance: 1 }),
    makeEvent({ id: 'far-away', start: -2000, significance: 5 }),
  ];
  const ids = (start: number, end: number) =>
    filterByDetail(events, { start, end }).map((e) => e.id);

  it('shows only the most significant events when zoomed far out', () => {
    expect(ids(-3000, 2000)).toEqual(['big', 'far-away']);
  });

  it('shows more detail when zoomed in', () => {
    expect(ids(1400, 1600)).toEqual(['big', 'medium']);
    expect(ids(1495, 1505)).toEqual(['big', 'medium', 'small']);
  });

  it('drops events outside the visible range', () => {
    expect(ids(1400, 1600)).not.toContain('far-away');
  });

  it('keeps events just outside the edge (2% margin)', () => {
    // Range 1000–1490 is 490 years wide; 2% margin reaches 1499.8, so 1500 is just out…
    expect(ids(1000, 1490)).toEqual([]);
    // …but range 1010–1499 reaches 1508.8, so 1500 is in.
    expect(ids(1010, 1499)).toEqual(['big', 'medium']);
  });
});
