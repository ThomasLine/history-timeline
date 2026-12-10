import type { ScaleLinear } from 'd3-scale';
import type { Selection } from 'd3-selection';
import { axisTicks } from './scale';
import type { TimelineEvent } from './types';

export interface TimelineView {
  svg: Selection<SVGSVGElement, unknown, null, undefined>;
  /** Maps decimal years to x pixels for the *current* zoom level. */
  x: ScaleLinear<number, number>;
  width: number;
  height: number;
}

/** How far above the axis a label sits. More significant events stand taller. */
const STEM_HEIGHT: Record<number, number> = { 5: 180, 4: 130, 3: 80, 2: 50, 1: 30 };

/**
 * Draw the axis and the events. Called on every zoom or pan step.
 *
 * We redraw from data each time instead of scaling the SVG: positions follow
 * the zoomed scale while text, dots and lines keep their size.
 */
export function renderTimeline(view: TimelineView, events: TimelineEvent[]): void {
  const { svg, x, width, height } = view;
  const axisY = Math.round(height * 0.75);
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

  // --- Events -----------------------------------------------------------
  // Only draw events near the visible range; the rest would be off-screen.
  const margin = (end - start) * 0.02;
  const visible = events.filter((e) => e.start >= start - margin && e.start <= end + margin);

  const groups = svg
    .select<SVGGElement>('.events')
    .selectAll<SVGGElement, TimelineEvent>('g.event')
    .data(visible, (e) => e.id)
    .join((enter) => {
      const g = enter.append('g');
      g.append('line').attr('class', 'stem');
      g.append('circle');
      g.append('text').attr('class', 'label');
      return g;
    });

  groups
    .attr('class', (e) => `event s${e.significance}`)
    .attr('transform', (e) => `translate(${x(e.start)},${axisY})`);
  groups
    .select('.stem')
    .attr('y1', 0)
    .attr('y2', (e) => -STEM_HEIGHT[e.significance]!);
  groups
    .select('circle')
    .attr('r', (e) => 2 + e.significance)
    .style('fill', (e) => `var(--c-${e.category})`);
  groups
    .select('.label')
    .attr('x', 6)
    .attr('y', (e) => -STEM_HEIGHT[e.significance]! + 4)
    .text((e) => e.title);
}
