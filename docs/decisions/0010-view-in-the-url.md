# 0010: The view lives in the URL hash

Date: 2026-12-10 · Status: accepted · Milestone: M9

## Decision

- The part of the URL after `#` describes what's on screen:
  `#from=-500&to=600`, `#from=1210&to=1220&event=magna-carta`, or just
  `#event=magna-carta` (zoomed to fit, like "Zoom to this").
- `parseHash` and `formatHash` (`src/timeline/url.ts`) are pure and tested. Invalid parts
  are ignored, not errors: an unknown event, text for a number, `from` after `to`.
  Years are rounded to whole years in wide views and tenths below 200 years.
- On load the view from the URL is applied before the first draw, so the page doesn't
  flash from "All" to the linked view.
- **History**: zooming and panning _replace_ the current entry, 0.3 s after you stop;
  deliberate jumps (era button, search, "Zoom to this", clicking an event) _push_ a new
  one. Back then returns to where you were before a jump, not one wheel tick back.
  Back/Forward and a hash pasted into the address bar animate to the new view.
- All of history with nothing selected keeps a clean URL without `#`.
- The tab title names the selected event; "Copy link" in the panel copies
  `…/#event=<id>`.

## Why

- A hash, not a query string (`?`): it's never sent to the server and changing it
  doesn't reload the page, which suits a static site.
- Links to just an event, not to the sender's exact view: the receiver may have a
  different screen width, and `zoomRangeFor` picks a view that fits.

## Consequences

- Sharing with others needs the app on the web (e.g. GitHub Pages): an open question.
- The header range now rounds to whole years in wide views; `formatYear` rounds down,
  so a zoom rounding error showed -500 as "501 BCE".
