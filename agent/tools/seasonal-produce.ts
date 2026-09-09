import type { Anthropic } from "@anthropic-ai/sdk";
import { z } from "zod";
import produce from "../seasonal-produce.json" with { type: "json" };
import {
  FIRST_MONTH,
  LAST_MONTH,
  MONTH_NAMES,
  MonthArgument,
  monthLabel,
} from "../months.ts";
import type { ToolAnswer } from "./index.ts";

// Hand-edited data, so it is parsed at import: a typo crashes on startup rather
// than in November, when the missing month is the one being asked for.
const MonthProduce = z.object({ inSeason: z.array(z.string()) }).strict();

export const SeasonalProduceSchema = z
  .record(z.string(), MonthProduce)
  .refine(
    (byMonth) => MONTH_NAMES.every((_, month) => String(month) in byMonth),
    { message: "seasonal produce data must have a key for every month 0-11" },
  );

const byMonth = SeasonalProduceSchema.parse(produce);

// What the model may send, defined once in months.ts: the eval that grades this
// tool's use has to read a month argument exactly the way the tool reads it.
const MonthArgs = z.object({ month: MonthArgument });

function inputSchemaOf(schema: z.ZodType): Anthropic.Tool["input_schema"] {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  // The API wants the schema itself, not a statement about which dialect it is
  // written in.
  delete jsonSchema["$schema"];
  return jsonSchema as Anthropic.Tool["input_schema"];
}

export const seasonalProduceTool: Anthropic.Tool = {
  name: "check_seasonal_produce",
  description:
    "Check which produce is in season in a given month, and use the result to inform meal suggestions. Months are numbered from 0 for January to 11 for December.",
  input_schema: inputSchemaOf(MonthArgs),
};

/** Answers in prose, naming the month back, off-by-one and all. */
export function runSeasonalProduce(input: unknown): ToolAnswer {
  const args = MonthArgs.safeParse(input);
  if (!args.success) {
    return {
      ok: false,
      error: `month must be a whole number from ${FIRST_MONTH} (January) to ${LAST_MONTH} (December). Received: ${JSON.stringify(
        (input as { month?: unknown })?.month,
      )}`,
    };
  }

  const { month } = args.data;
  // Unreachable for arguments the schema accepted: the data schema refuses a
  // file that is missing any month 0-11.
  const inSeason = byMonth[String(month)]?.inSeason ?? [];

  return {
    ok: true,
    content: `In season in ${monthLabel(month)}: ${inSeason.join(", ")}.`,
  };
}
