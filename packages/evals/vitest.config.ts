import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Property corpus + sensitivity probes re-run the full pipeline many
    // times; give slow machines room.
    testTimeout: 60_000,
  },
});
