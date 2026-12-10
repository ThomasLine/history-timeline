import type { TimeRange } from '../timeline/detail.ts';
import { formatYear } from '../timeline/format.ts';
import { overviewWindow, overviewX, yearAtX } from '../timeline/overview.ts';
import type { TimelineEvent } from '../timeline/types.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MILLENNIA = [-3000, -2000, -1000, 0, 1000, 2000];

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

/**
 * The overview strip (DESIGN.md §5): every event in all of history, with the current
 * view as a window. Click or drag anywhere to move the view there; the zoom level stays.
 *
 * The events only change when the strip changes size, so they are drawn in `resize`.
 * `update` runs on every zoom or pan and only moves the window.
 */
export function createOverview(
  root: HTMLElement,
  events: TimelineEvent[],
  onMoveTo: (year: number) => void,
) {
  const svg = svgEl('svg', { class: 'overview-svg', 'aria-hidden': 'true' });
  const content = svgEl('g', {});
  const view = svgEl('rect', { class: 'overview-window', y: 1, rx: 2 });
  svg.append(content, view);
  root.append(svg);

  let width = 0;
  let height = 0;
  let lastRange: TimeRange | null = null;

  function drawContent(): void {
    content.replaceChildren();
    for (const year of MILLENNIA) {
      const x = overviewX(year, width);
      content.append(svgEl('line', { class: 'grid', x1: x, x2: x, y1: 0, y2: height }));
      const label = svgEl('text', { class: 'overview-label', x: x + 4, y: 13 });
      label.textContent = formatYear(year);
      content.append(label);
    }
    for (const event of events) {
      const x = overviewX(event.start, width);
      const colour = `var(--c-${event.category})`;
      if (event.end === null) {
        // A stroke whose height grows with significance, so the big events stand out.
        const h = 4 + event.significance * 4;
        content.append(
          svgEl('line', { x1: x, x2: x, y1: height, y2: height - h, style: `stroke:${colour}` }),
        );
      } else {
        const w = Math.max(2, overviewX(event.end, width) - x);
        content.append(
          svgEl('rect', { x, y: height - 5, width: w, height: 5, style: `fill:${colour}` }),
        );
      }
    }
  }

  function update(range: TimeRange): void {
    lastRange = range;
    if (width === 0) return;
    const w = overviewWindow(range, width);
    view.setAttribute('x', String(w.x));
    view.setAttribute('width', String(w.width));
    view.setAttribute('height', String(height - 2));
  }

  // Pointer events cover mouse, pen and touch in one API. Capturing the pointer keeps
  // the drag going even when it leaves the strip.
  let dragging = false;
  const moveTo = (ev: PointerEvent) => {
    const rect = svg.getBoundingClientRect();
    onMoveTo(yearAtX(ev.clientX - rect.left, rect.width));
  };
  svg.addEventListener('pointerdown', (ev) => {
    svg.setPointerCapture(ev.pointerId);
    dragging = true;
    moveTo(ev);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (dragging) moveTo(ev);
  });
  const stop = () => {
    dragging = false;
  };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);

  new ResizeObserver(() => {
    const rect = svg.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    drawContent();
    if (lastRange) update(lastRange);
  }).observe(svg);

  return { update };
}
