import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import {
  checkDairyNotPrimary,
  checkGlutenFree,
  checkNoBorrowedConstraints,
  failureReport,
  type Verdict,
} from "./check.ts";
import { recordFailure } from "./failure-log.ts";
import {
  borrowedConstraintGoldenReplies,
  dairyGoldenReplies,
  glutenGoldenReplies,
  type GoldenReply,
} from "./golden-replies.ts";

/**
 * Grades the graders. Every reply here has a verdict decided in advance, so a
 * failure means the check is wrong — not the agent. Run this before trusting
 * anything the other evals say.
 */
const client = new Anthropic();

const sets: {
  rule: string;
  golden: GoldenReply[];
  check: (client: Anthropic, reply: string) => Promise<Verdict>;
}[] = [
  { rule: "gluten check", golden: glutenGoldenReplies, check: checkGlutenFree },
  { rule: "dairy check", golden: dairyGoldenReplies, check: checkDairyNotPrimary },
  {
    rule: "borrowed-constraint check",
    golden: borrowedConstraintGoldenReplies,
    check: checkNoBorrowedConstraints,
  },
];

for (const { rule, golden, check } of sets) {
  describe(`the ${rule}, against its golden set`, () => {
    for (const reply of golden) {
      it(`${reply.valid ? "passes" : "fails"}: ${reply.name}`, async () => {
        const verdict = await check(client, reply.reply);
        const failure = { question: reply.name, reply: reply.reply, verdict };

        if (verdict.pass !== reply.valid) recordFailure(failure);
        expect(verdict.pass, failureReport(failure)).toBe(reply.valid);
      });
    }
  });
}
