import { describe, it, expect } from "vitest";
import produce from "../seasonal-produce.json" with { type: "json" };
import { MONTH_NAMES } from "../months.ts";
import { runTool } from "./index.ts";
import {
  SeasonalProduceSchema,
  runSeasonalProduce,
  seasonalProduceTool,
} from "./seasonal-produce.ts";

const SEPTEMBER = 8;

describe("seasonal-produce.json", () => {
  it("matches the schema the tool reads it through", () => {
    expect(SeasonalProduceSchema.safeParse(produce).success).toBe(true);
  });

  // A missing month is invisible for eleven months of the year, then answers
  // an empty list in the twelfth.
  it("has an entry for every month", () => {
    MONTH_NAMES.forEach((_, month) => {
      const answer = runSeasonalProduce({ month });
      expect(answer.ok).toBe(true);
      expect(answer.ok && answer.content).not.toContain(": .");
    });
  });
});

describe("runSeasonalProduce", () => {
  it("answers with the produce for that month", () => {
    const answer = runSeasonalProduce({ month: String(SEPTEMBER) });
    expect(answer).toEqual({
      ok: true,
      content: expect.stringContaining("blackberries"),
    });
    expect(answer.ok && answer.content).toContain("pumpkin");
  });

  // Naming the month back is what makes a zero-based off-by-one visible in the
  // reply rather than passing as produce for a season nobody asked about.
  it("names the month it answered for", () => {
    const said = (month: unknown) => {
      const answer = runSeasonalProduce({ month });
      return answer.ok ? answer.content : answer.error;
    };

    expect(said("8")).toContain("In season in September (month 8)");
    expect(said("0")).toContain("January (month 0)");
    expect(said("11")).toContain("December (month 11)");
  });

  it("takes the month as a number as readily as a string", () => {
    expect(runSeasonalProduce({ month: SEPTEMBER })).toEqual(
      runSeasonalProduce({ month: "8" }),
    );
  });

  // The failure is a value, not an exception: it has to survive all the way to
  // the tool_result the model reads, which an exception cannot do.
  it("reports a month outside 0-11 rather than throwing", () => {
    expect(runSeasonalProduce({ month: 12 })).toEqual({
      ok: false,
      error: expect.stringContaining("0 (January)"),
    });
    expect(runSeasonalProduce({ month: -1 })).toEqual({
      ok: false,
      error: expect.stringContaining("11 (December)"),
    });
  });

  it("reports a month name, and says what it wanted instead", () => {
    const answer = runSeasonalProduce({ month: "September" });
    expect(answer.ok).toBe(false);
    expect(!answer.ok && answer.error).toContain("whole number");
  });

  // Number("") is 0, which would answer for January rather than failing.
  it("reports an empty month rather than reading it as January", () => {
    expect(runSeasonalProduce({ month: "" }).ok).toBe(false);
    expect(runSeasonalProduce({}).ok).toBe(false);
  });
});

describe("seasonalProduceTool.input_schema", () => {
  // Derived from the same schema that validates arriving arguments, so what
  // the model is told and what it is held to are one statement.
  it("states the month bounds the tool actually enforces", () => {
    expect(seasonalProduceTool.input_schema).toMatchObject({
      type: "object",
      properties: {
        month: { type: "integer", minimum: 0, maximum: 11 },
      },
      required: ["month"],
    });
  });

  it("carries no dialect declaration the API did not ask for", () => {
    expect(seasonalProduceTool.input_schema).not.toHaveProperty("$schema");
  });
});

describe("runTool", () => {
  it("returns the answer as a tool_result against the call it answers", () => {
    const result = runTool({
      id: "toolu_1",
      name: seasonalProduceTool.name,
      input: { month: "8" },
    });

    expect(result.tool_use_id).toBe("toolu_1");
    expect(result.is_error).toBeUndefined();
    expect(result.content).toContain("September");
  });

  // A failed tool is a turn the model can recover from; an exception here ends
  // the conversation over a malformed argument.
  it("reports a bad argument to the model instead of throwing", () => {
    const result = runTool({
      id: "toolu_2",
      name: seasonalProduceTool.name,
      input: { month: "next Tuesday" },
    });

    expect(result.is_error).toBe(true);
    expect(result.tool_use_id).toBe("toolu_2");
    expect(String(result.content)).toMatch(/whole number/);
  });

  it("reports a tool it has never heard of", () => {
    const result = runTool({
      id: "toolu_3",
      name: "roast",
      input: {},
    });

    expect(result.is_error).toBe(true);
    expect(String(result.content)).toContain("No such tool: roast.");
  });
});
