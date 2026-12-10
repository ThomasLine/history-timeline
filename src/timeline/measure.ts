import type { MeasureLabel } from './layout.ts';
import type { Significance } from './types.ts';

export interface LabelFont {
  size: number;
  weight: number;
}

/**
 * Label font per significance. Rendering and measuring both read from here,
 * so the measured width always matches what is drawn.
 */
export const LABEL_FONTS: Record<Significance, LabelFont> = {
  5: { size: 17, weight: 700 },
  4: { size: 15, weight: 400 },
  3: { size: 14, weight: 400 },
  2: { size: 13, weight: 400 },
  1: { size: 13, weight: 400 },
};

export const LABEL_FONT_FAMILY = "'Libre Caslon Text', Georgia, serif";

/** Period bands use the UI font, one size for all, so labels fit inside a 22 px band. */
export const BAND_FONT: LabelFont = { size: 13, weight: 600 };
export const BAND_FONT_FAMILY = "'Source Sans 3', system-ui, sans-serif";

/**
 * Measure label widths with an off-screen canvas. Measuring is fairly slow
 * and happens on every zoom step, so results are cached per font and title.
 * Call `clearCache()` when web fonts finish loading: widths change then.
 */
export function createCanvasMeasurer(): {
  measure: MeasureLabel;
  measureBand: MeasureLabel;
  clearCache: () => void;
} {
  const context = document.createElement('canvas').getContext('2d')!;
  const cache = new Map<string, number>();

  function measureText(text: string, font: LabelFont, family: string): number {
    const css = `${font.weight} ${font.size}px ${family}`;
    const key = `${css}|${text}`;
    let width = cache.get(key);
    if (width === undefined) {
      context.font = css;
      width = context.measureText(text).width;
      cache.set(key, width);
    }
    return width;
  }

  return {
    measure: (event) =>
      measureText(event.title, LABEL_FONTS[event.significance], LABEL_FONT_FAMILY),
    measureBand: (event) => measureText(event.title, BAND_FONT, BAND_FONT_FAMILY),
    clearCache: () => cache.clear(),
  };
}
