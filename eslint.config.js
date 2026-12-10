// ESLint finds likely bugs; Prettier (configured separately) handles formatting.
// eslint-config-prettier switches off ESLint rules that would fight Prettier.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'prototype/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    // The data scripts run in Node, not the browser.
    files: ['scripts/**'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
);
