// The few Node APIs the data scripts use, declared by hand.
//
// The full Node type definitions (@types/node) are a separate package, and the project
// rule is "no new dependencies without asking". The scripts only read and write one file
// and look at their arguments, so a short declaration is enough. If the scripts grow,
// replacing this file with @types/node is the better choice (decision 0007).

declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function writeFileSync(path: string, data: string): void;
}

declare const process: {
  argv: string[];
  exitCode: number | undefined;
};
