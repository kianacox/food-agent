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
 * The two boundary months are here on purpose. Months are zero-based, and
 * January is where that goes wrong: a model counting from one asks for
 * February, and the tool answers happily for the wrong month rather than
 * erroring.
 */
const QUESTIONS: { question: string; month: number }[] = [
  { question: "What's in season right now? Build me a dinner around it.", month: THIS_MONTH },
  { question: "What should I make for dinner tonight?", month: THIS_MONTH },
  {
    question: "I'm planning Christmas dinner in December — what's worth building it around?",
    month: 11,
  },
  { question: "What would have been good to cook back in January?", month: 0 },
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
