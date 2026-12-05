import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Memory Mongo servers can be slow to start under parallel test load.
    env: { MONGOMS_STARTUP_TIMEOUT: "30000" },
    include: ["src/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    exclude: ["**/node_modules/**", "**/.git/**", "**/dist/**"],
  },
});
