import type { TimeRange } from './detail.ts';
import { MIN_SPAN, TIME_MAX, TIME_MIN } from './scale.ts';
import { centredRange } from './zoom.ts';

// The part of the URL after "#" describes what's on screen, so a view can be bookmarked
// or shared (DESIGN.md §5, decision 0010). Examples:
//
//   #from=-500&to=600                      a view
//   #from=1210&to=1220&event=magna-carta   a view with a selected event
//   #event=magna-carta                     just an event: zoom to it
//
// The hash is never sent to the server, and changing it doesn't reload the page.

export interface ViewState {
  range: TimeRange | null;
  eventId: string | null;
}

/**
 * Read a URL hash. Anything invalid is ignored rather than an error, because people
 * edit URLs by hand: an unknown event, text instead of numbers, `from` after `to`.
 * A range sticking out of the timeline is cut to it; one narrower than MIN_SPAN is
 * widened around its centre.
 */
export function parseHash(hash: string, isKnownEvent: (id: string) => boolean): ViewState {
  const params = new URLSearchParams(hash.replace(/^#/, ''));

  const eventId = params.get('event');
  const state: ViewState = {
    range: null,
    eventId: eventId !== null && isKnownEvent(eventId) ? eventId : null,
  };

  const fromText = params.get('from');
  const toText = params.get('to');
  if (fromText === null || toText === null || fromText === '' || toText === '') return state;
  const from = Math.max(Number(fromText), TIME_MIN);
  const to = Math.min(Number(toText), TIME_MAX);
  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) return state;

  state.range =
    to - from >= MIN_SPAN ? { start: from, end: to } : centredRange((from + to) / 2, MIN_SPAN);
  return state;
}

/**
 * Round a year for the URL: whole years are precise enough for a wide view, a 20-year
 * view needs tenths. Keeps URLs short and readable ("1066", not "1066.0423871").
 */
export function roundForSpan(year: number, span: number): number {
  const factor = span >= 200 ? 1 : 10;
  return Math.round(year * factor) / factor;
}

/** Write a URL hash; the reverse of parseHash. An empty state gives "". */
export function formatHash(state: ViewState): string {
  const params = new URLSearchParams();
  if (state.range) {
    const span = state.range.end - state.range.start;
    params.set('from', String(roundForSpan(state.range.start, span)));
    params.set('to', String(roundForSpan(state.range.end, span)));
  }
  if (state.eventId) params.set('event', state.eventId);
  const text = params.toString();
  return text === '' ? '' : `#${text}`;
}
