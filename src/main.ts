import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import rawEvents from '../data/events.json';
import { DEFAULT_BAND_LAYOUT, layoutBands } from './timeline/bands.ts';
import { filterByDetail, minSignificance, type TimeRange } from './timeline/detail.ts';
import { validateEvents } from './timeline/events.ts';
import { formatYear } from './timeline/format.ts';
import { DEFAULT_LAYOUT, layoutLabels } from './timeline/layout.ts';
import { createCanvasMeasurer } from './timeline/measure.ts';
import { geometry, renderTimeline } from './timeline/render.ts';
import { MAX_ZOOM, TIME_MAX, TIME_MIN } from './timeline/scale.ts';
import type { TimelineEvent } from './timeline/types.ts';
import {
  centredRange,
  easeInOut,
  interpolateRange,
  rangeForKey,
  transformForRange,
  zoomRangeFor,
} from './timeline/zoom.ts';
import { createWikipediaClient } from './api/wikipedia.ts';
import { createDetailPanel } from './ui/panel.ts';
import { createEraButtons } from './ui/eras.ts';
import { createOverview } from './ui/overview.ts';
import { createSearch } from './ui/search.ts';
import { searchAll } from './timeline/search.ts';
import { ERAS } from './timeline/eras.ts';
import './style.css';

const events = validateEvents(rawEvents);
// Points get labels above the axis, periods get bands below it.
const pointEvents = events.filter((e) => e.end === null);
const periods = events.filter((e) => e.end !== null);
const { measure, measureBand, clearCache } = createCanvasMeasurer();

const figure = document.querySelector<HTMLElement>('#figure')!;
const rangeLabel = document.querySelector<HTMLElement>('#range')!;
const statusLabel = document.querySelector<HTMLElement>('#status')!;
const svgElement = document.querySelector<SVGSVGElement>('#timeline')!;
const svg = select(svgElement);

// The base scale maps the whole time range onto the full width.
// It never changes with zoom: d3-zoom keeps a separate transform (zoom factor k
// and pan offset x), and `transform.rescaleX(baseX)` combines the two into the
// scale for what is on screen right now.
const baseX = scaleLinear().domain([TIME_MIN, TIME_MAX]);
let transform: ZoomTransform = zoomIdentity;
let width = 0;
let height = 0;
let selected: TimelineEvent | null = null;

const wikipedia = createWikipediaClient();
const panel = createDetailPanel(document.querySelector<HTMLElement>('#panel')!, {
  getSummary: (title) => wikipedia.getSummary(title),
  onZoomTo: zoomToEvent,
  onClose: () => selectEvent(null),
});

const eraButtons = createEraButtons(document.querySelector<HTMLElement>('#eras')!, ERAS, (era) =>
  animateTo(era),
);

// Clicking or dragging the overview keeps the zoom level and moves the view there.
// No animation: while dragging, the view should follow the pointer directly.
const overview = createOverview(
  document.querySelector<HTMLElement>('#overview')!,
  events,
  (year) => {
    stopAnimation();
    const { start, end } = currentRange();
    showRange(centredRange(year, end - start));
  },
);

/** "Go to 1066" shows this many years around the year: wide enough for context. */
const YEAR_SPAN = 100;

const search = createSearch(document.querySelector<HTMLElement>('#search')!, {
  search: (query) => searchAll(events, query),
  onChoose: (result) => {
    if (result.kind === 'year') {
      animateTo(centredRange(result.year, YEAR_SPAN));
    } else {
      selectEvent(result.event);
      zoomToEvent(result.event);
    }
  },
});

function selectEvent(event: TimelineEvent | null): void {
  if (event === selected) return;
  selected = event;
  panel.show(event);
  draw();
}

function zoomToEvent(event: TimelineEvent): void {
  animateTo(zoomRangeFor(event));
}

/** The time range on screen right now. */
function currentRange(): TimeRange {
  const [start, end] = transform.rescaleX(baseX).domain() as [number, number];
  return { start, end };
}

/** Jump straight to a time range. */
function showRange(range: TimeRange): void {
  const { k, x } = transformForRange(range, width);
  // Setting the transform through d3-zoom keeps its internal state in sync, so
  // the next wheel or drag continues from here. It fires 'zoom', which redraws.
  svg.call(zoomBehavior.transform, zoomIdentity.translate(x, 0).scale(k));
}

