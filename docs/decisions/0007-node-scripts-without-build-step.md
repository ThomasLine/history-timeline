# 0007: Data scripts run as TypeScript in Node, without a build step

Date: 2026-12-10 · Status: accepted · Milestone: M6

## Decision

- Scripts in `scripts/` are TypeScript, run directly with Node (`node scripts/x.ts`).
  Node 22.18+ strips type annotations itself, so no extra tool is needed.
- Node only finds a file if the import names it fully, so every relative import in the
  project ends in `.ts` (`'./types.ts'`, not `'./types'`). `tsconfig.json` allows this with
  `allowImportingTsExtensions`, and `erasableSyntaxOnly` makes `tsc` reject TypeScript
  features Node cannot strip (such as `enum`).
- The scripts reuse the app's own code (`validateEvents`, `dateToDecimalYear`), so the
  data rules live in one place.
- The few Node APIs the scripts use are declared by hand in `scripts/node-globals.d.ts`
  instead of adding `@types/node`.

## Why

- The alternative, the `tsx` package, would be a new dependency doing something Node now
  does on its own.
- One extra `.ts` on each import is a small, mechanical price; Vite and Vitest accept both.
- The hand-written declarations keep the "no new dependencies" rule. They are worth
  replacing with `@types/node` if the scripts start using more of Node.
