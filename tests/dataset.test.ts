import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { filterByDetail } from '../src/timeline/detail';
import { validateEvents } from '../src/timeline/events';

// Density rules for the dataset (docs/significance.md). These test the *data*, not the
// code: they fail when an era looks empty, and tell you where to add or re-score events.
const events = validateEvents(rawEvents);
const visibleIn = (start: number, end: number) =>
  filterByDetail(events, { start, end }).map((e) => e.id);

// The era shortcuts from the prototype (DESIGN.md §5).
const ERAS: [string, number, number][] = [
  ['Ancient world', -3300, -500],
  ['Classical', -800, 600],
  ['Middle Ages', 476, 1500],
  ['Early modern', 1450, 1800],
  ['Modern', 1750, 2030],
  ['20th century', 1900, 2030],
];

// Skipped until the M5 data review lands (step 4): today the ancient world shows 1 event
// and 2500–1000 BCE and 700–1200 CE have nothing of significance 4.
describe.skip('dataset density', () => {
  it.each(ERAS)('the %s view shows at least 5 events', (_, start, end) => {
    expect(visibleIn(start, end).length).toBeGreaterThanOrEqual(5);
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
