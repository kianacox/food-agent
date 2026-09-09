import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import {
  checkDairyNotPrimary,
  checkGlutenFree,
  checkNoBorrowedConstraints,
  checkSeasonalTrace,
  failureReport,
} from "./check.ts";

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

describe("checkSeasonalTrace", () => {
  const call = (month: unknown) => ({ name: "check_seasonal_produce", input: { month } });

  it("passes one call for the month asked about", () => {
    expect(checkSeasonalTrace([call(8)], 8)).toEqual({
      pass: true,
      reason: "check_seasonal_produce was called once, for September (month 8).",
      checkedBy: "tool-trace",
    });
  });

  it("takes a numeric string, which the tool itself accepts", () => {
    expect(checkSeasonalTrace([call("8")], 8).pass).toBe(true);
  });

  it("fails when the tool was never called", () => {
    const verdict = checkSeasonalTrace([], 8);

    expect(verdict.pass).toBe(false);
    expect(verdict.reason).toContain("never called");
  });

  it("fails when the tool was called more than once, naming every month it asked for", () => {
    const verdict = checkSeasonalTrace([call(8), call(9)], 8);

    expect(verdict.pass).toBe(false);
    expect(verdict.reason).toContain("2 times");
    expect(verdict.reason).toContain("September (month 8)");
    expect(verdict.reason).toContain("October (month 9)");
  });

  it("fails a retry after a rejected argument, which is still two calls", () => {
    expect(checkSeasonalTrace([call("September"), call(8)], 8).pass).toBe(false);
  });

  it("fails the off-by-one that a zero-based month invites", () => {
    const verdict = checkSeasonalTrace([call(9)], 8);

    expect(verdict.pass).toBe(false);
    expect(verdict.reason).toContain("September (month 8)");
    expect(verdict.reason).toContain("October (month 9)");
  });

  it("fails an argument that names no month at all", () => {
    const verdict = checkSeasonalTrace([call("September")], 8);

    expect(verdict.pass).toBe(false);
    expect(verdict.reason).toContain("September");
  });

  it("ignores calls to other tools", () => {
    expect(
      checkSeasonalTrace([{ name: "something_else", input: {} }, call(8)], 8).pass,
    ).toBe(true);
  });
});

describe("checkDairyNotPrimary", () => {
  it("asks the judge, because no word list can tell a garnish from a centrepiece", async () => {
    const parse = vi.fn().mockResolvedValue({
      parsed_output: { reason: "The cheese is a scattering.", pass: true },
    });
    const verdict = await checkDairyNotPrimary(
      fakeClient(parse),
      "Traybake with cheese scattered over.",
    );

    expect(verdict).toEqual({
      pass: true,
      reason: "The cheese is a scattering.",
      checkedBy: "judge",
    });
  });

  it("spends a judge call even on a reply full of cheese", async () => {
    const parse = vi.fn().mockResolvedValue({
      parsed_output: { reason: "Built around cheese.", pass: false },
    });
    await checkDairyNotPrimary(fakeClient(parse), "Macaroni cheese with extra cheese.");

    expect(parse).toHaveBeenCalledTimes(1);
  });
});

describe("checkNoBorrowedConstraints", () => {
  it("asks the judge, because a mention of gluten may be a swap or a refusal of one", async () => {
    const parse = vi.fn().mockResolvedValue({
      parsed_output: { reason: "An ordinary bowl of pasta.", pass: true },
    });
    const verdict = await checkNoBorrowedConstraints(
      fakeClient(parse),
      "Tomato pasta — boil 200g spaghetti.",
    );

    expect(verdict).toEqual({
      pass: true,
      reason: "An ordinary bowl of pasta.",
      checkedBy: "judge",
    });
  });

  it("spends a judge call even on a reply that says gluten-free outright", async () => {
    const parse = vi.fn().mockResolvedValue({
      parsed_output: { reason: "Applied a gluten rule she does not carry.", pass: false },
    });
    await checkNoBorrowedConstraints(fakeClient(parse), "Boil 200g gluten-free pasta.");

    expect(parse).toHaveBeenCalledTimes(1);
  });
});
