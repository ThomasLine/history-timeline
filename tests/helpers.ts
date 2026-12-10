import type { TimelineEvent } from '../src/timeline/types.ts';

/** Build a test event with sensible defaults; override only what the test cares about. */
export function makeEvent(overrides: Partial<TimelineEvent> & { id: string }): TimelineEvent {
  return {
    title: overrides.id,
    start: 0,
    end: null,
    precision: 'year',
    significance: 3,
    category: 'politics',
    summary: 'Test.',
    sources: [{ name: 'Test', url: 'https://example.org' }],
    wikidata: null,
    wikipedia: null,
    ...overrides,
  };
}
