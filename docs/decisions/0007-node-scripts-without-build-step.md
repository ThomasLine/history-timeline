# 0007: Data scripts run as TypeScript in Node, without a build step

Date: 2026-12-10 · Status: accepted · Milestone: M6

## Decision

- Scripts in `scripts/` are TypeScript, run directly with Node (`node scripts/x.ts`).
  Node 22.18+ strips type annotations itself, so no extra tool is needed.
- Node only finds a file if the import names it fully, so every relative import in the
  project ends in `.ts` (`'./types.ts'`, not `'./types'`). `tsconfig.json` allows this with
  `allowImportingTsExtensions`, and `erasableSyntaxOnly` makes `tsc` reject TypeScript
  features Node cannot strip (such as `enum`).
- The scripts reuse the app's own code (`validateEvents`, `dateToDecimalYear`), so the
  data rules live in one place.
- The few Node APIs the scripts use are declared by hand in `scripts/node-globals.d.ts`
  instead of adding `@types/node`.

## Why

- The alternative, the `tsx` package, would be a new dependency doing something Node now
  does on its own.
- One extra `.ts` on each import is a small, mechanical price; Vite and Vitest accept both.
- The hand-written declarations keep the "no new dependencies" rule. They are worth
  replacing with `@types/node` if the scripts start using more of Node.

## What the scripts do (M6)

- `npm run data:check` checks every `wikipedia` title (missing pages, redirects) and fills
  in Wikidata ids with `--write`. Validation now requires a Wikidata id for every event
  with a Wikipedia article.
- `npm run data:suggest` finds well-known Wikidata items (wars, revolutions, states,
  pandemics…), skips what we have, and writes a list balanced by era and kind
  (`docs/candidates-m6.md`). The owner chooses; summaries are written by hand.

## Lessons

- **Two date formats.** Wikidata's JSON API stores dates as historians write them: no year
  0 and Julian dates before 1582, like our data. The SPARQL service converts dates to
  the Gregorian calendar with a year 0. So SPARQL is used only to _find_ items and dates
  are read from the JSON API.
- **Editions are a weak signal.** The number of Wikipedia language editions barely differs
  between our significance 4, 3 and 2 events (median 92, 93, 86), partly because many
  articles are about a person or state, not the event. Suggested scores are a start only.
- **Rate limits.** Wikidata answered 429 after a burst of large requests; the client now
  waits as `Retry-After` asks and retries up to 3 times.
- **Density ceiling.** After adding 20 events the Modern view shows 30 events. It reads
  well in the browser, so the ceiling in `tests/dataset.test.ts` went from 25 to 35.
