# History Timeline

A zoomable world-history timeline web app. Scroll to zoom, drag to pan. The most
significant events show when zoomed out; more detail appears as you zoom in.

The full spec is in `docs/DESIGN.md`. Read it before making design-level changes.
Record architectural decisions in `docs/decisions/` (one short markdown file per decision).

## Purpose & working style

- This is a **learning project**. The owner wants to learn history, web development
  and AI-assisted development. Explain _why_ you make non-obvious choices.
- The owner writes in Norwegian; code, comments, docs and content are in English.
- Work in small vertical slices. Propose a plan before larger changes.
- Prefer simple, readable code over clever code. No new dependencies without asking.

## Stack

- Vite + TypeScript (strict mode)
- D3 (`d3-zoom`, `d3-scale`, `d3-selection`) for the timeline
- Vitest for tests
- ESLint + Prettier

## Commands

- `npm run dev`: start dev server
- `npm test`: run tests
- `npm run lint`: lint
- `npm run format`: format all files with Prettier
- `npm run build`: production build

## Project structure

```
data/events.json        # curated event dataset (source of truth)
scripts/                # data pipeline scripts (e.g. Wikidata fetch)
src/timeline/           # scale, level-of-detail logic, rendering
src/api/                # Wikipedia / Wikidata clients
src/ui/                 # side panel, controls
tests/                  # unit tests
docs/                   # DESIGN.md + decisions/
```

## Conventions

- Time is stored as a **decimal year** (number). Negative = BCE. Never use JS `Date`
  for event positions: it handles ancient dates poorly.
- Keep level-of-detail and collision logic as **pure functions** with unit tests.
- Validate `data/events.json` against the schema in `docs/DESIGN.md`.
- Commit after each working step with a clear message.
