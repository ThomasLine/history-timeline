import { CATEGORIES, PRECISIONS, type TimelineEvent } from './types';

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
    if (!Number.isFinite(e.start)) fail('start must be a number');
    if (e.end !== null && !Number.isFinite(e.end)) fail('end must be a number or null');
    if (typeof e.end === 'number' && e.end < (e.start as number)) fail('end is before start');
    if (!PRECISIONS.includes(e.precision as never)) fail(`unknown precision "${e.precision}"`);
    if (![1, 2, 3, 4, 5].includes(e.significance as number)) fail('significance must be 1–5');
    if (!CATEGORIES.includes(e.category as never)) fail(`unknown category "${e.category}"`);
    if (typeof e.summary !== 'string' || e.summary === '')
      fail('summary must be a non-empty string');
    if (!Array.isArray(e.sources) || e.sources.length === 0) fail('needs at least one source');
    for (const s of e.sources as unknown[]) {
      const src = s as Record<string, unknown>;
      if (typeof src?.name !== 'string' || typeof src?.url !== 'string') {
        fail('each source needs a name and a url');
      }
    }
    if (e.wikidata !== null && typeof e.wikidata !== 'string')
      fail('wikidata must be string or null');
    if (e.wikipedia !== null && typeof e.wikipedia !== 'string')
      fail('wikipedia must be string or null');
  });

  return data as TimelineEvent[];
}
