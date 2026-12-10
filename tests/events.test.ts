import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { validateEvents } from '../src/timeline/events';

const valid = {
  id: 'test',
  title: 'Test event',
  start: -44,
  end: null,
  precision: 'year',
  significance: 3,
  category: 'politics',
  summary: 'Something happened.',
  sources: [{ name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Test' }],
  wikidata: null,
  wikipedia: null,
};

describe('data/events.json', () => {
  it('passes schema validation', () => {
    expect(() => validateEvents(rawEvents)).not.toThrow();
  });

  it('is sorted by start year', () => {
    const starts = validateEvents(rawEvents).map((e) => e.start);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  });
});

describe('validateEvents', () => {
  it('accepts a valid event', () => {
    expect(validateEvents([valid])).toHaveLength(1);
  });

  it('rejects data that is not an array', () => {
    expect(() => validateEvents({})).toThrow('expected an array');
  });

  it('rejects duplicate ids', () => {
    expect(() => validateEvents([valid, valid])).toThrow('duplicate id');
  });

  it('rejects significance outside 1–5', () => {
    expect(() => validateEvents([{ ...valid, significance: 6 }])).toThrow('significance');
  });

  it('rejects an unknown category', () => {
    expect(() => validateEvents([{ ...valid, category: 'sports' }])).toThrow('unknown category');
  });

  it('rejects an end before the start', () => {
    expect(() => validateEvents([{ ...valid, end: -100 }])).toThrow('end is before start');
  });

  it('requires at least one source', () => {
    expect(() => validateEvents([{ ...valid, sources: [] }])).toThrow('at least one source');
  });
});
