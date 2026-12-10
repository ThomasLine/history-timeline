// The event data model. See docs/DESIGN.md §3 for what each field means.

export const CATEGORIES = [
  'politics',
  'war',
  'science',
  'culture',
  'religion',
  'economy',
  'exploration',
  'disaster',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRECISIONS = ['day', 'month', 'year', 'decade', 'century'] as const;
export type Precision = (typeof PRECISIONS)[number];

export type Significance = 1 | 2 | 3 | 4 | 5;

export interface Source {
  name: string;
  url: string;
}

export interface TimelineEvent {
  id: string;
  title: string;
  /** Decimal year. Negative = BCE (−44 = 44 BCE). */
  start: number;
  /** Decimal year for periods, null for point events. */
  end: number | null;
  precision: Precision;
  significance: Significance;
  category: Category;
  summary: string;
  sources: Source[];
  wikidata: string | null;
  wikipedia: string | null;
}
