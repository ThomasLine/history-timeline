import { describe, expect, it, vi } from 'vitest';
import { createWikipediaClient, summaryUrl } from '../src/api/wikipedia.ts';

/** A fake `fetch` that answers every request with the given status and JSON body. */
function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

const magnaCarta = {
  title: 'Magna Carta',
  extract: 'Magna Carta is a royal charter of rights.',
  content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Magna_Carta' } },
};

describe('summaryUrl', () => {
  it('builds the REST API URL', () => {
    expect(summaryUrl('Magna_Carta')).toBe(
      'https://en.wikipedia.org/api/rest_v1/page/summary/Magna_Carta',
    );
  });

  it('escapes characters that would break the URL', () => {
    expect(summaryUrl("Qin's_wars_of_unification")).toBe(
      "https://en.wikipedia.org/api/rest_v1/page/summary/Qin's_wars_of_unification",
    );
    expect(summaryUrl('AC/DC')).toBe('https://en.wikipedia.org/api/rest_v1/page/summary/AC%2FDC');
    expect(summaryUrl('Philosophiæ')).toBe(
      'https://en.wikipedia.org/api/rest_v1/page/summary/Philosophi%C3%A6',
    );
  });
});

describe('createWikipediaClient', () => {
  it('returns the title, extract and article link', async () => {
    const client = createWikipediaClient(fakeFetch(200, magnaCarta));
    expect(await client.getSummary('Magna_Carta')).toEqual({
      title: 'Magna Carta',
      extract: 'Magna Carta is a royal charter of rights.',
      url: 'https://en.wikipedia.org/wiki/Magna_Carta',
    });
  });

  it('asks Wikipedia only once for the same title', async () => {
    const fetchFn = fakeFetch(200, magnaCarta);
    const client = createWikipediaClient(fetchFn);
    // The second call starts before the first has finished: it should share the request.
    await Promise.all([client.getSummary('Magna_Carta'), client.getSummary('Magna_Carta')]);
    await client.getSummary('Magna_Carta');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('rejects when the article is missing', async () => {
    const client = createWikipediaClient(fakeFetch(404, { title: 'Not found' }));
    await expect(client.getSummary('No_such_page')).rejects.toThrow('404');
  });

  it('rejects when the response has no extract', async () => {
    const client = createWikipediaClient(fakeFetch(200, { title: 'Odd' }));
    await expect(client.getSummary('Odd')).rejects.toThrow('no extract');
  });

  it('retries after a failure instead of caching the error', async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(JSON.stringify(magnaCarta), { status: 200 }));
    const client = createWikipediaClient(fetchFn);
    await expect(client.getSummary('Magna_Carta')).rejects.toThrow('Failed to fetch');
    await expect(client.getSummary('Magna_Carta')).resolves.toMatchObject({ title: 'Magna Carta' });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('falls back to a built link when the response has none', async () => {
    const client = createWikipediaClient(fakeFetch(200, { extract: 'Text.' }));
    expect((await client.getSummary('Magna_Carta')).url).toBe(
      'https://en.wikipedia.org/wiki/Magna_Carta',
    );
  });
});
