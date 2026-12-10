import type { TimeRange } from '../timeline/detail.ts';
import { currentEra, type Era } from '../timeline/eras.ts';

/**
 * The "Jump to" row of era buttons (DESIGN.md §5).
 *
 * Real <button>s, so they work with the keyboard and screen readers for free.
 * `aria-pressed` marks the era on screen; `update` is called after every redraw.
 */
export function createEraButtons(
  root: HTMLElement,
  eras: readonly Era[],
  onSelect: (era: Era) => void,
) {
  const label = document.createElement('span');
  label.className = 'eras-label';
  label.textContent = 'Jump to';
  root.append(label);

  const buttons = eras.map((era) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = era.name;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => onSelect(era));
    root.append(button);
    return button;
  });

  return {
    update(range: TimeRange): void {
      const active = currentEra(range, eras);
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(eras[i] === active));
      });
    },
  };
}
