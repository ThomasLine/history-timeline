# 0002: Zoom by rescaling, not by transforming the SVG

Date: 2026-12-10 · Status: accepted · Milestone: M1

## Decision

- A fixed **base scale** (`d3-scale` `scaleLinear`) maps the full time range
  (`TIME_MIN`–`TIME_MAX`, decimal years) to the screen width.
- `d3-zoom` keeps a **transform** (zoom factor `k`, pan offset `x`). On every zoom event
  we build the current scale with `transform.rescaleX(baseX)` and redraw from data.
- We never put the zoom transform on the SVG itself (`<g transform="scale(...)">`).
- Zoom limits: `scaleExtent([1, MAX_ZOOM])`, where `MAX_ZOOM` shows `MIN_SPAN` (2) years.
  `translateExtent` stops panning past the start or end of the range.
- Events are hand-curated in `data/events.json` and checked by `validateEvents()` at
  startup and in tests. `id` is a readable slug for now. `wikidata` is `null` until the
  Wikidata script (M6) fills in verified IDs.

## Why

- Scaling the SVG would scale everything: at 1000× zoom the text and dots would be 1000×
  bigger. Rescaling moves the positions but keeps sizes the same.
- Redrawing from data on every step is also what the level-of-detail filter (M2) needs: it
  decides which events to show based on the visible span, which we can read from
  `x.domain()`.
- d3-zoom gives wheel zoom at the cursor, drag to pan, pinch on touch screens and
  double-click to zoom, all from one behaviour.
- We don't guess Wikidata IDs, because a wrong ID would quietly link to the wrong thing.

## Consequences

- The `draw()` function runs on every zoom step, so rendering must stay cheap. That's fine
  for hundreds of events. Revisit if the dataset grows to many thousands.
- The axis stops at single years. Month ticks need `MIN_SPAN` below 1 and a month-aware
  `axisTicks()`; that comes later.
