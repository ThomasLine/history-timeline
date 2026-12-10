import type { ScaleLinear } from 'd3-scale';
import type { Selection } from 'd3-selection';
import type { PlacedBand } from './bands.ts';
import type { PlacedLabel } from './layout.ts';
import { formatWhen } from './format.ts';
import { BAND_FONT, BAND_FONT_FAMILY, LABEL_FONT_FAMILY, LABEL_FONTS } from './measure.ts';
import { axisTicks } from './scale.ts';
import type { TimelineEvent } from './types.ts';

export interface TimelineView {
  svg: Selection<SVGSVGElement, unknown, null, undefined>;
  /** Maps decimal years to x pixels for the *current* zoom level. */
  x: ScaleLinear<number, number>;
  width: number;
  height: number;
  /** The id of the selected event, if any. */
  selectedId: string | null;
  /** Called when the user clicks an event or presses Enter/Space on it. */
  onSelect: (event: TimelineEvent) => void;
}

/** Vertical layout of the timeline: the axis, label rows above it, band rows below it. */
export interface Geometry {
  axisY: number;
  rows: number;
  /** Baseline y of the label text in a given row (above the axis). */
  rowY: (row: number) => number;
  bandRows: number;
  /** Top y of a band in a given row (below the axis). */
  bandY: (row: number) => number;
}

const ROW_HEIGHT = 28;
const FIRST_ROW_OFFSET = 26; // from the axis up to the baseline of row 0
const TOP_MARGIN = 24; // keep the top row clear of the header
export const BAND_HEIGHT = 22;
const BAND_PITCH = 28; // band height + gap between band rows
const FIRST_BAND_OFFSET = 36; // from the axis down to row 0, below the tick labels
const BOTTOM_MARGIN = 30; // keep the last band row clear of the hint text

export function geometry(height: number): Geometry {
  // Points get a bit more room than bands: there are more of them, and labels stack higher.
  const axisY = Math.round(height * 0.62);
  const rows = Math.max(0, Math.floor((axisY - FIRST_ROW_OFFSET - TOP_MARGIN) / ROW_HEIGHT) + 1);
  const bandSpace = height - axisY - FIRST_BAND_OFFSET - BOTTOM_MARGIN;
  const bandRows = Math.max(0, Math.floor((bandSpace - BAND_HEIGHT) / BAND_PITCH) + 1);
  return {
    axisY,
    rows,
    rowY: (row) => axisY - FIRST_ROW_OFFSET - row * ROW_HEIGHT,
    bandRows,
    bandY: (row) => axisY + FIRST_BAND_OFFSET + row * BAND_PITCH,
  };
}

/** Make an element behave like a button: focusable, announced, and selectable by key. */
function asButton<D extends { event: TimelineEvent }>(
  groups: Selection<SVGGElement, D, SVGGElement, unknown>,
  view: TimelineView,
): void {
  groups
    .attr('aria-pressed', (d) => d.event.id === view.selectedId)
    .attr('aria-label', (d) => `${d.event.title}, ${formatWhen(d.event)}`)
    // d3-zoom swallows the click that ends a drag, so panning never selects anything.
    .on('click', (_, d) => view.onSelect(d.event))
    .on('keydown', (ev: KeyboardEvent, d) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        view.onSelect(d.event);
      }
    });
}

/**
 * Draw the axis, the point labels and the period bands. Called on every zoom or pan step.
 *
 * We redraw from data each time instead of scaling the SVG: positions follow
 * the zoomed scale while text, dots and lines keep their size.
 */
