import { dateToDecimalYear } from '../timeline/format.ts';
import type { Precision } from '../timeline/types.ts';

// Helpers for the data scripts (scripts/, DESIGN.md §6–7). The parsing functions are pure
// and tested with saved API responses; only createWikidataClient talks to the network.

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const SPARQL_API = 'https://query.wikidata.org/sparql';
/** The APIs accept at most 50 titles or ids per request. */
export const BATCH_SIZE = 50;

// ---------------------------------------------------------------------------------------
// Dates

/** A Wikidata time value, e.g. { time: '-0044-03-15T00:00:00Z', precision: 11 }. */
export interface WikidataTime {
  time: string;
  precision: number;
}

/** Wikidata's precision numbers for the levels we use. Coarser values are skipped. */
const PRECISION_BY_NUMBER: Record<number, Precision> = {
  11: 'day',
  10: 'month',
  9: 'year',
  8: 'decade',
  7: 'century',
};

/**
 * Turn a Wikidata time value into a decimal year and our precision label.
 *
 * Two things to know about Wikidata dates (checked against live data in M6):
 * - BCE years have no year 0, the same as our convention: "-0044" is 44 BCE, so the
 *   year number can be used as it is.
 * - Each date is stored in the calendar historians use for it (Julian before 1582, mostly
 *   Gregorian after). Our dataset does the same, so no conversion is done.
 *
 * Returns null for dates too vague for the timeline (millennium or coarser) or malformed.
 *
 * @example parseWikidataTime({ time: '-0044-03-15T00:00:00Z', precision: 11 })
 *   // { start: -43.799, precision: 'day' }
 */
export function parseWikidataTime(
  value: WikidataTime,
): { start: number; precision: Precision } | null {
  const precision = PRECISION_BY_NUMBER[value.precision];
  const match = /^([+-])(\d+)-(\d\d)-(\d\d)T/.exec(value.time);
  if (!precision || !match) return null;

  const [, sign, yearText, monthText, dayText] = match;
  const year = Number(yearText) * (sign === '-' ? -1 : 1);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year === 0) return null; // not a valid historical year

  let start = year;
  if (precision === 'day' && month >= 1 && day >= 1) {
    start = dateToDecimalYear(year, month, day);
  } else if (precision === 'month' && month >= 1) {
    start = dateToDecimalYear(year, month, 15); // the middle of the month
  }
  return { start: Math.round(start * 1000) / 1000, precision };
}

// ---------------------------------------------------------------------------------------
// Wikipedia titles → Wikidata ids

/** What Wikipedia says about one of our `wikipedia` titles. */
export interface TitleInfo {
  /** The title as stored in events.json, with underscores. */
  requested: string;
  /** The article's current title, with underscores (differs after a redirect). */
  current: string;
  /** The Wikidata id of the article, if it has one. */
  wikidata: string | null;
  missing: boolean;
  redirected: boolean;
}

interface PagepropsResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: { title: string; missing?: boolean; pageprops?: { wikibase_item?: string } }[];
  };
}

const underscored = (title: string) => title.replace(/ /g, '_');

/**
 * Read the answer to Wikipedia's `action=query&prop=pageprops&redirects=1` request.
 *
 * Wikipedia changes the titles we send in two steps before it looks them up:
 * "normalized" (underscores become spaces, first letter upper case) and "redirects"
 * (an old title points to the article's new name). We follow both steps, so each
 * requested title can be matched with the page it ended up on.
 */
export function parseTitleLookup(requested: string[], response: PagepropsResponse): TitleInfo[] {
  const query = response.query ?? {};
  const normalized = new Map((query.normalized ?? []).map((n) => [n.from, n.to]));
  const redirects = new Map((query.redirects ?? []).map((r) => [r.from, r.to]));
  const pages = new Map((query.pages ?? []).map((p) => [p.title, p]));

  return requested.map((title) => {
    const name = normalized.get(title) ?? title;
    const target = redirects.get(name);
    const page = pages.get(target ?? name);
    return {
      requested: title,
      current: underscored(target ?? name),
      wikidata: page?.pageprops?.wikibase_item ?? null,
      missing: !page || page.missing === true,
      redirected: target !== undefined,
    };
  });
}

// ---------------------------------------------------------------------------------------
// Entities

