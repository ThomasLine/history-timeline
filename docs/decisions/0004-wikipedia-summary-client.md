# 0004: Wikipedia summaries fetched on click, cached as promises

Date: 2026-12-10 · Status: accepted · Milestone: M3

## Decision

- The detail panel fetches `https://en.wikipedia.org/api/rest_v1/page/summary/{title}`
  when an event is selected (`src/api/wikipedia.ts`). Nothing is fetched up front.
- The client caches the **promise** per title in a `Map`. Repeat clicks, and clicks while a
  request is still on its way, share one request. Failed requests are removed from the
  cache so the next click retries.
- `fetch` is injected (`createWikipediaClient(fetchFn)`), so tests use a fake and need no
  network.
- The panel shows the plain-text `extract` with `textContent`. We never use `extract_html`
  or `innerHTML` for outside content.
- Before showing an answer, the panel checks the event is still selected, so a slow
  response for an earlier click can't overwrite a newer one.
- Dates are shown with `formatEventDate(start, precision)`. Day-precision `start` values
  are computed with `dateToDecimalYear()` (365-day year, middle of the day, 3 decimals),
  and a test checks every day-precision event in `events.json` against its real date.

## Why

- Fetching on click keeps page load fast and respects Wikipedia's servers: most events
  are never opened in a session.
- Caching promises instead of results removes duplicate requests without extra state.
- Plain text only: anything from an outside source is treated as data, never as code (XSS).
- The hand-typed decimals from the prototype were only approximate (476.67 came out as
  2 September, not 4). A formula plus a test makes dates exact and keeps them that way.

## Consequences

- The cache lives in memory: reloading the page fetches again. Good enough for now.
- If Wikipedia renames an article, its extract fails to load and the panel says so. The
  M6 Wikidata script can check titles in bulk; for now all 31 were checked by hand
  (all `standard` pages, no redirects to disambiguation).
- "Zoom to this" jumps instantly. A smooth animation needs either `d3-transition` (a new
  dependency) or a small hand-written animation; left for later.
