import { CATEGORIES, PRECISIONS, type TimelineEvent } from './types.ts';

/** Longer titles make timeline labels so wide they crowd out their neighbours. */
export const MAX_TITLE_LENGTH = 40;
/** Our own summary is one or two sentences; the long text comes from Wikipedia. */
export const MAX_SUMMARY_LENGTH = 200;

const WIKIPEDIA_PREFIX = 'https://en.wikipedia.org/wiki/';

/**
 * Check that raw JSON data matches the event schema (docs/DESIGN.md §3).
 *
 * TypeScript types disappear at runtime, so a JSON file can contain anything.
 * This function is the gate between untrusted data and the typed app: it
 * returns typed events, or throws an error that names the broken entry.
 */
export function validateEvents(data: unknown): TimelineEvent[] {
  if (!Array.isArray(data)) throw new Error('events: expected an array');

  const ids = new Set<string>();
  data.forEach((raw: unknown, index) => {
    const e = raw as Record<string, unknown>;
    const fail = (msg: string): never => {
      throw new Error(`events[${index}] (${String(e?.id)}): ${msg}`);
    };

    if (typeof e !== 'object' || e === null) fail('not an object');
    if (typeof e.id !== 'string' || e.id === '') fail('id must be a non-empty string');
    if (ids.has(e.id as string)) fail('duplicate id');
    ids.add(e.id as string);

    if (typeof e.title !== 'string' || e.title === '') fail('title must be a non-empty string');
    if ((e.title as string).length > MAX_TITLE_LENGTH) {
      fail(`title is longer than ${MAX_TITLE_LENGTH} characters`);
    }
    if (!Number.isFinite(e.start)) fail('start must be a number');
    if (e.end !== null && !Number.isFinite(e.end)) fail('end must be a number or null');
    if (typeof e.end === 'number' && e.end < (e.start as number)) fail('end is before start');
    if (!PRECISIONS.includes(e.precision as never)) fail(`unknown precision "${e.precision}"`);
    if (![1, 2, 3, 4, 5].includes(e.significance as number)) fail('significance must be 1–5');
    if (!CATEGORIES.includes(e.category as never)) fail(`unknown category "${e.category}"`);
    if (typeof e.summary !== 'string' || e.summary === '')
      fail('summary must be a non-empty string');
    if ((e.summary as string).length > MAX_SUMMARY_LENGTH) {
      fail(`summary is longer than ${MAX_SUMMARY_LENGTH} characters`);
    }
    if (e.wikidata !== null && !(typeof e.wikidata === 'string' && /^Q\d+$/.test(e.wikidata))) {
      fail('wikidata must be an id like "Q42", or null');
    }
    if (e.wikipedia !== null && typeof e.wikipedia !== 'string') {
      fail('wikipedia must be string or null');
    }
    // Every Wikipedia article has a Wikidata item; `npm run data:check -- --write` fills it in.
    if (e.wikipedia !== null && e.wikidata === null) {
      fail('wikidata is missing; run "npm run data:check -- --write"');
    }
    if (!Array.isArray(e.sources) || e.sources.length === 0) fail('needs at least one source');
    for (const s of e.sources as unknown[]) {
      const src = s as Record<string, unknown>;
      if (typeof src?.name !== 'string' || typeof src?.url !== 'string') {
        fail('each source needs a name and a url');
      }
      const url = src.url as string;
      if (!url.startsWith('https://')) fail(`source url must use https: ${url}`);
      // A Wikipedia source should point at the same article as the `wikipedia` field,
      // or the panel's live extract and the source link would disagree.
      if (url.startsWith(WIKIPEDIA_PREFIX) && typeof e.wikipedia === 'string') {
        const article = decodeURIComponent(url.slice(WIKIPEDIA_PREFIX.length));
        if (article !== e.wikipedia) {
          fail(`Wikipedia source "${article}" does not match wikipedia "${e.wikipedia}"`);
        }
      }
    }
  });

  return data as TimelineEvent[];
}
