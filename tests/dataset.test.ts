import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { filterByDetail } from '../src/timeline/detail.ts';
import { validateEvents } from '../src/timeline/events.ts';

// Density rules for the dataset (docs/significance.md). These test the *data*, not the
// code: they fail when an era looks empty, and tell you where to add or re-score events.
const events = validateEvents(rawEvents);
const visibleIn = (start: number, end: number) =>
  filterByDetail(events, { start, end }).map((e) => e.id);

// The era shortcuts from the prototype (DESIGN.md §5), with the minimum number of events
// each should show. The ancient world spans 2,800 years, so only significance 5 passes the
// filter there. The owner decided (M5, decision 0006) that a sparser start of the timeline
// is fine, so that view only needs one event.
const ERAS: [string, number, number, number][] = [
  ['Ancient world', -3300, -500, 1],
  ['Classical', -800, 600, 5],
  ['Middle Ages', 476, 1500, 5],
  ['Early modern', 1450, 1800, 5],
  ['Modern', 1750, 2030, 5],
  ['20th century', 1900, 2030, 5],
];

describe('dataset density', () => {
  it.each(ERAS)('the %s view shows at least %i events', (_, start, end, min) => {
    expect(visibleIn(start, end).length).toBeGreaterThanOrEqual(min);
  });

  // Raised from 25 to 35 in M6: the Modern view (30 events, mostly periods in their own
  // band rows) was checked in the browser and still reads well. Above ~35 the label rows
  // start hiding events, so re-score before raising this again.
  it('never crowds an era view with more than 35 events', () => {
    for (const [name, start, end] of ERAS) {
      expect(visibleIn(start, end).length, name).toBeLessThanOrEqual(35);
    }
  });

  it('has an event of significance 4+ in every 500-year window after 3000 BCE', () => {
    const empty: string[] = [];
    for (let start = -3000; start + 500 <= 2030; start += 100) {
      const end = start + 500;
      const found = events.some(
        (e) => e.significance >= 4 && (e.end ?? e.start) >= start && e.start <= end,
      );
      if (!found) empty.push(`${start}..${end}`);
    }
    expect(empty).toEqual([]);
  });
});
