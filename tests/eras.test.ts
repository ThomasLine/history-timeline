import { describe, expect, it } from 'vitest';
import { currentEra, ERAS } from '../src/timeline/eras.ts';
import { TIME_MAX, TIME_MIN } from '../src/timeline/scale.ts';

describe('ERAS', () => {
  it('stay inside the timeline and run forwards', () => {
    for (const era of ERAS) {
      expect(era.start, era.name).toBeGreaterThanOrEqual(TIME_MIN);
      expect(era.end, era.name).toBeLessThanOrEqual(TIME_MAX);
      expect(era.end, era.name).toBeGreaterThan(era.start);
    }
  });

  it('end with "All", which shows the whole timeline', () => {
    expect(ERAS.at(-1)).toEqual({ name: 'All', start: TIME_MIN, end: TIME_MAX });
  });
});

describe('currentEra', () => {
  it('recognises an era view, also after small rounding', () => {
    expect(currentEra({ start: 476, end: 1500 })?.name).toBe('Middle Ages');
    expect(currentEra({ start: 478.3, end: 1501.2 })?.name).toBe('Middle Ages');
  });

  it('returns null once the view has really moved', () => {
    expect(currentEra({ start: 600, end: 1624 })).toBeNull();
    expect(currentEra({ start: 1000, end: 1100 })).toBeNull();
  });

  it('tells "Modern" and "20th century" apart, though they share an end', () => {
    expect(currentEra({ start: 1900, end: 2030 })?.name).toBe('20th century');
    expect(currentEra({ start: 1750, end: 2030 })?.name).toBe('Modern');
  });
});
