import { defineConfig } from "vitest/config";

// Tests are plain unit tests for lib/ helpers, so no browser environment is needed.
export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
});