export function renderTimeline(
  view: TimelineView,
  geo: Geometry,
  labels: PlacedLabel[],
  bands: PlacedBand[],
): void {
  const { svg, x, width, height } = view;
  const { axisY, rowY, bandY } = geo;
  const [start, end] = x.domain() as [number, number];

  // --- Grid lines and tick labels ---------------------------------------
  // `.join()` is D3's data join: it adds, updates and removes elements so
  // there is exactly one <g> per tick. The key function (t => t.year) lets
  // D3 match a tick to the same element on the next redraw.
  const ticks = svg
    .select<SVGGElement>('.ticks')
    .selectAll<SVGGElement, ReturnType<typeof axisTicks>[number]>('g.tick')
    .data(axisTicks(start, end, width), (t) => t.year)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'tick');
      g.append('line').attr('class', 'grid');
      g.append('line').attr('class', 'tick-mark');
      g.append('text').attr('class', 'tick-label');
      return g;
    });

  ticks.attr('transform', (t) => `translate(${x(t.year)},0)`);
  ticks.select('.grid').attr('y1', 0).attr('y2', height);
  ticks
    .select('.tick-mark')
    .attr('y1', axisY)
    .attr('y2', axisY + 7);
  ticks
    .select('.tick-label')
    .attr('x', 4)
    .attr('y', axisY + 24)
    .text((t) => t.label);

  // --- Axis line --------------------------------------------------------
  svg.select('.axis').attr('x1', 0).attr('x2', width).attr('y1', axisY).attr('y2', axisY);

  // --- Point events -----------------------------------------------------
  // Each group sits at the event's position on the axis; the label's own x
  // may differ (pushed in at the screen edges), so it's drawn relative to that.
  const groups = svg
    .select<SVGGElement>('.events')
    .selectAll<SVGGElement, PlacedLabel>('g.event')
    .data(labels, (p) => p.event.id)
    .join((enter) => {
      // Each event behaves like a button: focusable with Tab, announced by screen readers.
      const g = enter.append('g').attr('tabindex', 0).attr('role', 'button');
      g.append('rect').attr('class', 'hit');
      g.append('line').attr('class', 'stem');
      g.append('circle').attr('class', 'ring');
      g.append('circle').attr('class', 'dot');
      g.append('text').attr('class', 'label');
      return g;
    });

  groups
    .attr(
      'class',
      (p) => `event s${p.event.significance}${p.event.id === view.selectedId ? ' sel' : ''}`,
    )
    .attr('transform', (p) => `translate(${p.x},${axisY})`);
  asButton(groups, view);
  // An invisible box around the label text, so the whole label is clickable, not
  // just the letters. It must stay within the label's own row (rows are 28 px apart)
  // and gap (8 px), or it would cover a neighbouring label and steal its clicks.
  groups
    .select('.hit')
    .attr('x', (p) => p.labelX - p.x - 4)
    .attr('y', (p) => rowY(p.row) - axisY - 19)
    .attr('width', (p) => p.labelWidth + 8)
    .attr('height', 25);
  groups
    .select('.stem')
    .attr('y1', 0)
    .attr('y2', (p) => rowY(p.row) - axisY + 5);
  groups.select('.ring').attr('r', (p) => 6 + p.event.significance);
  groups
    .select('.dot')
    .attr('r', (p) => 2 + p.event.significance)
    .style('fill', (p) => `var(--c-${p.event.category})`);
  groups
    .select('.label')
    .attr('x', (p) => p.labelX - p.x)
    .attr('y', (p) => rowY(p.row) - axisY)
    .style('font-family', LABEL_FONT_FAMILY)
    .style('font-size', (p) => `${LABEL_FONTS[p.event.significance].size}px`)
    .style('font-weight', (p) => LABEL_FONTS[p.event.significance].weight)
    .text((p) => p.event.title);

  // --- Period bands -----------------------------------------------------
  const bandGroups = svg
    .select<SVGGElement>('.bands')
    .selectAll<SVGGElement, PlacedBand>('g.band')
    .data(bands, (b) => b.event.id)
    .join((enter) => {
      const g = enter.append('g').attr('tabindex', 0).attr('role', 'button');
      g.append('title'); // native tooltip: shows the title even when the band has no label
      g.append('rect').attr('class', 'bar');
      g.append('text').attr('class', 'band-label');
      return g;
    });

  bandGroups.attr(
    'class',
    (b) => `band s${b.event.significance}${b.event.id === view.selectedId ? ' sel' : ''}`,
  );
  asButton(bandGroups, view);
  bandGroups.select('title').text((b) => `${b.event.title} (${formatWhen(b.event)})`);
  bandGroups
    .select('.bar')
    .attr('x', (b) => b.x1)
    .attr('y', (b) => bandY(b.row))
    .attr('width', (b) => b.x2 - b.x1)
    .attr('height', BAND_HEIGHT)
    .attr('rx', 3)
    .style('fill', (b) => `var(--c-${b.event.category})`);
  bandGroups
    .select('.band-label')
    .attr('class', (b) => `band-label ${b.label}`)
    .attr('x', (b) => b.labelX)
    .attr('y', (b) => bandY(b.row) + 16)
    .style('font-family', BAND_FONT_FAMILY)
    .style('font-size', `${BAND_FONT.size}px`)
    .style('font-weight', BAND_FONT.weight)
    .text((b) => (b.label === 'none' ? '' : b.event.title));
}
