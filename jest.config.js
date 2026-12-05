module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/**/*.test.js'],
  collectCoverageFrom: ['src/main/timer-engine.js', 'src/main/settings-store.js'],
  clearMocks: true,
};
