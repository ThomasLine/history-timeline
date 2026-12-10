import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { validateEvents } from '../src/timeline/events.ts';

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

  it('rejects a title that is too long for a label', () => {
    expect(() => validateEvents([{ ...valid, title: 'x'.repeat(41) }])).toThrow('title is longer');
  });

  it('rejects a summary longer than two sentences should be', () => {
    expect(() => validateEvents([{ ...valid, summary: 'x'.repeat(201) }])).toThrow(
      'summary is longer',
    );
  });

  it('rejects a source without https', () => {
    const sources = [{ name: 'Example', url: 'http://example.org' }];
    expect(() => validateEvents([{ ...valid, sources }])).toThrow('https');
  });

  it('rejects a Wikipedia source that points at another article than `wikipedia`', () => {
    const event = { ...valid, wikipedia: 'Magna_Carta', wikidata: 'Q12' };
    expect(() => validateEvents([event])).toThrow('does not match');
  });

  it('accepts an encoded Wikipedia url for the same article', () => {
    const event = {
      ...valid,
      wikipedia: "Qin's_wars_of_unification",
      wikidata: 'Q1',
      sources: [
        { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Qin%27s_wars_of_unification' },
      ],
    };
    expect(validateEvents([event])).toHaveLength(1);
  });

  it('requires a Wikidata id when the event has a Wikipedia article', () => {
    expect(() => validateEvents([{ ...valid, wikipedia: 'Test' }])).toThrow('wikidata is missing');
    expect(validateEvents([{ ...valid, wikipedia: 'Test', wikidata: 'Q1' }])).toHaveLength(1);
  });

  it('rejects a malformed Wikidata id', () => {
    expect(() => validateEvents([{ ...valid, wikidata: '8698' }])).toThrow('wikidata');
    expect(validateEvents([{ ...valid, wikidata: 'Q8698' }])).toHaveLength(1);
  });

  it('requires at least one source', () => {
    expect(() => validateEvents([{ ...valid, sources: [] }])).toThrow('at least one source');
  });
});
