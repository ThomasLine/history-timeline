import { TIME_MAX, TIME_MIN } from './scale.ts';
import type { TimelineEvent } from './types.ts';

const BCE = /^(bce|bc|b\.c\.(e\.)?)$/;
const CE = /^(ce|ad|a\.d\.|c\.e\.)$/;

/**
 * Read a year typed in the search box, in our convention (−44 = 44 BCE), or null if
 * the text isn't a year we can show.
 *
 * Accepts "1066", "44 BCE", "44bc", "300 B.C.", "AD 800", "800 ce" and "-44".
 * Rejects "0" (the calendar goes from 1 BCE straight to 1 CE), "44 BCE" written with
 * a minus too, and years outside the timeline.
 */
export function parseYear(text: string): number | null {
  const q = normalizeText(text);
  const match = /^(?:(ad|a\.d\.)\s*)?(-)?\s*(\d{1,4})\s*([a-z.]*)$/.exec(q);
  if (!match) return null;
  const [, adBefore, minus, digits, era] = match;
  const isBce = era !== undefined && BCE.test(era);
  const isCe = adBefore !== undefined || (era !== undefined && CE.test(era));
  if (era && !isBce && !isCe) return null; // "1066 xyz"
  if (minus && (isBce || isCe)) return null; // "-44 BCE" is ambiguous
  if (adBefore && era) return null; // "AD 800 CE"

  const year = Number(digits) * (minus || isBce ? -1 : 1);
  if (year === 0 || year < TIME_MIN || year > TIME_MAX) return null;
  return year;
}

// Search in our own events (DESIGN.md §10). Pure functions, tested in tests/search.test.ts.

/**
 * Make text easy to compare: lower case, no accents ("Wenceslás" → "wenceslas"),
 * every kind of dash as "-", and runs of spaces as one space.
 *
 * `normalize('NFD')` splits "é" into "e" plus a separate accent mark, and the
 * regex then removes the marks (the Unicode range U+0300–U+036F).
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * How well an event matches, best (lowest) first. Plain constants rather than an `enum`:
 * enums are not plain JavaScript, so Node can't strip them (decision 0007).
 */
const Rank = { TitleStart: 0, WordStart: 1, InTitle: 2, InSummary: 3 } as const;
type Rank = (typeof Rank)[keyof typeof Rank];

function rankOf(event: TimelineEvent, query: string): Rank | null {
  const title = normalizeText(event.title);
  if (title.startsWith(query)) return Rank.TitleStart;
  // A word starts after a space, a dash, an apostrophe or a bracket.
  if (title.split(/[\s\-'(]+/).some((word) => word.startsWith(query))) return Rank.WordStart;
  if (title.includes(query)) return Rank.InTitle;
  if (normalizeText(event.summary).includes(query)) return Rank.InSummary;
  return null;
}

/** One line in the search results: a year to go to, or an event. */
export type SearchResult = { kind: 'year'; year: number } | { kind: 'event'; event: TimelineEvent };

/**
 * Everything the search box shows for `query`: a year first if the text is one
 * ("1066" → go to 1066), then matching events, at most `limit` in all.
 */
export function searchAll(
  events: readonly TimelineEvent[],
  query: string,
  limit = 8,
): SearchResult[] {
  const year = parseYear(query);
  const results: SearchResult[] = year === null ? [] : [{ kind: 'year', year }];
  for (const event of searchEvents(events, query, limit - results.length)) {
    results.push({ kind: 'event', event });
  }
  return results;
}

/**
 * Find events matching `query`, best matches first, at most `limit`.
 *
 * Ranking: the title starts with the query, then a word in the title does, then the
 * title contains it, then the summary does. Ties go to the more significant event, then
 * the earlier one, so "war" lists the world wars before smaller wars.
 */
export function searchEvents(
  events: readonly TimelineEvent[],
  query: string,
  limit = 8,
): TimelineEvent[] {
  const q = normalizeText(query);
  if (q === '') return [];
  return events
    .map((event) => ({ event, rank: rankOf(event, q) }))
    .filter((hit): hit is { event: TimelineEvent; rank: Rank } => hit.rank !== null)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        b.event.significance - a.event.significance ||
        a.event.start - b.event.start,
    )
    .slice(0, limit)
    .map((hit) => hit.event);
}
