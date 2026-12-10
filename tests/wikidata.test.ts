import { describe, expect, it, vi } from 'vitest';
import {
  chunk,
  countWikipedias,
  createWikidataClient,
  parseTitleLookup,
  parseWikidataTime,
} from '../src/api/wikidata.ts';
import { decimalYearToDate, formatYear } from '../src/timeline/format.ts';

describe('parseWikidataTime', () => {
  // These time values were copied from live Wikidata entities in M6.
  it('reads a BCE day: Wikidata has no year 0, like our convention', () => {
    const caesar = parseWikidataTime({ time: '-0044-03-15T00:00:00Z', precision: 11 });
    expect(caesar).toEqual({ start: -43.799, precision: 'day' });
    expect(decimalYearToDate(caesar!.start)).toEqual({ year: -44, month: 3, day: 15 });
  });

  it('matches the hand-entered date of the Battle of Marathon', () => {
    const marathon = parseWikidataTime({ time: '-0490-09-12T00:00:00Z', precision: 11 });
    expect(formatYear(marathon!.start)).toBe('490 BCE');
  });

  it('reads a CE day', () => {
    const ww2 = parseWikidataTime({ time: '+1939-09-01T00:00:00Z', precision: 11 });
    expect(decimalYearToDate(ww2!.start)).toEqual({ year: 1939, month: 9, day: 1 });
  });

  it('uses the plain year when the precision is a year, ignoring the 00 month and day', () => {
    expect(parseWikidataTime({ time: '+1075-00-00T00:00:00Z', precision: 9 })).toEqual({
      start: 1075,
      precision: 'year',
    });
  });

  it('places a month-precision date in the middle of the month', () => {
    const value = parseWikidataTime({ time: '+1917-11-00T00:00:00Z', precision: 10 });
    expect(value?.precision).toBe('month');
    expect(decimalYearToDate(value!.start)).toEqual({ year: 1917, month: 11, day: 15 });
  });

  it('keeps decades and centuries as years', () => {
    expect(parseWikidataTime({ time: '+1960-00-00T00:00:00Z', precision: 8 })?.precision).toBe(
      'decade',
    );
    expect(parseWikidataTime({ time: '-1600-00-00T00:00:00Z', precision: 7 })).toEqual({
      start: -1600,
      precision: 'century',
    });
  });

  it('skips dates that are too vague or malformed', () => {
    expect(parseWikidataTime({ time: '-3000-00-00T00:00:00Z', precision: 6 })).toBeNull();
    expect(parseWikidataTime({ time: 'yesterday', precision: 11 })).toBeNull();
    expect(parseWikidataTime({ time: '+0000-00-00T00:00:00Z', precision: 9 })).toBeNull();
  });
});

describe('parseTitleLookup', () => {
  // Shaped like Wikipedia's answer to action=query&prop=pageprops&redirects=1.
  const response = {
    query: {
      normalized: [
        { from: 'Battle_of_Marathon', to: 'Battle of Marathon' },
        { from: 'Old_name', to: 'Old name' },
        { from: 'No_such_page', to: 'No such page' },
      ],
      redirects: [{ from: 'Old name', to: 'New name' }],
      pages: [
        { title: 'Battle of Marathon', pageprops: { wikibase_item: 'Q31900' } },
        { title: 'New name', pageprops: { wikibase_item: 'Q1' } },
        { title: 'No such page', missing: true },
      ],
    },
  };
  const [marathon, renamed, missing] = parseTitleLookup(
    ['Battle_of_Marathon', 'Old_name', 'No_such_page'],
    response,
  );

  it('follows normalisation back to the title we asked for', () => {
    expect(marathon).toEqual({
      requested: 'Battle_of_Marathon',
      current: 'Battle_of_Marathon',
      wikidata: 'Q31900',
      missing: false,
      redirected: false,
    });
  });

  it('reports a redirect and the new title', () => {
    expect(renamed).toMatchObject({ current: 'New_name', wikidata: 'Q1', redirected: true });
  });

  it('reports a missing page', () => {
    expect(missing).toMatchObject({ missing: true, wikidata: null });
  });

  it('handles a title that needed no normalisation', () => {
    const [info] = parseTitleLookup(['Rome'], { query: { pages: [{ title: 'Rome' }] } });
    expect(info).toMatchObject({ current: 'Rome', missing: false, wikidata: null });
  });
});

describe('countWikipedias', () => {
  it('counts language editions of Wikipedia, not sister projects', () => {
    expect(countWikipedias({ enwiki: {}, nowiki: {}, commonswiki: {}, enwikiquote: {} })).toBe(2);
  });
});

describe('chunk', () => {
  it('splits into groups of at most the given size', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 50)).toEqual([]);
  });
});

describe('createWikidataClient', () => {
  it('sends titles in batches of 50 with a User-Agent', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ query: { pages: [] } })));
    const client = createWikidataClient(fetchFn);
    const titles = Array.from({ length: 51 }, (_, i) => `T${i}`);
    const result = await client.lookupTitles(titles);

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(result).toHaveLength(51);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.searchParams.get('titles')!.split('|')).toHaveLength(50);
    expect((init.headers as Record<string, string>)['User-Agent']).toMatch(/^HistoryTimeline/);
  });

  it('throws on an HTTP error that is not worth retrying', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 404 }));
    const client = createWikidataClient(fetchFn);
    await expect(client.getEntities(['Q1'])).rejects.toThrow('404');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('waits as Retry-After asks and retries after "too many requests"', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '2' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ entities: { Q1: { id: 'Q1' } } })));
    const wait = vi.fn(async () => {});
    const result = await createWikidataClient(fetchFn, wait).getEntities(['Q1']);
    expect(wait).toHaveBeenCalledWith(2000);
    expect(result).toHaveLength(1);
  });

  it('gives up after 3 retries', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 503 }));
    const wait = vi.fn(async () => {});
    await expect(createWikidataClient(fetchFn, wait).getEntities(['Q1'])).rejects.toThrow('503');
    expect(fetchFn).toHaveBeenCalledTimes(4);
    expect(wait).toHaveBeenCalledWith(5000);
  });
});
