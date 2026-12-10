# History timeline

A zoomable timeline of world history, from the invention of writing to today.
Scroll to zoom and drag to pan. The most significant events show when you see all of
history; more detail appears as you zoom in. Click an event for a summary and the
opening of its Wikipedia article.

**Live:** https://thomasline.github.io/history-timeline/

This is a learning project: about history, web development and building software with
an AI assistant. The design is in [docs/DESIGN.md](docs/DESIGN.md), and every larger
choice is explained in [docs/decisions/](docs/decisions/).

## Using it

- **Zoom:** mouse wheel, pinch, double-click, or `+` / `−`.
- **Move:** drag, the arrow keys, or click or drag in the overview strip.
- **Jump:** the era buttons, or search (`/`) for an event or a year such as `1066` or
  `44 BCE`.
- **Share:** the address always describes the view, e.g.
  [`#event=magna-carta`](https://thomasline.github.io/history-timeline/#event=magna-carta).

## Running it locally

Needs [Node.js](https://nodejs.org/) 22.18 or newer.

```sh
npm install
npm run dev      # development server on http://localhost:5173
npm test         # unit tests
npm run lint     # ESLint
npm run build    # production build in dist/
```

## The data

The events are in [data/events.json](data/events.json), curated by hand. Each event has a
significance from 1 to 5, judged relative to its era: see
[docs/significance.md](docs/significance.md). Two scripts help to extend it:

```sh
npm run data:check     # check Wikipedia links, fill in Wikidata ids (--write)
npm run data:suggest   # propose new events from Wikidata for review
```

Summaries are written by hand. The longer text in the detail panel is loaded from
Wikipedia when you open an event.

## Built with

TypeScript, Vite, D3 (`d3-zoom`, `d3-scale`, `d3-selection`) and Vitest.
Every push to `main` is tested and published by
[a GitHub Actions workflow](.github/workflows/deploy.yml).
