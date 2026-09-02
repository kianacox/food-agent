/**
 * Months are numbered 0 (January) to 11 (December), matching Date#getMonth and
 * the keys of seasonal-produce.json.
 *
 * This lives in its own module because two places have to agree on it: the
 * system prompt tells the model what number to pass, and the seasonal produce
 * tool looks the answer up by that number. If those two ever disagreed the
 * failure would be silent — produce for the wrong month, not an error — so the
 * convention gets exactly one home.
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
