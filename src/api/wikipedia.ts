/** The parts of Wikipedia's page summary we use. */
export interface WikipediaSummary {
  title: string;
  /** Plain-text extract: the first paragraph of the article. */
  extract: string;
  /** Link to the article for people to read. */
  url: string;
}

const API = 'https://en.wikipedia.org/api/rest_v1/page/summary/';

/**
 * Build the summary API URL for an article title such as "Qin's_wars_of_unification".
 * encodeURIComponent escapes characters that would break the URL (spaces, "/", "?", …).
 */
export function summaryUrl(title: string): string {
  return API + encodeURIComponent(title);
}

/**
 * A Wikipedia client with an in-memory cache (docs/DESIGN.md §6).
 *
 * `fetchFn` is passed in instead of using the global `fetch` directly, so tests
 * can hand it a fake and run without network access.
 *
 * The cache stores the *promise*, not just the result. A second request for the
 * same title, even while the first is still on its way, reuses it instead of
 * asking Wikipedia again. Failed requests are removed so they can be retried.
 */
export function createWikipediaClient(fetchFn: typeof fetch = fetch.bind(globalThis)) {
  const cache = new Map<string, Promise<WikipediaSummary>>();

  async function load(title: string): Promise<WikipediaSummary> {
    const response = await fetchFn(summaryUrl(title), { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      throw new Error(`Wikipedia returned ${response.status} for "${title}"`);
    }
    const data = (await response.json()) as {
      title?: unknown;
      extract?: unknown;
      content_urls?: { desktop?: { page?: unknown } };
    };
    if (typeof data.extract !== 'string') {
      throw new Error(`Wikipedia summary for "${title}" has no extract`);
    }
    const page = data.content_urls?.desktop?.page;
    return {
      title: typeof data.title === 'string' ? data.title : title,
      extract: data.extract,
      url:
        typeof page === 'string'
          ? page
          : `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    };
  }

  return {
    getSummary(title: string): Promise<WikipediaSummary> {
      let request = cache.get(title);
      if (!request) {
        request = load(title);
        cache.set(title, request);
        request.catch(() => cache.delete(title));
      }
      return request;
    },
  };
}
