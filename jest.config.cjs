// /jest.confg.cjs

/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  // Use the ESM-compatible preset
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  // Tell ts-jest to use ESM-specific transformations
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],

  },
  // Help Jest correctly resolve .js extensions in imports...
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  setupFilesAfterEnv: ['./tests/setup.ts'],
  testMatch: ['**/tests/**/*.test.ts'],
};
