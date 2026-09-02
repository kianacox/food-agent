import type { Anthropic } from "@anthropic-ai/sdk";
import { z } from "zod";
import produce from "../seasonal-produce.json" with { type: "json" };
import { FIRST_MONTH, LAST_MONTH, MONTH_NAMES } from "../months.ts";
import type { ToolAnswer } from "./index.ts";

/**
 * The shape of seasonal-produce.json. Hand-edited data, so it is parsed at
 * import: a typo in the file crashes on startup rather than in November, when
 * the missing month is the one being asked for.
 */
const MonthProduce = z.object({ inSeason: z.array(z.string()) }).strict();

export const SeasonalProduceSchema = z
  .record(z.string(), MonthProduce)
  .refine(
    (byMonth) => MONTH_NAMES.every((_, month) => String(month) in byMonth),
    { message: "seasonal produce data must have a key for every month 0-11" },
  );

const byMonth = SeasonalProduceSchema.parse(produce);

/**
 * The tool's arguments — the one source for both halves of the contract: this
 * validates what arrives, and the model is told what to send by deriving its
 * JSON Schema from the very same object. The 0-11 rule cannot drift between
 * the two because it is only written once.
 *
 * A model that sends "8" instead of 8 has made no real mistake, and bouncing
 * it would burn a turn to no purpose, so a numeric string is accepted and
 * narrowed here — everything downstream deals with a month, not a spelling of
 * one. The string must actually look like a number: Number("") is 0, which
 * would answer for January instead of failing.
 */
const MonthArgs = z.object({
  month: z
    .union([z.number(), z.string().regex(/^[0-9]{1,2}$/)])
    .transform(Number)
    .pipe(
      z
        .int()
        .min(FIRST_MONTH)
        .max(LAST_MONTH)
        .describe(
          "The month to check, numbered from 0 for January to 11 for December. Today's number is in the system prompt.",
        ),
    ),
});

/**
 * A Zod schema as the API's input_schema.
 *
 * $schema is dropped: the API wants the schema itself, not a statement about
 * which dialect it is written in.
 */
function inputSchemaOf(schema: z.ZodType): Anthropic.Tool["input_schema"] {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema["$schema"];
  return jsonSchema as Anthropic.Tool["input_schema"];
}

export const seasonalProduceTool: Anthropic.Tool = {
  name: "check_seasonal_produce",
  description:
    "Check which produce is in season in a given month, and use the result to inform meal suggestions. Months are numbered from 0 for January to 11 for December.",
  // Derived, so what the model is told and what it is held to are the same
  // statement. Zod describes the parsed output here — a plain integer 0-11 —
  // which is the clean thing to ask for; the parser is separately forgiving
  // about receiving it as a string.
  input_schema: inputSchemaOf(MonthArgs),
};

/**
 * Answer one check_seasonal_produce call.
 *
 * Returns prose rather than raw JSON: it is what the model reads, and a
 * sentence naming the month back ("September (month 8)") lets a zero-based
 * off-by-one show up in the reply instead of passing as plausible produce for
 * a season nobody asked about.
 *
 * Never throws. Bad arguments come back as a failed answer, which the caller
 * hands to the model as an error tool_result — a month it can correct, not a
 * reason to end the conversation.
 */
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
  // Every month 0-11 is present — the data schema refuses the file otherwise —
  // so this cannot miss for arguments the schema accepted.
  const inSeason = byMonth[String(month)]?.inSeason ?? [];

  return {
    ok: true,
    content: `In season in ${MONTH_NAMES[month]} (month ${month}): ${inSeason.join(", ")}.`,
  };
}
