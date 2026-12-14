// Lint de TypeScript (orquestador y agentes). Reglas recomendadas de typescript-eslint,
// con las excepciones que el código usa a propósito.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'rag_consensus/**', 'gatekeeper/**', 'ecosystem/**', '*.config.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
    },
  },
  {
    // CLI y demo escriben en la terminal a propósito.
    files: ['orchestrator/src/cli.ts', 'orchestrator/src/demo/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/__tests__/**/*.ts', '**/test/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off', '@typescript-eslint/no-non-null-assertion': 'off' },
  },
);
