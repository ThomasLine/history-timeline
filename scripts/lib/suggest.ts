// Pure logic for `npm run data:suggest`: turn Wikidata entities into candidate events,
// suggest a significance and pick a balanced list for the owner to review.

import { parseWikidataTime, countWikipedias, type WikidataEntity } from '../../src/api/wikidata.ts';
import { TIME_MAX, TIME_MIN } from '../../src/timeline/scale.ts';
import type { Category, Precision, Significance } from '../../src/timeline/types.ts';

export interface Candidate {
  wikidata: string;
  /** English Wikipedia title, with underscores. */
  wikipedia: string;
  start: number;
  end: number | null;
  precision: Precision;
  /** Number of Wikipedia language editions with an article. */
  editions: number;
  /** What kind of thing it is, e.g. "battle" (from the Wikidata class we searched for). */
  kind: string;
}

/** The Wikidata classes we search, with a readable name and our category for each. */
export const KINDS: Record<string, { name: string; category: Category }> = {
  Q178561: { name: 'battle', category: 'war' },
  Q198: { name: 'war', category: 'war' },
  Q8465: { name: 'civil war', category: 'war' },
  Q188055: { name: 'siege', category: 'war' },
  Q124734: { name: 'rebellion', category: 'war' },
  Q10931: { name: 'revolution', category: 'politics' },
  Q131569: { name: 'treaty', category: 'politics' },
  Q45382: { name: "coup d'état", category: 'politics' },
  Q3882219: { name: 'assassination', category: 'politics' },
  Q1464916: { name: 'declaration of independence', category: 'politics' },
  Q164950: { name: 'dynasty', category: 'politics' },
  Q48349: { name: 'empire', category: 'politics' },
  Q3024240: { name: 'historical country', category: 'politics' },
  Q11514315: { name: 'historical period', category: 'culture' },
  Q2401485: { name: 'expedition', category: 'exploration' },
  Q12184: { name: 'pandemic', category: 'disaster' },
  Q44512: { name: 'epidemic', category: 'disaster' },
  Q7944: { name: 'earthquake', category: 'disaster' },
  Q7692360: { name: 'volcanic eruption', category: 'disaster' },
  Q168247: { name: 'famine', category: 'disaster' },
};

type Claims = WikidataEntity['claims'];

/** The first time value of a property, e.g. P585 "point in time". */
function timeOf(claims: Claims, property: string) {
  const value = claims[property]?.[0]?.mainsnak?.datavalue?.value as
    { time?: unknown; precision?: unknown } | undefined;
  if (typeof value?.time !== 'string' || typeof value.precision !== 'number') return null;
  return parseWikidataTime({ time: value.time, precision: value.precision });
}

/**
 * Build a candidate from a Wikidata entity, or null if it can't be placed on the timeline.
 *
 * Dates are read in this order: P585 "point in time" (a single moment), else P580/P582
 * "start/end time" (events), else P571/P576 "inception/dissolved" (states and dynasties).
 */
export function candidateFromEntity(entity: WikidataEntity, kind: string): Candidate | null {
  const title = (entity.sitelinks?.enwiki as { title?: unknown } | undefined)?.title;
  if (typeof title !== 'string') return null;

  const claims = entity.claims ?? {};
  const point = timeOf(claims, 'P585');
  const start = point ?? timeOf(claims, 'P580') ?? timeOf(claims, 'P571');
  if (!start || start.start < TIME_MIN || start.start > TIME_MAX) return null;
  const endTime = point ? null : (timeOf(claims, 'P582') ?? timeOf(claims, 'P576'));
  const end = endTime && endTime.start > start.start ? Math.min(endTime.start, TIME_MAX) : null;

  return {
    wikidata: entity.id,
    wikipedia: title.replace(/ /g, '_'),
    start: start.start,
    end,
    precision: start.precision,
    editions: countWikipedias(entity.sitelinks ?? {}),
    kind,
  };
}

/** The eras used to balance the list. Judging within an era follows docs/significance.md. */
export const ERAS = [
  { name: 'Ancient (before 500 BCE)', before: -500 },
  { name: 'Classical (500 BCE – 500 CE)', before: 500 },
  { name: 'Middle Ages (500–1500)', before: 1500 },
  { name: 'Early modern (1500–1800)', before: 1800 },
  { name: 'Modern (1800 onwards)', before: Infinity },
] as const;

export function eraIndex(year: number): number {
  return ERAS.findIndex((era) => year < era.before);
}

/**
 * Suggest a significance from how widely known an event is *within its era*: the top 10%
 * of the era's candidates by Wikipedia editions get 4, the next 30% get 3, the rest 2.
 * Never 5: world-defining events are chosen by hand. It is only a starting point; the
 * edition count also reflects how famous a *topic* is, not just how much it mattered.
 */
export function suggestSignificance(editions: number, eraEditions: number[]): Significance {
  const higher = eraEditions.filter((n) => n > editions).length;
  const rank = higher / Math.max(eraEditions.length, 1);
  if (rank < 0.1) return 4;
  if (rank < 0.4) return 3;
  return 2;
}

export interface Suggestion extends Candidate {
  era: number;
  significance: Significance;
}

/**
 * Remove events we already have, then pick the `perEra` most widely known candidates
 * from each era, so the list doesn't fill up with the 20th century. At most `perKind`
 * of each kind are taken per era, so the list mixes battles, treaties, states and so on.
 */
export function pickSuggestions(
  candidates: Candidate[],
  existing: { wikidata: string | null; wikipedia: string | null }[],
  perEra: number,
  perKind = Infinity,
): Suggestion[] {
  const known = new Set(existing.flatMap((e) => [e.wikidata, e.wikipedia]));
  const seen = new Set<string>();
  const fresh = candidates.filter((c) => {
    if (known.has(c.wikidata) || known.has(c.wikipedia) || seen.has(c.wikidata)) return false;
    seen.add(c.wikidata);
    return true;
  });

  return ERAS.flatMap((_, era) => {
    const inEra = fresh.filter((c) => eraIndex(c.start) === era);
    const counts = inEra.map((c) => c.editions);
    const perKindCount = new Map<string, number>();
    return inEra
      .sort((a, b) => b.editions - a.editions || a.start - b.start)
      .filter((c) => {
        // Cap each kind, so e.g. "historical country" can't take every slot in an era.
        const n = perKindCount.get(c.kind) ?? 0;
        perKindCount.set(c.kind, n + 1);
        return n < perKind;
      })
      .slice(0, perEra)
      .map((c) => ({ ...c, era, significance: suggestSignificance(c.editions, counts) }));
  });
}
