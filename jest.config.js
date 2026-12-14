/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/agents', '<rootDir>/orchestrator'],
  testMatch: ['**/*.test.ts'],
  testTimeout: 20000,
  collectCoverageFrom: ['agents/**/*.ts', 'orchestrator/src/**/*.ts', '!**/__tests__/**', '!orchestrator/src/demo/**', '!orchestrator/src/main.ts'],
  coverageReporters: ['text-summary', 'lcov'],
  // Umbral algo por debajo de la cobertura actual (~96 % líneas): evita regresiones sin bloquear cambios legítimos.
  coverageThreshold: { global: { statements: 90, branches: 80, functions: 92, lines: 93 } },
};
