# 0003: Level of detail as two pure steps, collisions solved with label rows

Date: 2026-12-10 · Status: accepted · Milestone: M2

## Decision

On every redraw, events pass through two pure functions:

1. `filterByDetail(events, range)` (`src/timeline/detail.ts`) keeps events that overlap the
   visible range (plus a 2% margin) and whose significance is at least
   `minSignificance(span)`, using the table in DESIGN.md §4. Each boundary belongs to the
   wider level (exactly 2000 years visible → significance 4).
2. `layoutLabels(events, x, measure, options)` (`src/timeline/layout.ts`) sorts by
   `comparePriority` (significance, then duration, then start, then id) and places each
   label in the lowest row above the axis where it doesn't overlap. No free row means the
   event is hidden. Labels are pushed in from the screen edges.

Text width is **injected** as a `measure` function. The app measures with an off-screen
canvas (`src/timeline/measure.ts`, cached). Tests use a fake measure of 10 px per character.
Label fonts live in one table (`LABEL_FONTS`) that both measuring and rendering read from.

## Why

- Rows instead of hiding on any overlap: a timeline usually has room above the axis, so
  stacking shows more events at the same zoom level, as in the prototype.
- Greedy placement in priority order is simple, fast (fine for hundreds of events) and
  deterministic: the same view always gives the same layout.
- Injecting `measure` keeps the layout free of the DOM, so it can be tested in Node.
- One font table avoids a classic bug: measuring one size and drawing another.

## Consequences

- A label can change rows while panning, when a more important event enters or leaves the
  view. Acceptable for now; revisit if it feels jumpy.
- The thresholds still need tuning with a bigger dataset (DESIGN.md §10, M5). With today's
  31 events, some views (e.g. 600–1250) show only one event.
- Periods are filtered out in `main.ts` until M4 draws them as bands.
