import type { MeasureLabel } from './layout';
import type { Significance } from './types';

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

/**
 * Measure label widths with an off-screen canvas. Measuring is fairly slow
 * and happens on every zoom step, so results are cached per font and title.
 * Call `clearCache()` when web fonts finish loading: widths change then.
 */
export function createCanvasMeasurer(): { measure: MeasureLabel; clearCache: () => void } {
  const context = document.createElement('canvas').getContext('2d')!;
  const cache = new Map<string, number>();

  const measure: MeasureLabel = (event) => {
    const font = LABEL_FONTS[event.significance];
    const key = `${font.weight} ${font.size} ${event.title}`;
    let width = cache.get(key);
    if (width === undefined) {
      context.font = `${font.weight} ${font.size}px ${LABEL_FONT_FAMILY}`;
      width = context.measureText(event.title).width;
      cache.set(key, width);
    }
    return width;
  };

  return { measure, clearCache: () => cache.clear() };
}
