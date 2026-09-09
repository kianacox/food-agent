import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "agent/**/*.{test,spec}.ts",
      "backend/**/*.{test,spec}.ts",
      // The eval tier itself is gated (vitest.eval.config.ts); its own unit
      // tests cost nothing and run here.
      "evals/**/*.{test,spec}.ts",
      // The browser code is plain JS; its pure helpers are tested in node.
      "frontend/**/*.{test,spec}.js",
    ],
    passWithNoTests: true,
  },
});
