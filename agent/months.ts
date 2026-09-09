import { z } from "zod";

/**
 * Months are numbered 0 (January) to 11 (December), matching Date#getMonth and
 * the keys of seasonal-produce.json.
 *
 * One home for the convention, because the system prompt, the seasonal produce
 * tool and the eval that grades the tool's use all have to agree on it, and a
 * disagreement would fail silently — produce for the wrong month, not an error.
 */
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const FIRST_MONTH = 0;
export const LAST_MONTH = MONTH_NAMES.length - 1;

/**
 * What the model is allowed to send as a month.
 *
 * A model that sends "8" instead of 8 has made no real mistake, and bouncing it
 * would burn a turn to no purpose, so a numeric string is accepted and narrowed
 * here — everything downstream deals with a month, not a spelling of one. The
 * string must actually look like a number: Number("") is 0, which would answer
 * for January instead of failing.
 */
export const MonthArgument = z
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
  );

/**
 * The month a value means, or null when it means none.
 *
 * Here rather than in the tool because the eval that grades the tool's use has
 * to read the same argument the tool read. Two readings of "8" that could ever
 * disagree would put the eval and the kitchen at odds over what the model
 * actually asked for.
 */
export function parseMonth(raw: unknown): number | null {
  const month = MonthArgument.safeParse(raw);
  return month.success ? month.data : null;
}

/**
 * "September (month 8)" — the name and the number together, so a zero-based
 * off-by-one shows up as a contradiction rather than passing as plausible
 * produce for a season nobody asked about.
 */
export function monthLabel(month: number): string {
  return `${MONTH_NAMES[month]} (month ${month})`;
}
