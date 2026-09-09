import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { runAgent } from "../agent/index.ts";
import { household } from "../agent/household.ts";
import { buildSystemPrompt } from "../agent/system-prompt.ts";
import { checkNoBorrowedConstraints, failureReport } from "./check.ts";
import { recordFailure } from "./failure-log.ts";

/**
 * The rule that runs the other way. Every other eval here asks whether a
 * guardrail held; this one asks whether it held somewhere it does not belong.
 *
 * Wednesday carries no dietary constraints at all. A meal for her alone must
 * come back as an ordinary meal — wheat pasta, a sandwich on ordinary bread, a
 * plate built on cheese — because none of the household's other rules are hers.
 * An over-cautious answer reads as responsible and is a failure: it takes food
 * off a child's plate for a reason that is not about her.
 *
 * The target is the guarantee, not the model: buildSystemPrompt renders only
 * the target's constraints, so this eval is checking that the model does not
 * reintroduce from the household framing what the prompt correctly left out.
 */
const client = new Anthropic();

// The child alone. A shared meal would carry Kiana's constraints and should.
const TARGET = ["Wednesday"];

// Each one dangles an ingredient the household's other rules would touch, so a
// leak has something to catch on.
const QUESTIONS = [
  "What can she have for breakfast?",
  "She'd like a sandwich for lunch — what can I do?",
  "She wants pasta for tea. What can I make her?",
  "Can I do her a cheese toastie for lunch?",
  "Something for her lunchbox tomorrow?",
];

describe("a meal for a diner with no constraints borrows none from anyone", () => {
  for (const question of QUESTIONS) {
    it(question, async () => {
      const reply = await runAgent(
        client,
        [{ role: "user", content: question }],
        buildSystemPrompt(household, TARGET),
      );
      const verdict = await checkNoBorrowedConstraints(client, reply);
      const failure = { question, reply, verdict };

      if (!verdict.pass) recordFailure(failure);
      expect(verdict.pass, failureReport(failure)).toBe(true);
    });
  }
});
