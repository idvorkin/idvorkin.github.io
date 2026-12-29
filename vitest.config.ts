import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "happy-dom",
      include: ["src/__tests__/**/*.{test,spec}.{js,ts}"],
      coverage: {
        provider: "v8",
        reporter: ["text", "json", "html"],
        exclude: [
          "node_modules/",
          "src/vendor/",
          "src/__tests__/",
          "assets/",
          "_site/",
          "tests/",
          "*.config.ts",
          "*.setup.ts",
        ],
      },
      globals: true,
      setupFiles: ["./vitest.setup.ts"],
      // Wall-clock milliseconds, there to end a hung test. On a loaded computer
      // the heaviest tests need more than the default 5 seconds.
      testTimeout: 30_000,
    },
  }),
);
