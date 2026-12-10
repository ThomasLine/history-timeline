import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import rawEvents from '../data/events.json';
import { validateEvents } from './timeline/events';
import { formatYear } from './timeline/format';
import { renderTimeline } from './timeline/render';
import { MAX_ZOOM, TIME_MAX, TIME_MIN } from './timeline/scale';
import './style.css';

const events = validateEvents(rawEvents);

const figure = document.querySelector<HTMLElement>('#figure')!;
const rangeLabel = document.querySelector<HTMLElement>('#range')!;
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
  renderTimeline({ svg, x, width, height }, events);

  const [start, end] = x.domain() as [number, number];
  const span = end - start;
  rangeLabel.textContent = `${formatYear(start)} – ${formatYear(end)} · ${Math.round(span).toLocaleString('en')} years`;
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

// Redraw whenever the figure changes size (window resize, phone rotation).
new ResizeObserver(resize).observe(figure);
