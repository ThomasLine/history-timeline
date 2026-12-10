import { describe, expect, it } from 'vitest';
import type { WikidataEntity } from '../src/api/wikidata.ts';
import {
  candidateFromEntity,
  eraIndex,
  pickSuggestions,
  suggestSignificance,
  type Candidate,
} from '../scripts/lib/suggest.ts';

const time = (t: string, precision = 11) => [
  { mainsnak: { datavalue: { value: { time: t, precision } } } },
];

function entity(claims: WikidataEntity['claims'], title = 'Some event'): WikidataEntity {
  return { id: 'Q1', sitelinks: { enwiki: { title }, dewiki: {}, frwiki: {} }, claims };
}

describe('candidateFromEntity', () => {
  it('uses "point in time" for a single moment', () => {
    const c = candidateFromEntity(
      entity({ P585: time('-0490-09-12T00:00:00Z') }, 'Battle of Marathon'),
      'battle',
    );
    expect(c).toMatchObject({
      wikipedia: 'Battle_of_Marathon',
      end: null,
      precision: 'day',
      editions: 3,
      kind: 'battle',
    });
  });

  it('uses start and end time for an event that lasted', () => {
    const c = candidateFromEntity(
      entity({ P580: time('+1618-05-23T00:00:00Z'), P582: time('+1648-10-24T00:00:00Z') }),
      'war',
    );
    expect(Math.floor(c!.start)).toBe(1618);
    expect(Math.floor(c!.end!)).toBe(1648);
  });

  it('falls back to inception and dissolution for a state', () => {
    const c = candidateFromEntity(
      entity({ P571: time('+0960-00-00T00:00:00Z', 9), P576: time('+1279-00-00T00:00:00Z', 9) }),
      'dynasty',
    );
    expect(c).toMatchObject({ start: 960, end: 1279, precision: 'year' });
  });

  it('skips entities without a date, without an English article, or outside the timeline', () => {
    expect(candidateFromEntity(entity({}), 'war')).toBeNull();
    expect(
      candidateFromEntity(
        { id: 'Q1', sitelinks: {}, claims: { P585: time('+1500-01-01T00:00:00Z') } },
        'war',
      ),
    ).toBeNull();
    expect(
      candidateFromEntity(entity({ P585: time('-9000-00-00T00:00:00Z', 9) }), 'war'),
    ).toBeNull();
  });
});

describe('eraIndex', () => {
  it.each([
    [-2000, 0],
    [-500, 1],
    [499, 1],
    [500, 2],
    [1799, 3],
    [1945, 4],
  ])('puts %d in era %d', (year, era) => {
    expect(eraIndex(year)).toBe(era);
  });
});

describe('suggestSignificance', () => {
  const era = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  it('gives 4 to the top 10% of the era, 3 to the next 30%, 2 to the rest', () => {
    expect(suggestSignificance(100, era)).toBe(4);
    expect(suggestSignificance(90, era)).toBe(3);
    expect(suggestSignificance(70, era)).toBe(3);
    expect(suggestSignificance(60, era)).toBe(2);
  });

  it('never suggests 5', () => {
    expect(suggestSignificance(1000, [1000])).toBe(4);
  });
});

describe('pickSuggestions', () => {
  const make = (wikidata: string, start: number, editions: number): Candidate => ({
    wikidata,
    wikipedia: `Title_${wikidata}`,
    start,
    end: null,
    precision: 'year',
    editions,
    kind: 'battle',
  });

  it('skips events we already have, by Wikidata id or Wikipedia title', () => {
    const picked = pickSuggestions(
      [make('Q1', 1000, 90), make('Q2', 1000, 80), make('Q3', 1000, 70)],
      [
        { wikidata: 'Q1', wikipedia: null },
        { wikidata: null, wikipedia: 'Title_Q2' },
      ],
      10,
    );
    expect(picked.map((s) => s.wikidata)).toEqual(['Q3']);
  });

  it('takes the best-known per era, so one era cannot fill the list', () => {
    const modern = [1, 2, 3, 4].map((i) => make(`Q${i}`, 1900, 200 - i));
    const ancient = [make('Q9', -2000, 50)];
    const picked = pickSuggestions([...modern, ...ancient], [], 2);
    expect(picked.map((s) => s.wikidata)).toEqual(['Q9', 'Q1', 'Q2']);
  });

  it('caps how many of one kind an era can take', () => {
    const battles = [1, 2, 3].map((i) => make(`Q${i}`, 1000, 100 - i));
    const war = { ...make('Q9', 1000, 10), kind: 'war' };
    const picked = pickSuggestions([...battles, war], [], 3, 2);
    expect(picked.map((s) => s.wikidata)).toEqual(['Q1', 'Q2', 'Q9']);
  });

  it('drops duplicates (an item found through two classes)', () => {
    expect(pickSuggestions([make('Q1', 1000, 90), make('Q1', 1000, 90)], [], 10)).toHaveLength(1);
  });
});
