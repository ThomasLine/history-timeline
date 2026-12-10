import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import rawEvents from '../data/events.json';
import { DEFAULT_BAND_LAYOUT, layoutBands } from './timeline/bands.ts';
import { filterByDetail, minSignificance } from './timeline/detail.ts';
import { validateEvents } from './timeline/events.ts';
import { formatYear } from './timeline/format.ts';
import { DEFAULT_LAYOUT, layoutLabels } from './timeline/layout.ts';
import { createCanvasMeasurer } from './timeline/measure.ts';
import { geometry, renderTimeline } from './timeline/render.ts';
import { MAX_ZOOM, TIME_MAX, TIME_MIN } from './timeline/scale.ts';
import type { TimelineEvent } from './timeline/types.ts';
import { transformForRange, zoomRangeFor } from './timeline/zoom.ts';
import { createWikipediaClient } from './api/wikipedia.ts';
import { createDetailPanel } from './ui/panel.ts';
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

function selectEvent(event: TimelineEvent | null): void {
  if (event === selected) return;
  selected = event;
  panel.show(event);
  draw();
}

function zoomToEvent(event: TimelineEvent): void {
  const { k, x } = transformForRange(zoomRangeFor(event), width);
  // Setting the transform through d3-zoom keeps its internal state in sync, so
  // the next wheel or drag continues from here. It fires 'zoom', which redraws.
  svg.call(zoomBehavior.transform, zoomIdentity.translate(x, 0).scale(k));
}

const zoomBehavior = zoom<SVGSVGElement, unknown>()
  // From all of history (k = 1) down to MIN_SPAN years.
  .scaleExtent([1, MAX_ZOOM])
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

// Esc clears the selection and closes the panel.
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') selectEvent(null);
});

// Redraw whenever the figure changes size (window resize, phone rotation).
new ResizeObserver(resize).observe(figure);

// Web fonts load after the first draw and are wider than the fallback font,
// so measure again once they're ready.
document.fonts.ready.then(() => {
  clearCache();
  draw();
});
