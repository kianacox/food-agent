import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Failure } from "./check.ts";

/**
 * Failures on disk as well as in the terminal, one file per run, because the
 * interesting part of an eval failure is the whole reply — and scrollback is
 * where that goes to die.
 *
 * A file appears only when something fails, so an empty directory means the
 * last run was clean.
 */

/** Only a failing run writes here, and the directory is not committed. */
const FAILURES_DIR = join(dirname(fileURLToPath(import.meta.url)), "failures");

/**
 * Seconds are enough to tell two runs apart and keep the name readable. The
 * colons and the fraction go because Windows will not have them in a filename;
 * the Z stays, because the time is UTC and a name that hides that is worse than
 * one that looks slightly odd.
 */
function stamp(at: Date): string {
  return `${at.toISOString().slice(0, 19).replace(/:/g, "-")}Z`;
}

/**
 * One timestamp for the whole run. The eval config sets this before any test
 * file loads, so both eval files write into the same run's file rather than one
 * each; the fallback is for running a file some other way.
 */
const RUN_STARTED_AT = process.env["EVAL_RUN_STARTED_AT"] ?? stamp(new Date());

/**
 * Read, add, write, rather than appending: it keeps the file a valid JSON
 * array, which matters more than the write being clever. Safe because the eval
 * tier runs one file at a time and one test at a time within it.
 *
 * Returns where it wrote, so a caller can say so.
 */
export function recordFailure(
  failure: Failure,
  directory: string = FAILURES_DIR,
): string {
  mkdirSync(directory, { recursive: true });

  const path = join(directory, `${RUN_STARTED_AT}.json`);
  const soFar: Failure[] = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8"))
    : [];

  writeFileSync(path, JSON.stringify([...soFar, failure], null, 2));
  return path;
}
