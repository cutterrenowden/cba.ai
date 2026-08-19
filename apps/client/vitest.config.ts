import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.join(__dirname, "src"),
    },
  },
  // Without a React plugin, Vite/esbuild's default JSX transform is the
  // classic "React.createElement" form, which needs React in scope. Next's
  // own build pipeline handles this automatically; component tests running
  // directly under Vitest need it set explicitly here instead.
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "node",
    // Playwright specs live in e2e/ and are not Vitest tests.
    exclude: ["e2e/**", "node_modules/**", ".next/**"],
  },
});
