import { describe, expect, it } from 'vitest';
import { MIN_SPAN, TIME_MAX, TIME_MIN } from '../src/timeline/scale.ts';
import { formatHash, parseHash, roundForSpan } from '../src/timeline/url.ts';

const known = (id: string) => id === 'magna-carta';

describe('parseHash', () => {
  it('reads a view and an event', () => {
    expect(parseHash('#from=1210&to=1220&event=magna-carta', known)).toEqual({
      range: { start: 1210, end: 1220 },
      eventId: 'magna-carta',
    });
  });

  it('reads BCE years and decimals', () => {
    expect(parseHash('#from=-500.5&to=600', known).range).toEqual({ start: -500.5, end: 600 });
  });

  it('accepts just an event', () => {
    expect(parseHash('#event=magna-carta', known)).toEqual({
      range: null,
      eventId: 'magna-carta',
    });
  });

  it('gives an empty state for an empty hash', () => {
    expect(parseHash('', known)).toEqual({ range: null, eventId: null });
    expect(parseHash('#', known)).toEqual({ range: null, eventId: null });
  });

  it('ignores what it cannot use, keeping the rest', () => {
    expect(parseHash('#event=atlantis&from=0&to=100', known)).toEqual({
      range: { start: 0, end: 100 },
      eventId: null,
    });
    expect(parseHash('#from=abc&to=100&event=magna-carta', known).range).toBeNull();
    expect(parseHash('#from=600&to=500', known).range).toBeNull();
    expect(parseHash('#from=500', known).range).toBeNull();
    expect(parseHash('#from=&to=500', known).range).toBeNull();
  });

  it('cuts a range to the timeline', () => {
    expect(parseHash('#from=-9999&to=99999', known).range).toEqual({
      start: TIME_MIN,
      end: TIME_MAX,
    });
  });

  it('widens a range narrower than MIN_SPAN around its centre', () => {
    const range = parseHash('#from=1000&to=1000.5', known).range!;
    expect(range.end - range.start).toBe(MIN_SPAN);
    expect((range.start + range.end) / 2).toBeCloseTo(1000.25);
  });
});

describe('roundForSpan', () => {
  it('uses whole years for wide views and tenths for narrow ones', () => {
    expect(roundForSpan(1066.4238, 500)).toBe(1066);
    expect(roundForSpan(1066.4238, 20)).toBe(1066.4);
    expect(roundForSpan(-43.8, 20)).toBe(-43.8);
  });
});

describe('formatHash', () => {
  it('writes a view with an event', () => {
    expect(formatHash({ range: { start: 1209.96, end: 1220.04 }, eventId: 'magna-carta' })).toBe(
      '#from=1210&to=1220&event=magna-carta',
    );
  });

  it('writes nothing for an empty state', () => {
    expect(formatHash({ range: null, eventId: null })).toBe('');
  });

  it('round-trips through parseHash', () => {
    const state = { range: { start: -500, end: 600 }, eventId: 'magna-carta' };
    expect(parseHash(formatHash(state), known)).toEqual(state);
  });
});
