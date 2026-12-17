import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['build', 'coverage', 'node_modules', 'playwright-report', 'test-results', 'build-e2e'] },
  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react/prop-types': 'off',
      // Known debt, kept visible as warnings: state mutations and setState in effects
      // go away with the App.jsx state refactor (REFACTOR_PLAN.md, phase 4),
      // clickable divs and autoFocus with the UI/a11y pass (phase 6).
      'react-hooks/immutability': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/no-static-element-interactions': 'warn',
      'jsx-a11y/no-noninteractive-element-interactions': 'warn',
      'jsx-a11y/no-autofocus': 'warn',
    },
  },
  {
    files: ['**/*.test.{js,jsx}', 'src/setupTests.js', 'src/test/**'],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
  },
  {
    files: ['e2e/**', 'playwright.config.js'],
    languageOptions: { globals: { ...globals.node } },
    // Playwright fixtures are named `use`, which the hooks rules mistake for a hook.
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
  prettier,
];
