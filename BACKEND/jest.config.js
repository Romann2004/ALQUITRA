// Las pruebas corren en UTC, igual que el servidor publicado.
// npm run test:argentina las repite en la zona horaria de una PC local.
process.env.TZ = process.env.TZ || 'UTC';

/** @type {import('ts-jest').JestConfigWithTsJest} **/
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  setupFiles: ['<rootDir>/tests/entorno.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.test.json' }],
  },
  collectCoverageFrom: ['src/**/*.ts', '!src/scripts/**', '!src/migraciones/**', '!src/arranque.ts'],
};
