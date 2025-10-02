module.exports = {
  projects: [
    {
      displayName: 'backend',
      testMatch: ['<rootDir>/apps/backend/**/*.test.ts'],
      preset: 'ts-jest',
      testEnvironment: 'node',
      setupFilesAfterEnv: ['<rootDir>/apps/backend/src/test/setup.ts'],
      collectCoverageFrom: [
        'apps/backend/src/**/*.ts',
        '!apps/backend/src/**/*.d.ts',
        '!apps/backend/src/test/**',
      ],
    },
    {
      displayName: 'cms',
      testMatch: ['<rootDir>/apps/cms/**/*.test.{ts,tsx}'],
      preset: 'ts-jest',
      testEnvironment: 'jsdom',
      setupFilesAfterEnv: ['<rootDir>/apps/cms/src/test/setup.ts'],
      moduleNameMapping: {
        '^@/(.*)$': '<rootDir>/apps/cms/src/$1',
      },
      collectCoverageFrom: [
        'apps/cms/src/**/*.{ts,tsx}',
        '!apps/cms/src/**/*.d.ts',
        '!apps/cms/src/test/**',
      ],
    },
    {
      displayName: 'asset-processor',
      testMatch: ['<rootDir>/apps/asset-processor/**/*.test.ts'],
      preset: 'ts-jest',
      testEnvironment: 'node',
      setupFilesAfterEnv: ['<rootDir>/apps/asset-processor/src/test/setup.ts'],
      collectCoverageFrom: [
        'apps/asset-processor/src/**/*.ts',
        '!apps/asset-processor/src/**/*.d.ts',
        '!apps/asset-processor/src/test/**',
      ],
    },
    {
      displayName: 'shared',
      testMatch: ['<rootDir>/packages/shared/**/*.test.ts'],
      preset: 'ts-jest',
      testEnvironment: 'node',
      collectCoverageFrom: [
        'packages/shared/src/**/*.ts',
        '!packages/shared/src/**/*.d.ts',
      ],
    },
  ],
  collectCoverageFrom: [
    'apps/**/*.{ts,tsx}',
    'packages/**/*.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/.next/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};