import { describe, expect, it } from 'vitest';
import { formatYear } from '../src/timeline/format';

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
