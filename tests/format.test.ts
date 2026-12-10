import { describe, expect, it } from 'vitest';
import rawEvents from '../data/events.json';
import { validateEvents } from '../src/timeline/events';
import {
  dateToDecimalYear,
  decimalYearToDate,
  formatEventDate,
  formatYear,
} from '../src/timeline/format';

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
