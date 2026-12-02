/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.test.json' }] },
  // Chạy 1 lần trước toàn bộ test: tạo/migrate database test
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  // Chạy trước mỗi file test: trỏ DATABASE_URL sang database test
  setupFiles: ['<rootDir>/tests/setupEnv.ts'],
  testTimeout: 30000,
};
