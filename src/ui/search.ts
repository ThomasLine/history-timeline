import { formatWhen, formatYear } from '../timeline/format.ts';
import type { SearchResult } from '../timeline/search.ts';

/**
 * The search box with its result list, built on the ARIA "combobox" pattern
 * (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). The ARIA attributes let a
 * screen reader announce the list and the highlighted result, while focus stays in
 * the text field:
 *
 * - the input has role="combobox", aria-expanded (is the list open?) and
 *   aria-activedescendant (the id of the highlighted option);
 * - the list has role="listbox" and each result role="option" with aria-selected.
 *
 * Keys: ↓ / ↑ move the highlight, Enter chooses (the first result if none is
 * highlighted), Esc closes the list or, if it's closed, clears the text.
 */
export function createSearch(
  root: HTMLElement,
  options: {
    search: (query: string) => SearchResult[];
    onChoose: (result: SearchResult) => void;
  },
) {
  const input = document.createElement('input');
  input.type = 'search';
  input.id = 'search-input';
  input.placeholder = 'Search events or a year';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-label', 'Search events or go to a year');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', 'search-results');
  input.setAttribute('aria-expanded', 'false');

  const list = document.createElement('ul');
  list.id = 'search-results';
  list.className = 'search-results';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Search results');
  list.hidden = true;

  // Announces the number of results; visually hidden.
  const status = document.createElement('p');
  status.className = 'visually-hidden';
  status.setAttribute('aria-live', 'polite');

  root.append(input, list, status);

  let results: SearchResult[] = [];
  let active = -1;

  function label(result: SearchResult): [string, string] {
    return result.kind === 'year'
      ? [`Go to ${formatYear(result.year)}`, 'Year']
      : [result.event.title, formatWhen(result.event)];
  }

  function render(): void {
    list.replaceChildren(
      ...results.map((result, i) => {
        const item = document.createElement('li');
        item.id = `search-result-${i}`;
        item.className = `search-result ${result.kind}`;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(i === active));
        const [title, when] = label(result);
        const titleEl = document.createElement('span');
        titleEl.className = 'search-title';
        titleEl.textContent = title;
        const whenEl = document.createElement('span');
        whenEl.className = 'search-when';
        whenEl.textContent = when;
        item.append(titleEl, whenEl);
        // mousedown would blur the input (and close the list) before the click lands.
        item.addEventListener('mousedown', (ev) => ev.preventDefault());
        item.addEventListener('click', () => choose(i));
        return item;
      }),
    );
    const open = results.length > 0;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `search-result-${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function update(): void {
    const query = input.value;
    results = query.trim() === '' ? [] : options.search(query);
    active = -1;
    status.textContent =
      query.trim() === ''
        ? ''
        : `${results.length === 0 ? 'No' : results.length} result${results.length === 1 ? '' : 's'}`;
    render();
  }

  function close(): void {
    results = [];
    active = -1;
    render();
  }

  function choose(index: number): void {
    const result = results[index];
    if (!result) return;
    input.value = '';
    status.textContent = '';
    close();
    input.blur(); // hand the keyboard back to the timeline shortcuts
    options.onChoose(result);
  }

  input.addEventListener('input', update);
  input.addEventListener('focus', () => {
    if (input.value.trim() !== '') update();
  });
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (ev) => {
    const count = results.length;
    if (ev.key === 'ArrowDown' && count > 0) {
      active = (active + 1) % count;
      render();
    } else if (ev.key === 'ArrowUp' && count > 0) {
      active = (active - 1 + count) % count;
      render();
    } else if (ev.key === 'Enter') {
      choose(active >= 0 ? active : 0);
    } else if (ev.key === 'Escape') {
      if (count > 0) close();
      else input.value = '';
    } else {
      return;
    }
    ev.preventDefault();
    // Esc in the search box shouldn't also close the detail panel.
    ev.stopPropagation();
  });

  return {
    focus(): void {
      input.focus();
      input.select();
    },
  };
}
