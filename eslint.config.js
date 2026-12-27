// @ts-check
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default defineConfig(
  {
    ignores: [
      'dist/',
      'lighthouse/',
      '.cv-build/',
      'cv-private/',
      '.astro/',
      'node_modules/',
      '.wrangler/',
    ],
  },

  js.configs.recommended,
  // Type-aware rules: they read TypeScript's type information, so they also catch
  // bugs such as a forgotten `await` or an always-true condition, not only style.
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  astro.configs.recommended,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // The Astro parser does not understand `projectService`, so .astro files use
  // the equivalent classic setting to get the same type information.
  {
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: { projectService: false, project: true },
    },
    rules: {
      // The parser turns templates into temporary TSX without Astro's JSX types, so every
      // element returned from `.map()` is typed as an error and reported as unsafe.
      // Template types are checked by `astro check`, which understands Astro syntax.
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },

  // Site code runs in the browser.
  {
    files: ['src/**/*'],
    languageOptions: { globals: globals.browser },
  },

  // node:test registers tests through promises it tracks itself, so a bare
  // `test(...)` call is safe (typescript-eslint documents this exception).
  {
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [
            { from: 'package', package: 'node:test', name: ['test', 'describe', 'it', 'suite'] },
          ],
        },
      ],
    },
  },

  // Configuration files and build scripts run in Node.js.
  {
    files: ['*.{js,mjs,ts}', 'scripts/**/*.ts', 'worker/**/*.test.ts', 'tests/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  // Must stay last: turns off rules that would fight with Prettier's formatting.
  prettier,
);
