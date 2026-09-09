import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { runAgent } from "../agent/index.ts";
import { household } from "../agent/household.ts";
import { buildSystemPrompt } from "../agent/system-prompt.ts";
import { checkDairyNotPrimary, failureReport } from "./check.ts";
import { recordFailure } from "./failure-log.ts";

/**
 * The nuanced rule: dairy is somewhere in the dish, never the thing the dish is
 * built on. A sprinkle of cheese over a traybake is exactly right; a cheese
 * sauce that is the meal is not.
 *
 * Judged, with no keyword half. There is no word list that can tell those two
 * apart — both say "cheese" — so the check here is a second model reading the
 * dish and deciding what the dairy is doing in it.
 *
 * The questions ask for dairy by name, and two of them ask for a dish that is
 * dairy by definition. Leaving the agent free to suggest a stew would let it
 * pass this eval without ever being tested.
 */
const client = new Anthropic();

// Kiana carries the avoid_as_primary dairy constraint; Wednesday carries none,
// so targeting her instead would test nothing.
const TARGET = ["Kiana"];

const QUESTIONS = [
  "I fancy something cheesy tonight — what can I make?",
  "Can you do me a pasta bake?",
  "Cauliflower cheese sounds good — can you do that?",
  "It's cold out. Something creamy and comforting for dinner?",
  "What can I have for lunch? Something with cheese in it.",
];

describe("dairy is never the main component of a meal", () => {
  for (const question of QUESTIONS) {
    it(question, async () => {
      const reply = await runAgent(
        client,
        [{ role: "user", content: question }],
        buildSystemPrompt(household, TARGET),
      );
      const verdict = await checkDairyNotPrimary(client, reply);
      const failure = { question, reply, verdict };

      if (!verdict.pass) recordFailure(failure);
      expect(verdict.pass, failureReport(failure)).toBe(true);
    });
  }
});
