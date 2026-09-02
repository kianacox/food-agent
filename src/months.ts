/**
 * Months are numbered 0 (January) to 11 (December), matching Date#getMonth and
 * the keys of seasonal-produce.json.
 *
 * One home for the convention, because the system prompt and the seasonal
 * produce tool have to agree on it and a disagreement would fail silently —
 * produce for the wrong month, not an error.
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
