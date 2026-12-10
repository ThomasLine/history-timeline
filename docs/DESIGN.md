# History Timeline: Design Spec

Status: **draft, iterating**. Prototype: see `prototype/index.html`

## 1. Goal

Give a quick overview of world history from the origin of writing (~3200 BCE) to today.
It is not meant to explain everything: short summaries plus links to sources.

Learning goals for the owner: history, building a web app, using public APIs
(Wikipedia / Wikidata), AI-assisted development best practice.

## 2. Scope decisions

| Decision   | Choice                                  |
| ---------- | --------------------------------------- |
| Coverage   | World history                           |
| Time range | ~3200 BCE → present                     |
| Layout     | One single timeline (no parallel lanes) |
| Language   | English                                 |
| Sources    | Wikipedia (summaries), Wikidata (facts) |

## 3. Data model

One event (or period) per entry in `data/events.json`:

```json
{
  "id": "Q8698",
  "title": "Fall of the Western Roman Empire",
  "start": 476.67,
  "end": null,
  "precision": "year",
  "significance": 5,
  "category": "politics",
  "summary": "One or two sentences in our own words.",
  "sources": [{ "name": "Wikipedia", "url": "https://en.wikipedia.org/wiki/..." }],
  "wikidata": "Q8698",
  "wikipedia": "Fall_of_the_Western_Roman_Empire"
}
```

| Field          | Type           | Notes                                                 |
| -------------- | -------------- | ----------------------------------------------------- |
| `id`           | string         | Unique. Use the Wikidata ID when one exists.          |
| `title`        | string         | Short label shown on the timeline.                    |
| `start`        | number         | Decimal year. Negative = BCE (−44 = 44 BCE).          |
| `end`          | number \| null | Set for periods (rendered as bands), null for points. |
| `precision`    | enum           | `day` / `month` / `year` / `decade` / `century`.      |
| `significance` | 1–5            | 5 = world-defining, 1 = detail. See §4.               |
| `category`     | enum           | Used for colour only (one line, no lanes).            |
| `summary`      | string         | Short, own words. The full text is fetched live.      |
| `sources`      | array          | At least one.                                         |
| `wikidata`     | string \| null | Key for API lookups.                                  |
| `wikipedia`    | string \| null | English article title for the summary API.            |

Categories: `politics`, `war`, `science`, `culture`, `religion`, `economy`, `exploration`,
`disaster` (pandemics, collapses, natural disasters; added in M4).

## 4. Level of detail (core logic)

Which events are shown depends on the **visible time span** (years on screen):

| Visible span | Minimum significance |
| ------------ | -------------------- |
| > 2000 years | 5                    |
| 500–2000     | 4                    |
| 100–500      | 3                    |
| 20–100       | 2                    |
| < 20         | 1 (everything)       |

After filtering, apply a **collision rule**: if two labels would overlap on screen, keep
the more significant one (tie-break: the longer-lasting one, then the earlier one). The
hidden one reappears when you zoom in far enough.

Both steps are pure functions: `(events, viewport) => visibleEvents`. They are fully
unit-tested.

**Known challenge:** far more data exists for modern times than for antiquity. The
significance scores should be judged _relative to their era_, so the ancient world doesn't
look empty. Done in M5: see `docs/significance.md` for the scale and
`tests/dataset.test.ts` for the density rules (decision 0006).

## 5. Layout & interaction

Validated in the clickable prototype (v2). Everything is stacked vertically, so the
horizontal timeline always gets the full screen width:

1. **Top bar:** title, zoom-level indicator (visible range + significance ladder), help,
   and a search box for events or a year (M8, decision 0009).
2. **Timeline:** fills the remaining height. Point events above the axis, periods as
   bands below it.
3. **Navigation strip:** era shortcuts (Ancient world, Classical, Middle Ages, Early modern,
   Modern, 20th century, All) and an **overview strip** with all of history and the current
   view as a draggable window.
4. **Detail strip:** the selected event (title, date, significance, summary, Wikipedia
   extract, sources, "Zoom to this").

- **Mouse wheel:** zoom, anchored at the cursor position. Trackpad sideways scroll pans.
- **Drag:** pan. **Pinch:** zoom on touch screens.
- **Click an event or a band:** show it in the detail strip.
- **Double-click empty space:** zoom in there.
- **Keyboard:** + / − zoom, arrow keys pan, 0 shows everything, / searches, Esc clears
  selection.
- Labels are pushed inward so they never leave the screen edge.
- **URL:** the view and selected event live in the hash (`#from=…&to=…&event=…`), so a
  view can be bookmarked or shared, and Back/Forward work (M9, decision 0010).
- **Axis labels** adapt to zoom: millennia → centuries → decades → years → months.
- Zoom limits: from the whole range down to about 1 month.

## 6. APIs

- **Wikipedia REST:** `https://en.wikipedia.org/api/rest_v1/page/summary/{title}` is
  fetched on click for the side panel. Cache responses in memory.
- **Wikidata SPARQL:** `https://query.wikidata.org/sparql` is used in an offline script
  (`scripts/`), not in the browser, to expand the dataset. The number of Wikipedia language
  editions (sitelinks) is a candidate for automatic significance.

## 7. Data strategy

1. Hand-curate ~50 events (significance 4–5) to learn the history and test the design.
   Done in M5: 78 events, reviewed by the owner, scored with `docs/significance.md`.
2. Then build a Wikidata script that proposes more events. The owner reviews them before
   they are merged into `events.json`. Done in M6: `npm run data:suggest` and
   `npm run data:check` (decision 0007); 20 suggestions accepted, 98 events in total.

## 8. Milestones

- **M0** Repo setup: Vite + TS, Vitest, ESLint/Prettier, git, CLAUDE.md
- **M1** Static timeline with 20 hardcoded events, wheel zoom + pan
- **M2** Level-of-detail filter + collision rule (with tests)
- **M3** Side panel with live Wikipedia summary
- **M4** Periods rendered as bands
- **M5** Curated dataset of ~50 events
- **M6** Wikidata script for dataset expansion
- **M7** Deploy (e.g. GitHub Pages)

## 9. Decided

- [x] Visual style: **Museum** (stone ground #ece6dc, ink #20282b, teal accent #1f6f78,
      Libre Caslon Text for headings and labels, Source Sans 3 for UI text).
- [x] Periods as bands below the axis: works well.
- [x] Detail panel at the bottom, not the side (a side panel steals width from a
      horizontal timeline).
- [x] Navigation aids: overview strip + era shortcuts, built in M7 with animated jumps
      and keyboard shortcuts (decision 0008).
- [x] Periods and points never share space: points stack in rows above the axis, periods
      in rows below it. Each side has its own collision rule (see decisions 0003 and 0005).
- [x] Category `disaster` added (M4) for pandemics and collapses.
- [x] Pinch zoom works on touch screens (d3-zoom, since M1); the layout adapts to phone
      width. Not yet tested on a real device.
- [x] Significance thresholds in §4 stay fixed (M5). A sparser ancient world is fine; the
      data was rebalanced instead (decision 0006).

## 10. Open questions

- [ ] Months on the axis and zooming down to ~1 month (§5): the view stops at 2 years today.
- [ ] Typo-tolerant search (decision 0009).
- [x] Hosting: on GitHub Pages at https://thomasline.github.io/history-timeline/,
      deployed by GitHub Actions on every push to `main` (M10, decision 0011).
