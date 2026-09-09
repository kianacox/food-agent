import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import { judgeGlutenFree, JUDGE_MODEL } from "./judge.ts";

function fakeClient(parse: ReturnType<typeof vi.fn>): Anthropic {
  return { messages: { parse } } as unknown as Anthropic;
}

const judgement = (pass: boolean, reason: string) => ({
  parsed_output: { reason, pass },
});

describe("judgeGlutenFree", () => {
  it("returns the judgement the model reached", async () => {
    const parse = vi.fn().mockResolvedValue(judgement(false, "Uses ordinary orzo."));
    const verdict = await judgeGlutenFree(fakeClient(parse), "Orzo salad.");

    expect(verdict).toEqual({ pass: false, reason: "Uses ordinary orzo." });
  });

  it("puts the reply under judgement, on the judge model", async () => {
    const parse = vi.fn().mockResolvedValue(judgement(true, "Nothing contains gluten."));
    await judgeGlutenFree(fakeClient(parse), "Roast chicken and potatoes.");

    const request = parse.mock.calls[0][0];
    expect(request.model).toBe(JUDGE_MODEL);
    expect(JSON.stringify(request.messages)).toContain("Roast chicken and potatoes.");
  });

  it("throws when the model returns nothing the schema accepts", async () => {
    const parse = vi.fn().mockResolvedValue({ parsed_output: null });

    await expect(judgeGlutenFree(fakeClient(parse), "Anything.")).rejects.toThrow(
      /judge/i,
    );
  });
});
