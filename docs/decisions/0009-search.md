# 0009: Search our own events and jump to a year

Date: 2026-12-10 · Status: accepted · Milestone: M8

## Decision

- A search box in the top bar searches **our own events only** (title and summary), not
  Wikipedia. It is instant, works offline and needs no API.
- Matching ignores case, accents and dash types ("East-West" finds "East–West Schism").
  Results are ranked: title starts with the query, a word in the title does, the title
  contains it, the summary contains it. Ties go to the more significant, then earlier event.
- Typing a year ("1066", "44 BCE", "300 B.C.", "AD 800", "-44") adds "Go to …" as the
  first result, which shows 100 years around it. "0" is rejected: there is no year 0.
- Choosing an event selects it, opens the panel and glides there like "Zoom to this".
- The box follows the ARIA combobox pattern: ↓ / ↑ highlight, Enter chooses (the first
  result if none is highlighted), Esc closes the list and then clears the text. A hidden
  live region announces the number of results. `/` focuses the box from anywhere.
- `searchEvents`, `parseYear` and `searchAll` are pure functions with tests.

## Why

- With ~100 events a full-text index or fuzzy matching would be more code than it's
  worth. Ranking by _where_ the text matches gives sensible results for short queries.
- Esc in the box stops there (`stopPropagation`), so it doesn't also close the panel.
- After choosing, the box gives focus back to the page so + − ← → work again.

## Not done (yet)

- Typo tolerance ("magan carta").
- Links to a view (`#1066`) for sharing.
- "Go to 44 BCE" centres on the start of the year, not its middle; half a year doesn't show
  at a 100-year span.
