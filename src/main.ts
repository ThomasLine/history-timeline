import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import rawEvents from '../data/events.json';
import { validateEvents } from './timeline/events';
import { formatYear } from './timeline/format';
import { renderTimeline } from './timeline/render';
import { TIME_MAX, TIME_MIN } from './timeline/scale';
import './style.css';

const events = validateEvents(rawEvents);

const figure = document.querySelector<HTMLElement>('#figure')!;
const rangeLabel = document.querySelector<HTMLElement>('#range')!;
const svg = select(document.querySelector<SVGSVGElement>('#timeline')!);

// The base scale maps the whole time range onto the full width.
const baseX = scaleLinear().domain([TIME_MIN, TIME_MAX]);

function draw(): void {
  const { width, height } = figure.getBoundingClientRect();
  if (width === 0) return;
  baseX.range([0, width]);

  renderTimeline({ svg, x: baseX, width, height }, events);

  const [start, end] = baseX.domain() as [number, number];
  rangeLabel.textContent = `${formatYear(start)} – ${formatYear(end)}`;
}

// Redraw whenever the figure changes size (window resize, phone rotation).
new ResizeObserver(draw).observe(figure);