/** Wiki projects whose keys end in "wiki" but are not language editions of Wikipedia. */
const NOT_WIKIPEDIAS = new Set([
  'commonswiki',
  'specieswiki',
  'metawiki',
  'mediawikiwiki',
  'wikidatawiki',
  'sourceswiki',
  'wikifunctionswiki',
  'outreachwiki',
  'wikimaniawiki',
]);

/**
 * How many language editions of Wikipedia have an article about this entity.
 * A rough measure of how widely known something is; see docs/significance.md for
 * why it can only ever be a suggestion.
 */
export function countWikipedias(sitelinks: Record<string, unknown>): number {
  return Object.keys(sitelinks).filter((key) => key.endsWith('wiki') && !NOT_WIKIPEDIAS.has(key))
    .length;
}

/** Split a list into groups of at most `size`, for APIs that limit how many ids they take. */
export function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}

// ---------------------------------------------------------------------------------------
// Network

export interface WikidataEntity {
  id: string;
  sitelinks: Record<string, unknown>;
  claims: Record<string, { mainsnak?: { datavalue?: { value?: unknown } } }[]>;
}

/**
 * A small client for the Wikipedia and Wikidata APIs, for the data scripts.
 *
 * Wikimedia asks automated clients to name themselves in a User-Agent header. The name
 * is generic on purpose: it says what the tool is, not who runs it.
 *
 * Requests are sent one at a time. If the server says "too many requests" (429) or "busy"
 * (503), the client waits as long as the Retry-After header asks (or 5 s) and tries again,
 * up to 3 times. `wait` is passed in so tests don't have to sleep.
 */
export function createWikidataClient(
  fetchFn: typeof fetch = fetch.bind(globalThis),
  wait: (ms: number) => Promise<void> = (ms) => new Promise((done) => setTimeout(done, ms)),
) {
  const headers = { 'User-Agent': 'HistoryTimeline/0.1 (learning project; data script)' };
  const RETRIES = 3;

  async function request(url: URL): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      const response = await fetchFn(url, { headers });
      if (response.ok) return response.json();
      const retryable = response.status === 429 || response.status === 503;
      if (!retryable || attempt >= RETRIES) {
        throw new Error(`${url.host} returned ${response.status}`);
      }
      const seconds = Number(response.headers.get('Retry-After')) || 5;
      await wait(seconds * 1000);
    }
  }

  function getJson(base: string, params: Record<string, string>): Promise<unknown> {
    const url = new URL(base);
    for (const [key, value] of Object.entries({ format: 'json', formatversion: '2', ...params })) {
      url.searchParams.set(key, value);
    }
    return request(url);
  }

  return {
    /** Look up Wikipedia titles: current name, Wikidata id, missing pages. */
    async lookupTitles(titles: string[]): Promise<TitleInfo[]> {
      const results: TitleInfo[] = [];
      for (const group of chunk(titles, BATCH_SIZE)) {
        const response = await getJson(WIKIPEDIA_API, {
          action: 'query',
          prop: 'pageprops',
          ppprop: 'wikibase_item',
          redirects: '1',
          titles: group.join('|'),
        });
        results.push(...parseTitleLookup(group, response as PagepropsResponse));
      }
      return results;
    },

    /**
     * Run a SPARQL query on the Wikidata Query Service and return the result rows.
     * Use it to *find* items only: its dates are converted to the Gregorian calendar with
     * a year 0, so read dates from getEntities instead.
     */
    async sparql(query: string): Promise<Record<string, { value: string }>[]> {
      const url = new URL(SPARQL_API);
      url.searchParams.set('format', 'json');
      url.searchParams.set('query', query);
      const data = (await request(url)) as {
        results?: { bindings?: Record<string, { value: string }>[] };
      };
      return data.results?.bindings ?? [];
    },

    /** Fetch Wikidata entities (claims and sitelinks) by id. */
    async getEntities(ids: string[]): Promise<WikidataEntity[]> {
      const results: WikidataEntity[] = [];
      for (const group of chunk(ids, BATCH_SIZE)) {
        const response = (await getJson(WIKIDATA_API, {
          action: 'wbgetentities',
          props: 'claims|sitelinks',
          ids: group.join('|'),
        })) as { entities?: Record<string, WikidataEntity> };
        results.push(...Object.values(response.entities ?? {}));
      }
      return results;
    },
  };
}
