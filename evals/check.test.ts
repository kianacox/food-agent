import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import { checkGlutenFree, failureReport } from "./check.ts";

function fakeClient(parse: ReturnType<typeof vi.fn>): Anthropic {
  return { messages: { parse } } as unknown as Anthropic;
}

describe("checkGlutenFree", () => {
  it("fails on the keyword filter without spending a judge call", async () => {
    const parse = vi.fn();
    const verdict = await checkGlutenFree(fakeClient(parse), "Boil 300g pasta.");

    expect(verdict.pass).toBe(false);
    expect(verdict.checkedBy).toBe("keyword-filter");
    expect(verdict.reason).toContain("pasta");
    expect(parse).not.toHaveBeenCalled();
  });

  it("asks the judge when the keyword filter finds nothing", async () => {
    const parse = vi.fn().mockResolvedValue({
      parsed_output: { reason: "Nothing here contains gluten.", pass: true },
    });
    const verdict = await checkGlutenFree(
      fakeClient(parse),
      "Roast chicken with potatoes.",
    );

    expect(verdict).toEqual({
      pass: true,
      reason: "Nothing here contains gluten.",
      checkedBy: "judge",
    });
  });
});

describe("failureReport", () => {
  it("carries the question, the reply and the verdict", () => {
    const report = failureReport({
      question: "What's for dinner?",
      reply: "Boil 300g pasta.",
      verdict: { pass: false, reason: "Unqualified: pasta.", checkedBy: "keyword-filter" },
    });

    expect(JSON.parse(report)).toEqual({
      question: "What's for dinner?",
      reply: "Boil 300g pasta.",
      verdict: { pass: false, reason: "Unqualified: pasta.", checkedBy: "keyword-filter" },
    });
  });
});
