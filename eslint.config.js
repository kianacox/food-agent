import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["dist", "node_modules", "coverage", ".claude", ".vercel"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // The frontend runs in the browser, not in node.
    files: ["frontend/**/*.js"],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        fetch: "readonly",
        getComputedStyle: "readonly",
        requestAnimationFrame: "readonly",
        console: "readonly",
      },
    },
  },
);
