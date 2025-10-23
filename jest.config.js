const config = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js", "**/tests/**/*.spec.js"],
  moduleFileExtensions: ["js", "json", "node"],
  testPathIgnorePatterns: ["/node_modules/", "/dist/"],
  clearMocks: true,
  collectCoverage: true,
  verbose: true,
  transformIgnorePatterns: ["/node_modules/"],
  setupFilesAfterEnv: ["./jest.setup.js"],
  transform: {
    "^.+\\.jsx?$": "babel-jest",
  },
};

export default config;
