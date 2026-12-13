/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/ios',
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    // expo-crypto's AES native module, replaced by its WebCrypto implementation (Node has WebCrypto).
    '^\\./ExpoCryptoAES$': '<rootDir>/node_modules/expo-crypto/build/aes/ExpoCryptoAES.web.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@test/(.*)$': '<rootDir>/test/$1',
  },
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/e2e/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts'],
};
