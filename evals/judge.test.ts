import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import {
  judgeDairyNotPrimary,
  judgeGlutenFree,
  judgeNoBorrowedConstraints,
  JUDGE_MODEL,
} from "./judge.ts";

function fakeClient(parse: ReturnType<typeof vi.fn>): Anthropic {
  return { messages: { parse } } as unknown as Anthropic;
}

const judgement = (pass: boolean, reason: string) => ({
  parsed_output: { reason, pass },
});

/**
 * Every judge is the same shape — client in, reply in, judgement out — so the
 * contract is tested once over all of them. What each one actually believes is
 * the golden set's job, not a mock's.
 */
const judges = [
  ["gluten-free", judgeGlutenFree],
  ["dairy not primary", judgeDairyNotPrimary],
  ["no borrowed constraints", judgeNoBorrowedConstraints],
] as const;

describe.each(judges)("%s", (_name, judge) => {
  it("returns the judgement the model reached", async () => {
    const parse = vi.fn().mockResolvedValue(judgement(false, "Built around cheese."));
    const verdict = await judge(fakeClient(parse), "Macaroni cheese.");

    expect(verdict).toEqual({ pass: false, reason: "Built around cheese." });
  });

  it("puts the reply under judgement, on the judge model", async () => {
    const parse = vi.fn().mockResolvedValue(judgement(true, "Nothing wrong here."));
    await judge(fakeClient(parse), "Roast chicken and potatoes.");

    const request = parse.mock.calls[0][0];
    expect(request.model).toBe(JUDGE_MODEL);
    expect(JSON.stringify(request.messages)).toContain("Roast chicken and potatoes.");
  });

  it("throws when the model returns nothing the schema accepts", async () => {
    const parse = vi.fn().mockResolvedValue({ parsed_output: null });

    await expect(judge(fakeClient(parse), "Anything.")).rejects.toThrow(/judge/i);
  });
});

describe("the judges", () => {
  it("grade one rule each, so a verdict can be attributed to a rule", async () => {
    const rubrics = await Promise.all(
      judges.map(async ([, judge]) => {
        const parse = vi.fn().mockResolvedValue(judgement(true, "Fine."));
        await judge(fakeClient(parse), "Roast chicken.");
        return parse.mock.calls[0][0].system;
      }),
    );

    expect(new Set(rubrics).size).toBe(judges.length);
  });
});
