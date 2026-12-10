import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { validateEvents } from '../src/timeline/events.ts';
import {
  dateToDecimalYear,
  decimalYearToDate,
  formatEventDate,
  formatPeriod,
  formatWhen,
  formatYear,
} from '../src/timeline/format.ts';
import { makeEvent } from './helpers.ts';

describe('formatPeriod', () => {
  it('writes a CE range with one dash', () => {
    expect(formatPeriod(1939, 1945, 'year')).toBe('1939–1945');
  });

  it('writes BCE once when both ends are BCE', () => {
    expect(formatPeriod(-336, -323, 'year')).toBe('336–323 BCE');
  });

  it('marks only the BCE end when a period crosses into the common era', () => {
    expect(formatPeriod(-202, 220, 'year')).toBe('202 BCE – 220');
  });

  it('adds "c." for decade and century precision', () => {
    expect(formatPeriod(1400, 1600, 'century')).toBe('c. 1400–1600');
    expect(formatPeriod(-2686, -2181, 'century')).toBe('c. 2686–2181 BCE');
  });

  it('shows full dates for day precision', () => {
    expect(formatPeriod(dateToDecimalYear(1939, 9, 1), dateToDecimalYear(1945, 9, 2), 'day')).toBe(
      '1 September 1939 – 2 September 1945',
    );
  });

  it('shows one year when start and end fall in the same year', () => {
    expect(formatPeriod(1916.5, 1916.9, 'year')).toBe('1916');
  });

  it('uses the year a fractional end falls in', () => {
    // The Roman Empire ends on 4 September 476, stored as 476.675.
    expect(formatPeriod(-27, 476.675, 'year')).toBe('27 BCE – 476');
  });
});

describe('formatWhen', () => {
  it('uses a single date for points and a range for periods', () => {
    expect(formatWhen(makeEvent({ id: 'a', start: 1066, precision: 'year' }))).toBe('1066');
    expect(formatWhen(makeEvent({ id: 'b', start: 1206, end: 1368, precision: 'year' }))).toBe(
      '1206–1368',
    );
  });
});

describe('periods in the dataset', () => {
  // Spot checks on the real data: tricky BCE ranges and full-date wars.
  const expected: Record<string, string> = {
    'old-kingdom-egypt': 'c. 2686–2181 BCE',
    'alexander-conquests': '336–323 BCE',
    'han-dynasty': '202 BCE – 220',
    'roman-empire': '27 BCE – 476',
    'magellan-expedition': '20 September 1519 – 6 September 1522',
    'world-war-i': '28 July 1914 – 11 November 1918',
    'world-war-ii': '1 September 1939 – 2 September 1945',
    'covid-19-pandemic': '11 March 2020 – 5 May 2023',
  };

  it('formats each checked period correctly', () => {
    const byId = new Map(validateEvents(rawEvents).map((e) => [e.id, e]));
    for (const [id, text] of Object.entries(expected)) {
      expect(`${id}: ${formatWhen(byId.get(id)!)}`).toBe(`${id}: ${text}`);
    }
  });
});

describe('formatYear', () => {
  it('labels negative years as BCE', () => {
    expect(formatYear(-44)).toBe('44 BCE');
    expect(formatYear(-3200)).toBe('3200 BCE');
  });

  it('labels positive years without a suffix', () => {
    expect(formatYear(1492)).toBe('1492');
  });

  it('drops the fraction of a decimal year', () => {
    // 1492.78 is 12 October 1492: still the year 1492.
    expect(formatYear(1492.78)).toBe('1492');
    // -43.8 lies inside 44 BCE (March 15 is about 0.2 into the year).
    expect(formatYear(-43.8)).toBe('44 BCE');
  });

  it('labels the boundary between 1 BCE and 1 CE as 0', () => {
    expect(formatYear(0)).toBe('0');
  });
});

describe('dateToDecimalYear / decimalYearToDate', () => {
  it('puts 1 January just after the start of the year', () => {
    expect(dateToDecimalYear(2000, 1, 1)).toBeCloseTo(2000.0014, 4);
  });

  it('works for BCE years', () => {
    // 15 March 44 BCE: 73 full days into year −44.
    expect(dateToDecimalYear(-44, 3, 15)).toBeCloseTo(-43.799, 3);
  });

  it('round-trips every day of the year', () => {
    for (const year of [-44, 0, 1492]) {
      for (let month = 1; month <= 12; month++) {
        for (const day of [1, 15, 28]) {
          expect(decimalYearToDate(dateToDecimalYear(year, month, day))).toEqual({
            year,
            month,
            day,
          });
        }
      }
    }
  });

  it('survives rounding to 3 decimals, as stored in events.json', () => {
    const rounded = Math.round(dateToDecimalYear(1492, 10, 12) * 1000) / 1000;
    expect(decimalYearToDate(rounded)).toEqual({ year: 1492, month: 10, day: 12 });
  });
});

describe('formatEventDate', () => {
  it('formats each precision', () => {
    expect(formatEventDate(dateToDecimalYear(-44, 3, 15), 'day')).toBe('15 March 44 BCE');
    expect(formatEventDate(dateToDecimalYear(1916, 7, 1), 'month')).toBe('July 1916');
    expect(formatEventDate(1066, 'year')).toBe('1066');
    expect(formatEventDate(1440, 'decade')).toBe('c. 1440');
    expect(formatEventDate(-3200, 'century')).toBe('c. 3200 BCE');
  });

  // The real dates of the day-precision events, as a check on the numbers in events.json.
  const knownDates: Record<string, string> = {
    'assassination-of-caesar': '15 March 44 BCE',
    'fall-of-western-rome': '4 September 476',
    'charlemagne-crowned': '25 December 800',
    'magna-carta': '15 June 1215',
    'fall-of-constantinople': '29 May 1453',
    'columbus-americas': '12 October 1492',
    'vasco-da-gama-india': '20 May 1498',
    reformation: '31 October 1517',
    'us-independence': '4 July 1776',
    'norway-constitution': '17 May 1814',
    'origin-of-species': '24 November 1859',
    'norway-union-dissolved': '7 June 1905',
    'franz-ferdinand': '28 June 1914',
    'russian-revolution': '7 November 1917',
    sputnik: '4 October 1957',
    'moon-landing': '20 July 1969',
    'east-west-schism': '16 July 1054',
    'norman-conquest': '14 October 1066',
    'meiji-restoration': '3 January 1868',
    'united-nations-founded': '24 October 1945',
    'india-pakistan-independence': '15 August 1947',
    'peoples-republic-of-china': '1 October 1949',
    'aids-first-reported': '5 June 1981',
    'fall-of-berlin-wall': '9 November 1989',
  };

  it('gives the right date for every day-precision point event in the dataset', () => {
    const dayEvents = validateEvents(rawEvents).filter(
      (e) => e.precision === 'day' && e.end === null,
    );
    expect(dayEvents.map((e) => e.id).sort()).toEqual(Object.keys(knownDates).sort());
    for (const e of dayEvents) {
      expect(`${e.id}: ${formatEventDate(e.start, e.precision)}`).toBe(
        `${e.id}: ${knownDates[e.id]}`,
      );
    }
  });
});
