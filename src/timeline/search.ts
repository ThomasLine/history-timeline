import type { TimelineEvent } from './types.ts';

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
