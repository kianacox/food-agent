import { defineConfig } from "vitest/config";

/**
 * The gated tier. These files call the real API, so they are kept out of the
 * default suite and out of CI, and run only when someone types `npm run eval`
 * and means it.
 *
 * The seam is the same one the unit tests use — a client passed in — so the
 * only difference here is that the client is real.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["evals/**/*.eval.ts"],
    // The API key comes from .env, as it does everywhere else in this project.
    setupFiles: ["dotenv/config"],
    // A real agent turn can make several round trips before it answers.
    testTimeout: 120_000,
    // One file's worth of API calls at a time, so a slow eval cannot rate-limit
    // the others into false failures.
    fileParallelism: false,
  },
});
