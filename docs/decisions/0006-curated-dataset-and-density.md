# 0006: Curated dataset of 78 events, judged relative to their era

Date: 2026-12-10 · Status: accepted · Milestone: M5

## Decision

- Significance follows a written scale (`docs/significance.md`): five levels with examples,
  judged **relative to the event's era**, lower score when in doubt.
- The dataset grew from 51 to 78 events. All 27 candidates in `docs/candidates.md` were
  accepted by the owner. They fill two gaps (2500–600 BCE and 700–1200 CE) and add history
  outside Europe: the Indus Valley, Shang China, Persia, the Abbasids, Song China, the Maya,
  Mali, the Inca, the Mughals, the Atlantic slave trade, Haiti, Meiji Japan and
  decolonisation. The Code of Hammurabi and the Bronze Age collapse were raised from 3 to 4.
- `tests/dataset.test.ts` turns the balance goals into rules: each era view shows at least
  5 events (at most 25), and every 500-year window after 3000 BCE has an event of
  significance 4 or more.
- **The ancient world view only needs 1 event.** It spans 2,800 years, so only significance
  5 passes the filter. The owner decided that a sparser start of the timeline is fine, so
  we keep the fixed thresholds from DESIGN.md §4 instead of an adaptive rule.
- Validation is stricter: titles ≤ 40 characters, summaries ≤ 200, https sources, the
  Wikipedia source must match the `wikipedia` field, Wikidata ids look like `Q42`.

## Why

- A written scale makes scores consistent and gives the Wikidata script (M6) something to
  aim for.
- Testing the data, not just the code, keeps the balance from slowly getting worse as
  events are added.
- Fixed thresholds are predictable: the significance ladder in the header means the same
  thing everywhere. The data was the real problem, and fixing it was enough for every
  era view except the ancient one.

## Consequences

- When zoomed out over the ancient world, only "Writing is invented in Sumer" shows; zoom in
  to about 2,000 years and the Indus Valley, Akkad, Egypt and others appear.
- If the start of the timeline feels too empty later, the options are: more significance-5
  events in antiquity (hard to justify by the scale) or an adaptive threshold that picks the
  highest significance still giving ~6 events in view.
