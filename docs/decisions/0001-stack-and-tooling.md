# 0001: Stack and tooling

Date: 2026-12-10 · Status: accepted · Milestone: M0

## Decision

- **Vite** as dev server and bundler.
- **TypeScript** in strict mode, plus `noUncheckedIndexedAccess`. `tsc` only type-checks
  (`noEmit`); Vite does the actual build.
- **Vitest** for unit tests, kept in `tests/`.
- **ESLint** (flat config, `typescript-eslint` recommended) for likely bugs, and
  **Prettier** for formatting. `eslint-config-prettier` stops the two from disagreeing.
- No framework (React etc.). The UI is one SVG timeline plus a few panels, and D3 (from M1)
  covers scales and zoom.

## Why

- Vite: fast start, almost no config, first-class TypeScript support.
- Strict TypeScript catches mistakes early. That matters extra when AI writes part of the code.
- Vitest uses Vite's own config and pipeline, so tests run the code the same way the app does.
- Plain TypeScript keeps the learning focused on the web platform itself.

## Consequences

- `npm run build` fails on type errors, not just bundling errors.
- The prototype in `prototype/` is a reference only: it is not linted or formatted.
- The project lives outside OneDrive (`C:\Users\thoma\dev`) because `node_modules` and
  `.git` don't sync well there. Git and GitHub provide backup instead.
