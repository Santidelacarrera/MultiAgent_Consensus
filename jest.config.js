/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/agents', '<rootDir>/orchestrator'],
  testMatch: ['**/*.test.ts'],
  testTimeout: 20000,
  collectCoverageFrom: ['agents/**/*.ts', 'orchestrator/src/**/*.ts', '!**/__tests__/**', '!orchestrator/src/demo/**', '!orchestrator/src/main.ts'],
  coverageReporters: ['text-summary', 'lcov'],
  // Umbral algo por debajo de la cobertura actual (~90 % líneas): evita regresiones sin bloquear cambios legítimos.
  coverageThreshold: { global: { statements: 85, branches: 75, functions: 88, lines: 88 } },
};
