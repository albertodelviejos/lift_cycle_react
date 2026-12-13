const base = require('./jest.config');

/**
 * Checks against the REAL Supabase project, with a throwaway account given in E2E_EMAIL and
 * E2E_PASSWORD. Never part of `npm test`. See e2e/README.md.
 */
/** @type {import('jest').Config} */
module.exports = {
  ...base,
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/'],
  testMatch: ['<rootDir>/e2e/**/*.e2e.ts'],
  testEnvironment: '<rootDir>/e2e/environment.js',
  testTimeout: 30000,
  maxWorkers: 1,
  // supabase-js keeps timers for a client's lifetime; don't wait for them after the run.
  forceExit: true,
};