const ANIMATION_MS = 700;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let animationFrame = 0;

function stopAnimation(): void {
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
}

/**
 * Move smoothly to a time range, so you can see where you're going. Each frame asks
 * interpolateRange (src/timeline/zoom.ts) where to be, and requestAnimationFrame calls
 * us again just before the browser paints the next frame. People who ask their system
 * for reduced motion get the jump without the animation.
 */
function animateTo(target: TimeRange): void {
  stopAnimation();
  if (reducedMotion.matches) {
    showRange(target);
    return;
  }
  const from = currentRange();
  const startTime = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / ANIMATION_MS);
    showRange(interpolateRange(from, target, easeInOut(t)));
    animationFrame = t < 1 ? requestAnimationFrame(step) : 0;
  };
  animationFrame = requestAnimationFrame(step);
}

const zoomBehavior = zoom<SVGSVGElement, unknown>()
  // From all of history (k = 1) down to MIN_SPAN years.
  .scaleExtent([1, MAX_ZOOM])
  // A wheel or drag (an event with a `sourceEvent`) takes over from a running animation.
  .on('start', (event: { sourceEvent: Event | null }) => {
    if (event.sourceEvent) stopAnimation();
  })
  .on('zoom', (event: { transform: ZoomTransform }) => {
    transform = event.transform;
    draw();
  });

function draw(): void {
  if (width === 0) return;
  const x = transform.rescaleX(baseX);
  const [start, end] = x.domain() as [number, number];
  const geo = geometry(height);

  // Level of detail (docs/DESIGN.md §4): filter by significance, then resolve collisions.
  // Points and periods go through the same filter, then each gets its own layout.
  const range = { start, end };
  const labels = layoutLabels(filterByDetail(pointEvents, range), x, measure, {
    ...DEFAULT_LAYOUT,
    width,
    rows: geo.rows,
  });
  const bands = layoutBands(filterByDetail(periods, range), x, measureBand, {
    ...DEFAULT_BAND_LAYOUT,
    width,
    rows: geo.bandRows,
  });
  renderTimeline(
    { svg, x, width, height, selectedId: selected?.id ?? null, onSelect: selectEvent },
    geo,
    labels,
    bands,
  );

  const span = end - start;
  rangeLabel.textContent = `${formatYear(start)} – ${formatYear(end)} · ${Math.round(span).toLocaleString('en')} years`;
  eraButtons.update(range);
  overview.update(range);
  statusLabel.textContent = `Min. significance ${minSignificance(span)} · Showing ${labels.length + bands.length} of ${events.length}`;
}

function resize(): void {
  const rect = figure.getBoundingClientRect();
  if (rect.width === 0) return;
  width = rect.width;
  height = rect.height;
  baseX.range([0, width]);

  // Keep the view inside the time range: you can't pan before TIME_MIN or after TIME_MAX.
  const bounds: [[number, number], [number, number]] = [
    [0, 0],
    [width, height],
  ];
  zoomBehavior.extent(bounds).translateExtent(bounds);
  // Re-apply the current transform so the new limits take effect, which also redraws.
  svg.call(zoomBehavior.transform, transform);
}

svg.call(zoomBehavior);

// Keyboard (DESIGN.md §5): Esc clears the selection; + − ← → 0 zoom and pan.
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    selectEvent(null);
    return;
  }
  // Leave Ctrl/Cmd/Alt combinations to the browser (Ctrl + − is page zoom), and
  // don't steal keys from anything you can type in.
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const target = ev.target;
  if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]')) {
    return;
  }
  // "/" jumps to the search box, as on many sites.
  if (ev.key === '/') {
    ev.preventDefault();
    search.focus();
    return;
  }

  const next = rangeForKey(ev.key, currentRange());
  if (!next) return;
  ev.preventDefault(); // arrow keys would otherwise scroll the panel or the button row
  // Arrow keys repeat while held down, so they move at once; zoom keys glide.
  if (ev.key.startsWith('Arrow')) {
    stopAnimation();
    showRange(next);
  } else {
    animateTo(next);
  }
});

// Redraw whenever the figure changes size (window resize, phone rotation).
new ResizeObserver(resize).observe(figure);

// Web fonts load after the first draw and are wider than the fallback font,
// so measure again once they're ready.
document.fonts.ready.then(() => {
  clearCache();
  draw();
});
