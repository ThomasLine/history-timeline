import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { validateEvents } from '../src/timeline/events.ts';
import { normalizeText, searchEvents } from '../src/timeline/search.ts';
import { makeEvent } from './helpers.ts';

const ids = (events: { id: string }[]) => events.map((e) => e.id);

describe('normalizeText', () => {
  it('ignores case, accents, dash types and extra spaces', () => {
    expect(normalizeText('  Wenceslás  ')).toBe('wenceslas');
    expect(normalizeText('East–West Schism')).toBe('east-west schism');
    expect(normalizeText('Fall   of\tRome')).toBe('fall of rome');
  });
});

describe('searchEvents', () => {
  const events = [
    makeEvent({ id: 'civil', title: 'American Civil War', significance: 3, start: 1861 }),
    makeEvent({ id: 'ww2', title: 'Second World War', significance: 5, start: 1939 }),
    makeEvent({ id: 'warsaw', title: 'Warsaw Pact', significance: 2, start: 1955 }),
    makeEvent({ id: 'byz', title: 'Byzantine Empire', summary: 'Lasted after the war.' }),
    makeEvent({ id: 'schism', title: 'East–West Schism', start: 1054 }),
    makeEvent({ id: 'jesus', title: 'Crucifixion of Jesus', start: 30 }),
  ];

  it('returns nothing for an empty query', () => {
    expect(searchEvents(events, '   ')).toEqual([]);
  });

  it('ranks title start, then word start, then summary; ties by significance', () => {
    // "warsaw" starts with "war" → first; then word starts, most significant first;
    // "Byzantine Empire" only has "war" in its summary → last.
    expect(ids(searchEvents(events, 'war'))).toEqual(['warsaw', 'ww2', 'civil', 'byz']);
  });

  it('finds text inside a title', () => {
    expect(ids(searchEvents(events, 'zant'))).toEqual(['byz']);
  });

  it('matches a hyphen typed for a dash, and ignores case', () => {
    expect(ids(searchEvents(events, 'EAST-west'))).toEqual(['schism']);
  });

  it('respects the limit', () => {
    expect(searchEvents(events, 'e', 2)).toHaveLength(2);
  });

  it('finds real events in the dataset', () => {
    const data = validateEvents(rawEvents);
    expect(searchEvents(data, 'magna')[0]?.id).toBe('magna-carta');
    expect(searchEvents(data, 'world war').map((e) => e.id)).toEqual(
      expect.arrayContaining(['world-war-i', 'world-war-ii']),
    );
  });
});
