/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>"],
  testMatch: ["**/__tests__/**/*.test.ts"],
  moduleNameMapper: {
    "^@/lib/prisma$": "<rootDir>/__tests__/__mocks__/prisma.ts",
    "^@/lib/event-logger$": "<rootDir>/__tests__/__mocks__/event-logger.ts",
    "^@/(.*)$": "<rootDir>/$1",
  },
};
module.exports = config;
