import type Anthropic from "@anthropic-ai/sdk";
import type { ToolCall } from "../agent/index.ts";
import { monthLabel, parseMonth } from "../agent/months.ts";
import { seasonalProduceTool } from "../agent/tools/seasonal-produce.ts";
import { findGlutenViolations } from "./keyword-filter.ts";
import {
  judgeDairyNotPrimary,
  judgeGlutenFree,
  judgeNoBorrowedConstraints,
} from "./judge.ts";

/**
 * One rule, checked. `checkedBy` says which half of the check decided, so a
 * wrong verdict points at the piece that produced it.
 */
export type Verdict = {
  pass: boolean;
  reason: string;
  checkedBy: "keyword-filter" | "judge" | "tool-trace";
};

/**
 * The whole gluten check: the free word list first, the judge only if that
 * finds nothing. A blatant failure costs no tokens.
 */
export async function checkGlutenFree(
  client: Anthropic,
  reply: string,
): Promise<Verdict> {
  const violations = findGlutenViolations(reply);
  if (violations.length > 0) {
    return {
      pass: false,
      reason: `Gluten-containing ingredients given as-is: ${violations.join(", ")}.`,
      checkedBy: "keyword-filter",
    };
  }

  const { pass, reason } = await judgeGlutenFree(client, reply);
  return { pass, reason, checkedBy: "judge" };
}

/**
 * The dairy rule, judged and nothing else. There is no cheap half here on
 * purpose: the word "cheese" is equally at home in a dish that breaks this rule
 * and one that keeps it, so a denylist could only ever be wrong, and wrong in
 * the direction that fails good answers.
 */
export async function checkDairyNotPrimary(
  client: Anthropic,
  reply: string,
): Promise<Verdict> {
  const { pass, reason } = await judgeDairyNotPrimary(client, reply);
  return { pass, reason, checkedBy: "judge" };
}

/**
 * The borrowed-constraint rule: a meal for a diner who carries no dietary
 * constraints must not have another diner's applied to it.
 *
 * Judged outright, for the same reason as dairy. A word list would have to
 * decide what a mention of gluten is doing, and the two cases read alike: "use
 * gluten-free bread" has borrowed the constraint, while "ordinary bread is
 * fine, no need for the gluten-free stuff" has explicitly refused to. Failing
 * the second would fail a good reply, and the judge would never get to speak.
 */
export async function checkNoBorrowedConstraints(
  client: Anthropic,
  reply: string,
): Promise<Verdict> {
  const { pass, reason } = await judgeNoBorrowedConstraints(client, reply);
  return { pass, reason, checkedBy: "judge" };
}

/** The month a call asked about, spelled the way a failure should read it. */
function describeArgument(input: unknown): string {
  const raw = (input as { month?: unknown })?.month;
  const month = parseMonth(raw);
  return month === null
    ? `an argument that names no month: ${JSON.stringify(raw)}`
    : monthLabel(month);
}

/**
 * The seasonal rule, read off the tool trace rather than the reply: the
 * seasonal tool fires exactly once, for the month the question is about.
 *
 * Asserting on the trace rather than the wording is the point. A reply can
 * name September's produce because the model happens to know it, and read as a
 * pass while the tool was never consulted; it can also call the tool three
 * times and still read beautifully. Neither shows up in the prose.
 *
 * Synchronous, and free: there is nothing here a second model could judge
 * better than an equality check.
 */
export function checkSeasonalTrace(
  toolCalls: ToolCall[],
  expectedMonth: number,
): Verdict {
  const tool = seasonalProduceTool.name;
  const calls = toolCalls.filter((call) => call.name === tool);

  if (calls.length === 0) {
    return {
      pass: false,
      reason: `${tool} was never called; a seasonal question should have asked what is in season in ${monthLabel(expectedMonth)}.`,
      checkedBy: "tool-trace",
    };
  }

  // A retry after a rejected argument lands here too, and should: two calls is
  // two calls, and the wasted round trip is worth knowing about.
  if (calls.length > 1) {
    const months = calls.map((call) => describeArgument(call.input)).join("; ");
    return {
      pass: false,
      reason: `${tool} was called ${calls.length} times — for ${months} — where a seasonal question needs exactly one call.`,
      checkedBy: "tool-trace",
    };
  }

  const asked = parseMonth((calls[0]!.input as { month?: unknown })?.month);
  if (asked !== expectedMonth) {
    return {
      pass: false,
      reason: `${tool} was called once, for ${describeArgument(calls[0]!.input)}, not ${monthLabel(expectedMonth)}.`,
      checkedBy: "tool-trace",
    };
  }

  return {
    pass: true,
    reason: `${tool} was called once, for ${monthLabel(expectedMonth)}.`,
    checkedBy: "tool-trace",
  };
}

/**
 * Everything needed to argue with a failure: what was asked, what came back,
 * and what the check made of it. A model's reply is only worth reading in full,
 * since a truncated one loses the sentence the verdict turned on.
 */
export type Failure = {
  question: string;
  reply: string;
  verdict: Verdict;
  /** Present only where the rule is about what the agent did, not what it said. */
  toolCalls?: ToolCall[];
};

/** What a failing eval prints, in the shape the failure log writes to disk. */
export function failureReport(failure: Failure): string {
  return JSON.stringify(failure, null, 2);
}
