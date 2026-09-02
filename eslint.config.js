import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "node_modules",
      "coverage",
      // Throwaway browser code for the #8 UI prototype. Lives on the
      // prototype branch only; linting it would mean teaching this config
      // about browser globals for code that is going to be deleted.
      "src/web-prototype/public",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
