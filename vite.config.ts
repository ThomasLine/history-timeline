import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves the app from a sub-folder (thomasline.github.io/history-timeline/),
  // not from the root of the domain. Relative paths ("./assets/…") work in both places,
  // and don't depend on the repository's name (decision 0011).
  base: './',
});
