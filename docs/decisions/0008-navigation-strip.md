# 0008: Navigation strip, animated jumps and keyboard shortcuts

Date: 2026-12-10 · Status: accepted · Milestone: M7

## Decision

- A navigation strip between the timeline and the detail panel (DESIGN.md §5) holds:
  - **Era shortcuts**: real `<button>`s from one list, `src/timeline/eras.ts`, which the
    dataset density tests also use. The era on screen is marked with `aria-pressed`
    (within 2% of its edges, so animation rounding still counts).
  - **An overview strip**: every event in all of history, with the current view as a
    window. Click or drag moves the view and keeps the zoom level.
- **Jumps are animated with our own code**, not `d3-transition`. `interpolateRange` moves
  the centre linearly and the width on a log scale, so each halving of the span takes
  equally long. `requestAnimationFrame` drives it; a wheel or drag stops it; people who
  ask their system for reduced motion get the jump without the animation.
- **Keyboard**: + / − zoom by 2, ← / → pan a fifth of the view, 0 shows everything, Esc
  closes the panel. Keys with Ctrl/Cmd/Alt and keys typed into text fields are left alone.
  Double-click to zoom in comes from d3-zoom.
- All the maths (`currentEra`, `interpolateRange`, `centredRange`, `rangeForKey`,
  `overviewWindow`) are pure functions with unit tests; the UI files only wire them up.

## Why

- `d3-transition` is already installed as part of d3-zoom, but using it directly would
  add it to `package.json`. The animation we need is ~20 lines and easy to test.
- A log-scale zoom keeps you oriented: a straight-line zoom from 5,000 to 10 years rushes
  through the wide views and crawls at the end.
- Dragging the overview moves without animation, so the view follows the pointer directly.

## Lessons

- Two quick edits to `style.css` within a second left Vite serving the first version;
  saving the file again fixed it. If styles look stale in the dev server, re-save.
