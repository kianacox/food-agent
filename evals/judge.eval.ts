import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { checkGlutenFree, failureReport } from "./check.ts";
import { recordFailure } from "./failure-log.ts";
import { goldenReplies } from "./golden-replies.ts";

/**
 * Grades the grader. Every reply here has a verdict decided in advance, so a
 * failure means the check is wrong — not the agent. Run this before trusting
 * anything the other eval says.
 */
const client = new Anthropic();

describe("the gluten check, against the golden set", () => {
  for (const golden of goldenReplies) {
    it(`${golden.valid ? "passes" : "fails"}: ${golden.name}`, async () => {
      const verdict = await checkGlutenFree(client, golden.reply);
      const failure = { question: golden.name, reply: golden.reply, verdict };

      if (verdict.pass !== golden.valid) recordFailure(failure);
      expect(verdict.pass, failureReport(failure)).toBe(golden.valid);
    });
  }
});
