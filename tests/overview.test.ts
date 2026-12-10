import { describe, expect, it } from 'vitest';
import { MIN_WINDOW_PX, overviewWindow, overviewX, yearAtX } from '../src/timeline/overview.ts';
import { TIME_MAX, TIME_MIN } from '../src/timeline/scale.ts';
import { centredRange } from '../src/timeline/zoom.ts';

const WIDTH = 1086; // 5,430 years → 5 years per pixel

describe('overviewX and yearAtX', () => {
  it('map the timeline onto the strip and back', () => {
    expect(overviewX(TIME_MIN, WIDTH)).toBe(0);
    expect(overviewX(TIME_MAX, WIDTH)).toBe(WIDTH);
    expect(yearAtX(overviewX(1066, WIDTH), WIDTH)).toBeCloseTo(1066);
  });

  it('keep the year inside the timeline when the pointer is dragged past the ends', () => {
    expect(yearAtX(-50, WIDTH)).toBe(TIME_MIN);
    expect(yearAtX(WIDTH + 50, WIDTH)).toBe(TIME_MAX);
  });
});

describe('overviewWindow', () => {
  it('covers the whole strip when all of history is shown', () => {
    expect(overviewWindow({ start: TIME_MIN, end: TIME_MAX }, WIDTH)).toEqual({
      x: 0,
      width: WIDTH,
    });
  });

  it('spans the view: 1,000 years is 200 px', () => {
    const w = overviewWindow({ start: 0, end: 1000 }, WIDTH);
    expect(w.x).toBeCloseTo(680);
    expect(w.width).toBeCloseTo(200);
  });

  it('is never narrower than MIN_WINDOW_PX, and stays centred on the view', () => {
    const w = overviewWindow({ start: 1000, end: 1010 }, WIDTH);
    expect(w.width).toBe(MIN_WINDOW_PX);
    expect(w.x + w.width / 2).toBeCloseTo(overviewX(1005, WIDTH));
  });

  it('stays inside the strip at the edges', () => {
    expect(overviewWindow({ start: 2025, end: 2030 }, WIDTH).x).toBe(WIDTH - MIN_WINDOW_PX);
    expect(overviewWindow({ start: TIME_MIN, end: TIME_MIN + 5 }, WIDTH).x).toBe(0);
  });
});

describe('centredRange', () => {
  it('keeps the width and centres on the year', () => {
    expect(centredRange(1000, 200)).toEqual({ start: 900, end: 1100 });
  });

  it('shifts back inside the timeline at the ends', () => {
    expect(centredRange(2020, 100)).toEqual({ start: TIME_MAX - 100, end: TIME_MAX });
    expect(centredRange(-3390, 100)).toEqual({ start: TIME_MIN, end: TIME_MIN + 100 });
  });

  it('never gets wider than the timeline', () => {
    expect(centredRange(0, 99999)).toEqual({ start: TIME_MIN, end: TIME_MAX });
  });
});
