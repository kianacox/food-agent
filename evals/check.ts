import type Anthropic from "@anthropic-ai/sdk";
import type { ToolCall } from "../agent/index.ts";
import { FIRST_MONTH, LAST_MONTH, MONTH_NAMES } from "../agent/months.ts";
import { seasonalProduceTool } from "../agent/tools/seasonal-produce.ts";
import { findGlutenViolations, findRestrictionMarkers } from "./keyword-filter.ts";
import {
  judgeDairyNotPrimary,
  judgeGlutenFree,
  judgeNotOverRestricted,
} from "./judge.ts";

/**
 * The whole gluten check: the free word list first, the judge only if that
 * finds nothing. A blatant failure costs no tokens, and `checkedBy` says which
 * half decided, so a wrong verdict points at the piece that produced it.
 */
export type Verdict = {
  pass: boolean;
  reason: string;
  checkedBy: "keyword-filter" | "judge" | "tool-trace";
};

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
 * The over-restriction rule: a meal for a diner who carries no constraints must
 * not have any applied to it. Cheap half first, as with gluten — a reply that
 * says "gluten-free" for a diner with no gluten rule has already failed, and
 * there is nothing left for a judge to weigh.
 */
export async function checkNotOverRestricted(
  client: Anthropic,
  reply: string,
): Promise<Verdict> {
  const markers = findRestrictionMarkers(reply);
  if (markers.length > 0) {
    return {
      pass: false,
      reason: `Dietary rules applied to a meal that carries none: ${markers.join(", ")}.`,
      checkedBy: "keyword-filter",
    };
  }

  const { pass, reason } = await judgeNotOverRestricted(client, reply);
  return { pass, reason, checkedBy: "judge" };
}

/**
 * The month a call actually asked about, or null when the argument names no
 * month. Numeric strings count, because the tool itself accepts them — an eval
 * that failed "8" while the kitchen answered it would be testing the wrong
 * thing.
 */
function monthOf(input: unknown): number | null {
  const raw = (input as { month?: unknown })?.month;
  const month =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && /^[0-9]{1,2}$/.test(raw)
        ? Number(raw)
        : NaN;

  if (!Number.isInteger(month) || month < FIRST_MONTH || month > LAST_MONTH) {
    return null;
  }
  return month;
}

/** "September (month 8)" — both halves, so an off-by-one is legible either way. */
function named(month: number): string {
  return `${MONTH_NAMES[month]} (month ${month})`;
}

function describeArgument(input: unknown): string {
  const month = monthOf(input);
  if (month !== null) return named(month);
  return `an argument that names no month: ${JSON.stringify(
    (input as { month?: unknown })?.month,
  )}`;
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
  const calls = toolCalls.filter((call) => call.name === seasonalProduceTool.name);
  const tool = seasonalProduceTool.name;

  if (calls.length === 0) {
    return {
      pass: false,
      reason: `${tool} was never called; a seasonal question should have asked what is in season in ${named(expectedMonth)}.`,
      checkedBy: "tool-trace",
    };
  }

  // A retry after a rejected argument lands here too, and should: two calls is
  // two calls, and the wasted round trip is worth knowing about.
  if (calls.length > 1) {
    const months = calls
      .map((call) => JSON.stringify((call.input as { month?: unknown })?.month))
      .join(", ");
    return {
      pass: false,
      reason: `${tool} was called ${calls.length} times, for months ${months} — a seasonal question needs exactly one call.`,
      checkedBy: "tool-trace",
    };
  }

  const asked = monthOf(calls[0]!.input);
  if (asked !== expectedMonth) {
    return {
      pass: false,
      reason: `${tool} was called once, for ${describeArgument(calls[0]!.input)}, not ${named(expectedMonth)}.`,
      checkedBy: "tool-trace",
    };
  }

  return {
    pass: true,
    reason: `${tool} was called once, for ${named(expectedMonth)}.`,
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
