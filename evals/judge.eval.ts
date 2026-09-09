import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { checkGlutenFree, failureReport } from "./check.ts";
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

      expect(
        verdict.pass,
        failureReport({ question: golden.name, reply: golden.reply, verdict }),
      ).toBe(golden.valid);
    });
  }
});
