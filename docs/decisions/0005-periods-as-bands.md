# 0005: Periods as bands in rows below the axis

Date: 2026-12-10 · Status: accepted · Milestone: M4

## Decision

- Periods (`end` is not null) are drawn as bands in rows **below** the axis; point events
  keep their label rows above it. The two never compete for space.
- Periods go through the same level-of-detail filter as points (`filterByDetail`, which
  already handled overlapping ranges). Then `layoutBands()` (`src/timeline/bands.ts`)
  places them, most important first (`comparePriority`: significance, duration, start, id),
  each in the first row with room.
- Label placement, in order of preference: inside the band; just after it; just before it
  (near the right edge of the screen); no label. A band without a label still gets a native
  tooltip (`<title>`) and is clickable.
- Bands are clipped to the screen; a label inside a clipped band starts at the screen edge.
  Bands narrower than 4 px are widened around their centre, so a short but important period
  (Black Death, 7 years) is visible even when zoomed all the way out.
- Band labels use the UI font at one size (13 px, 600), measured with the same canvas
  measurer as point labels.
- "Zoom to this" for a period shows the whole period plus 15% on each side, capped at the
  widest span its significance survives in the filter (e.g. 500 years for significance 3).
  A test checks that every event in `events.json` is visible after zooming to it.
- New category `disaster` (pandemics, collapses). Period dates are formatted as ranges
  (`formatPeriod`): "336–323 BCE", "202 BCE – 220", full dates for day precision.
- The axis moved from 75% to 62% of the height, to make room for band rows.

## Why

- Separate areas above and below the axis keep both layouts simple and answer the open
  question "how should periods and points look when they overlap?": they don't.
- Reusing the priority order and the injected `measure` keeps bands consistent with points
  and testable without a browser.
- Trying the label on the left before giving up came from testing: periods near the
  present (COVID-19) otherwise never got a label, because there is no room to their right.

## Consequences

- On short screens there are only a few band rows; less important periods appear only after
  zooming in, like point labels do.
- Overlapping periods of equal importance (Han and Roman Empire) stack in rows, so the
  order of rows can change while panning, as for point labels (see 0003).
