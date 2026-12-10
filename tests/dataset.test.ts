import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { filterByDetail } from '../src/timeline/detail.ts';
import { ERAS } from '../src/timeline/eras.ts';
import { validateEvents } from '../src/timeline/events.ts';

// Density rules for the dataset (docs/significance.md). These test the *data*, not the
// code: they fail when an era looks empty, and tell you where to add or re-score events.
const events = validateEvents(rawEvents);
const visibleIn = (start: number, end: number) =>
  filterByDetail(events, { start, end }).map((e) => e.id);

// The era shortcuts (src/timeline/eras.ts), without "All", and the minimum number of
// events each should show. The ancient world spans 2,800 years, so only significance 5
// passes the filter there. The owner decided (M5, decision 0006) that a sparser start of
// the timeline is fine, so that view only needs one event.
const MIN_EVENTS: Record<string, number> = { 'Ancient world': 1 };
const VIEWS = ERAS.filter((era) => era.name !== 'All').map(
  (era) => [era.name, era.start, era.end, MIN_EVENTS[era.name] ?? 5] as const,
);

describe('dataset density', () => {
  it.each(VIEWS)('the %s view shows at least %i events', (_, start, end, min) => {
    expect(visibleIn(start, end).length).toBeGreaterThanOrEqual(min);
  });

  // Raised from 25 to 35 in M6: the Modern view (30 events, mostly periods in their own
  // band rows) was checked in the browser and still reads well. Above ~35 the label rows
  // start hiding events, so re-score before raising this again.
  it('never crowds an era view with more than 35 events', () => {
    for (const [name, start, end] of VIEWS) {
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
