import type { WikipediaSummary } from '../api/wikipedia.ts';
import { formatWhen } from '../timeline/format.ts';
import type { TimelineEvent } from '../timeline/types.ts';

export interface DetailPanelOptions {
  getSummary: (title: string) => Promise<WikipediaSummary>;
  onZoomTo: (event: TimelineEvent) => void;
  onClose: () => void;
  /** A link that opens the timeline at this event. */
  linkTo: (event: TimelineEvent) => string;
}

/** Create an element with a class and (plain) text. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  // textContent, never innerHTML: text from outside (Wikipedia, our JSON) is shown
  // as text and can never run as code on the page.
  if (text) node.textContent = text;
  return node;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The detail strip at the bottom of the page (docs/DESIGN.md §5).
 * Call `show(event)` to fill it, `show(null)` for the empty state.
 */
/**
 * "Copy link": puts a link to the event on the clipboard and says "Copied" for a moment.
 * The clipboard API only works on https or localhost, and can be refused; then the
 * button says so instead of failing silently.
 */
function copyLinkButton(url: string): HTMLButtonElement {
  const button = el('button', '', 'Copy link');
  button.type = 'button';
  let timer = 0;
  button.addEventListener('click', () => {
    navigator.clipboard
      .writeText(url)
      .then(() => (button.textContent = 'Copied ✓'))
      .catch(() => (button.textContent = "Couldn't copy"))
      .finally(() => {
        clearTimeout(timer);
        timer = window.setTimeout(() => (button.textContent = 'Copy link'), 2000);
      });
  });
  return button;
}

export function createDetailPanel(root: HTMLElement, options: DetailPanelOptions) {
  let current: TimelineEvent | null = null;

  function showEmpty(): void {
    root.replaceChildren(el('p', 'empty', 'Click an event on the timeline to see what happened.'));
  }

  function show(event: TimelineEvent | null): void {
    current = event;
    if (!event) {
      showEmpty();
      return;
    }

    // Left column: what and when.
    const meta = el('p', 'meta');
    const dot = el('span', 'dot');
    dot.style.background = `var(--c-${event.category})`;
    meta.append(dot, `${capitalise(event.category)} · ${formatWhen(event)}`);

    const significance = el('div', 'sig');
    significance.setAttribute('aria-label', `Significance ${event.significance} of 5`);
    for (let i = 1; i <= 5; i++) {
      significance.append(el('i', i <= event.significance ? 'on' : ''));
    }
    significance.append(el('span', '', `Significance ${event.significance} of 5`));

    const heading = el('div');
    heading.append(meta, el('h2', '', event.title), significance);

    // Middle column: our summary and the live Wikipedia extract.
    const extract = el('p', 'extract loading', 'Loading Wikipedia summary…');
    const text = el('div');
    text.append(el('p', 'summary', event.summary), extract);

    // Right column: actions and sources.
    const actions = el('div', 'actions');
    const zoomButton = el('button', 'primary', 'Zoom to this');
    zoomButton.type = 'button';
    zoomButton.addEventListener('click', () => options.onZoomTo(event));
    actions.append(zoomButton, copyLinkButton(options.linkTo(event)));
    for (const source of event.sources) {
      const link = el('a', '', `${source.name} ↗`);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener';
      actions.append(link);
    }

    const close = el('button', 'close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close details');
    close.addEventListener('click', options.onClose);

    const layout = el('div', 'detail');
    layout.append(heading, text, actions);
    root.replaceChildren(close, layout);

    if (!event.wikipedia) {
      extract.remove();
      return;
    }
    options
      .getSummary(event.wikipedia)
      .then((summary) => {
        // If another event was selected while we waited, this answer is stale: drop it.
        if (current !== event) return;
        extract.className = 'extract';
        extract.textContent = summary.extract;
        const credit = el('span', 'credit', ' From Wikipedia.');
        extract.append(credit);
      })
      .catch(() => {
        if (current !== event) return;
        extract.className = 'extract error';
        extract.textContent =
          "Couldn't load the Wikipedia summary. The link to the article still works.";
      });
  }

  showEmpty();
  return { show };
}
