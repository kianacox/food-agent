import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordFailure } from "./failure-log.ts";
import type { Failure } from "./check.ts";

const failure = (question: string): Failure => ({
  question,
  reply: "Boil 300g pasta.",
  verdict: { pass: false, reason: "Unqualified: pasta.", checkedBy: "keyword-filter" },
});

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "eval-failures-"));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe("recordFailure", () => {
  it("writes the failure to a file named for the run", () => {
    const path = recordFailure(failure("What's for dinner?"), directory);

    expect(readdirSync(directory)).toEqual([
      // A UTC timestamp to the second, with no character Windows refuses.
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.json$/),
    ]);
    expect(JSON.parse(readFileSync(path, "utf8"))).toEqual([
      failure("What's for dinner?"),
    ]);
  });

  it("collects every failure of one run into that same file", () => {
    recordFailure(failure("first"), directory);
    const path = recordFailure(failure("second"), directory);

    expect(readdirSync(directory)).toHaveLength(1);
    expect(JSON.parse(readFileSync(path, "utf8"))).toEqual([
      failure("first"),
      failure("second"),
    ]);
  });

  it("creates the directory when nothing has failed there before", () => {
    const fresh = join(directory, "nested", "failures");
    const path = recordFailure(failure("first"), fresh);

    expect(JSON.parse(readFileSync(path, "utf8"))).toHaveLength(1);
  });
});
