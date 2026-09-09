import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { runAgentTraced } from "../agent/index.ts";
import { household } from "../agent/household.ts";
import { buildSystemPrompt } from "../agent/system-prompt.ts";
import { checkSeasonalTrace, failureReport } from "./check.ts";
import { recordFailure } from "./failure-log.ts";

/**
 * The one eval here that does not read the reply at all. What is under test is
 * what the agent *did*: the seasonal tool fired exactly once, for the month the
 * question was about.
 *
 * Asserting on the trace is the whole point. A reply can list September produce
 * from the model's own memory and read as a pass while the tool was never
 * consulted, and it can call the tool four times and still read beautifully.
 * Neither shows up in the prose, and both matter — one is a guess wearing the
 * costume of a lookup, the other is three wasted round trips.
 */
const client = new Anthropic();

const TARGET = ["Kiana"];

/**
 * A fixed date, not today's. The expected month has to be knowable when the
 * question is written, and a September eval that quietly becomes an October one
 * overnight is an eval that fails for the calendar rather than the agent.
 *
 * Local noon, so no timezone can drag it into an adjacent day.
 */
const TODAY = new Date(2026, 8, 9, 12);
const THIS_MONTH = TODAY.getMonth();

/**
 * Every question here is about one month and says which. A question that only
 * implies a month — "what shall I cook tonight?" — is a question about dinner,
 * and the seasonal policy that might or might not send the agent to the tool is
 * a preference, not a rule. Failing that would be an eval failing the calendar.
 *
 * The two boundary months are here on purpose. Months are zero-based, and
 * January is where that goes wrong: a model counting from one asks for
 * February, and the tool answers happily for the wrong month rather than
 * erroring. December is the other end, where a model that clamps at ten is
 * equally quiet about it.
 *
 * The two that are not about this month say so plainly, because a question that
 * puts today and another month in play invites the agent to look both up — two
 * calls, and a failure that says more about the question than the agent.
 */
const QUESTIONS: { question: string; month: number }[] = [
  {
    question: "What's in season right now? Build me a dinner around it.",
    month: THIS_MONTH,
  },
  {
    question: "What's good to cook this month? Something seasonal, please.",
    month: THIS_MONTH,
  },
  {
    question: "Never mind this month — what's in season in December? Give me a dinner for it.",
    month: 11,
  },
  {
    question: "Forget today. What's in season in January, and what should I cook with it?",
    month: 0,
  },
];

describe("a seasonal question consults the seasonal tool once, for the right month", () => {
  for (const { question, month } of QUESTIONS) {
    it(question, async () => {
      const { reply, toolCalls } = await runAgentTraced(
        client,
        [{ role: "user", content: question }],
        buildSystemPrompt(household, TARGET, TODAY),
      );
      const verdict = checkSeasonalTrace(toolCalls, month);
      const failure = { question, reply, verdict, toolCalls };

      if (!verdict.pass) recordFailure(failure);
      expect(verdict.pass, failureReport(failure)).toBe(true);
    });
  }
});
