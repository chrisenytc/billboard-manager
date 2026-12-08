import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: [
        "lib/password.ts",
        "lib/jwt.ts",
        "lib/visit-count.ts",
        "lib/website-form.ts",
        "lib/user-form.ts",
        "lib/billboard-form.ts",
        "lib/image-form.ts",
        "proxy.ts",
      ],
      thresholds: {
        lines: 80,
        functions: 75,
        branches: 70,
        statements: 80,
      },
    },
  },
});
