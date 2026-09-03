import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "agent/**/*.{test,spec}.ts",
      "backend/**/*.{test,spec}.ts",
      // The browser code is plain JS; its pure helpers are tested in node.
      "frontend/**/*.{test,spec}.js",
    ],
    passWithNoTests: true,
  },
});
