import type Anthropic from "@anthropic-ai/sdk";
import { findGlutenViolations } from "./keyword-filter.ts";
import { judgeGlutenFree } from "./judge.ts";

/**
 * The whole gluten check: the free word list first, the judge only if that
 * finds nothing. A blatant failure costs no tokens, and `checkedBy` says which
 * half decided, so a wrong verdict points at the piece that produced it.
 */
export type Verdict = {
  pass: boolean;
  reason: string;
  checkedBy: "keyword-filter" | "judge";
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
 * What a failing eval prints. A model's reply is only worth arguing with in
 * full — a truncated one loses the sentence the verdict turned on — so this
 * hands back the question, the whole reply and the verdict as JSON, to read or
 * to pipe somewhere.
 */
export function failureReport(failure: {
  question: string;
  reply: string;
  verdict: Verdict;
}): string {
  return JSON.stringify(failure, null, 2);
}
