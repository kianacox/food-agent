import { describe, it, expect } from "vitest";
import type { Household } from "./household.ts";
import { household } from "./household.ts";
import { buildSystemPrompt } from "./system-prompt.ts";

/** Pull one section's body out of a built prompt, so a test can assert on it
 * in isolation rather than on the whole string. */
function sectionOf(prompt: string, tag: string): string | null {
  const match = prompt.match(new RegExp(`<${tag}>\\n([\\s\\S]*?)\\n</${tag}>`));
  return match?.[1] ?? null;
}

// Pinned so prompts built by these tests are byte-stable whatever day they run
// on. 8 is September — the month number the seasonal produce tool takes.
const SEPTEMBER = new Date(2026, 8, 2);

const KIANA = ["Kiana"];
const WEDNESDAY = ["Wednesday"];
const BOTH = ["Kiana", "Wednesday"];

describe("buildSystemPrompt — target resolution", () => {
  it("throws on an empty target rather than building a prompt for nobody", () => {
    expect(() => buildSystemPrompt(household, [])).toThrow(/at least one diner/);
  });

  it("throws on a diner who is not in the household", () => {
    expect(() => buildSystemPrompt(household, ["Gomez"])).toThrow(/no such diner/);
  });

  it("throws on a duplicated name", () => {
    expect(() => buildSystemPrompt(household, ["Kiana", "Kiana"])).toThrow(
      /more than once/,
    );
  });

  it("normalises target order, so the prompt is byte-identical either way", () => {
    expect(buildSystemPrompt(household, ["Wednesday", "Kiana"])).toBe(
      buildSystemPrompt(household, ["Kiana", "Wednesday"]),
    );
  });
});

describe("buildSystemPrompt — section order", () => {
  it("puts the fixed sections before the target-varying ones", () => {
    const prompt = buildSystemPrompt(household, BOTH);
    const order = [
      "<role>",
      "<household_policy>",
      "<example>",
      "<today>",
      "<cooking_for>",
      "<dietary_constraints>",
      "<preferences>",
    ].map((tag) => prompt.indexOf(tag));

    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("shares a byte-identical fixed prefix across every target", () => {
    const prefixTo = (prompt: string) =>
      prompt.slice(0, prompt.indexOf("<cooking_for>"));

    expect(prefixTo(buildSystemPrompt(household, KIANA, SEPTEMBER))).toBe(
      prefixTo(buildSystemPrompt(household, WEDNESDAY, SEPTEMBER)),
    );
  });
});

describe("<cooking_for>", () => {
  it("names one diner and a portion count", () => {
    const body = sectionOf(buildSystemPrompt(household, WEDNESDAY), "cooking_for");
    expect(body).toContain("This meal is for Wednesday. Cook for 1 person.");
  });

  it("names a shared meal as one dish, not one per diner", () => {
    const body = sectionOf(buildSystemPrompt(household, BOTH), "cooking_for");
    expect(body).toContain("Kiana and Wednesday together — a shared meal");
    expect(body).toContain("Cook for 2 people.");
    expect(body).toContain("not one\ndish per diner");
  });

  it("closes the constraint set the same way in both branches", () => {
    const closure =
      "Apply only the dietary constraints stated in this prompt. No other diner's\nconstraints apply to this meal.";
    expect(sectionOf(buildSystemPrompt(household, KIANA), "cooking_for")).toContain(
      closure,
    );
    expect(sectionOf(buildSystemPrompt(household, BOTH), "cooking_for")).toContain(
      closure,
    );
  });
});

describe("<dietary_constraints>", () => {
  // Tier A: a child-alone target must inherit no constraint belonging only to
  // a diner outside the target.
  it("states plainly that a diner with no constraints has none", () => {
    const body = sectionOf(
      buildSystemPrompt(household, WEDNESDAY),
      "dietary_constraints",
    );
    expect(body).toBe("No dietary constraints apply to this meal.");
    expect(body).not.toMatch(/gluten|dairy/i);
  });

  it("renders the target diner's full constraint set", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "dietary_constraints");
    expect(body).toContain("This meal must be gluten-free.");
    expect(body).toContain("Dairy must not be the main component of this meal.");
  });

  it("renders the union for a shared meal", () => {
    const body = sectionOf(buildSystemPrompt(household, BOTH), "dietary_constraints");
    expect(body).toContain("gluten-free");
    expect(body).toContain("Dairy must not be the main component");
  });

  it("renders constraints unattributed, so a shared meal is not split by diner", () => {
    const body = sectionOf(buildSystemPrompt(household, BOTH), "dietary_constraints");
    expect(body).not.toContain("Kiana");
    expect(body).not.toContain("Wednesday");
  });

  it("renders swaps for a substitute constraint", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "dietary_constraints");
    expect(body).toContain("pasta to gluten-free pasta");
    expect(body).toContain("soy sauce to gluten-free soy sauce");
  });

  it("tells the model to generalise beyond the swap list", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "dietary_constraints");
    expect(body).toContain("is not on that list, apply the same rule to it anyway");
  });

  it("renders no swaps for an avoid_as_primary constraint", () => {
    // A splash of milk is allowed under avoid_as_primary, so offering
    // milk -> soy milk would be wrong even though the kitchen knows the swap.
    const body = sectionOf(buildSystemPrompt(household, KIANA), "dietary_constraints");
    expect(household.substitutions["dairy"]?.["milk"]).toBe("soy milk");
    expect(body).not.toContain("soy milk");
  });

  it("gives exclude a rule and no reason", () => {
    const excluding: Household = {
      ...household,
      diners: [
        {
          name: "Kiana",
          constraints: [{ type: "exclude", ingredient: "peanuts" }],
          dislikes: [],
          safeFoods: [],
        },
      ],
    };
    const body = sectionOf(buildSystemPrompt(excluding, KIANA), "dietary_constraints");
    expect(body).toBe(
      "This meal must not contain peanuts. Do not use peanuts, or any ingredient that contains it.",
    );
  });

  it("deduplicates a constraint two diners share", () => {
    const shared: Household = {
      ...household,
      diners: household.diners.map((diner) => ({
        ...diner,
        constraints: [{ type: "substitute" as const, ingredient: "gluten" }],
      })),
    };
    const body = sectionOf(buildSystemPrompt(shared, BOTH), "dietary_constraints") ?? "";
    expect(body.match(/must be gluten-free/g)).toHaveLength(1);
  });
});

describe("<preferences>", () => {
  it("groups by diner and omits empty entries", () => {
    const body = sectionOf(buildSystemPrompt(household, BOTH), "preferences") ?? "";
    expect(body).toContain("Kiana\n- Dislikes prawns");
    expect(body).toContain("Wednesday\n- Reliably eats pasta");
    expect(body).not.toMatch(/Dislikes\s*$|none/i);
  });

  it("makes safe foods a try, not a must", () => {
    const body = sectionOf(buildSystemPrompt(household, WEDNESDAY), "preferences");
    expect(body).toContain("Try to include something from this list.");
  });

  it("says constraints outrank preferences", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "preferences");
    expect(body).toContain("dietary\nconstraints above always win");
  });

  it("omits the section when no diner in the target has any", () => {
    const plain: Household = {
      ...household,
      diners: [
        { name: "Kiana", constraints: [], dislikes: [], safeFoods: [] },
      ],
    };
    expect(buildSystemPrompt(plain, KIANA)).not.toContain("<preferences>");
  });
});

describe("<household_policy>", () => {
  it("renders both rules when both flags are on", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "household_policy");
    expect(body).toContain("Prefer seasonal ingredients.");
    expect(body).toContain("Keep ultra-processed ingredients to a minimum.");
  });

  it("says nothing at all for a flag that is off, never the opposite", () => {
    const body = sectionOf(
      buildSystemPrompt({ ...household, preferSeasonal: false }, KIANA),
      "household_policy",
    );
    expect(body).not.toMatch(/seasonal/i);
    expect(body).toContain("Keep ultra-processed ingredients to a minimum.");
  });

  it("omits the section when both flags are off", () => {
    const prompt = buildSystemPrompt(
      { ...household, preferSeasonal: false, minimiseUltraProcessed: false },
      KIANA,
    );
    expect(prompt).not.toContain("<household_policy>");
  });
});

describe("<example>", () => {
  it("disclaims both the dish and its dietary rules", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "example") ?? "";
    expect(body).toContain("Do not reuse this dish");
    expect(body).toContain("do not treat the\ndietary rules it follows as the rules for this meal");
  });

  it("works a swap that is absent from the substitutions table", () => {
    const body = sectionOf(buildSystemPrompt(household, KIANA), "example") ?? "";
    expect(body).toContain("gluten-free breadcrumbs");
    expect(Object.keys(household.substitutions["gluten"] ?? {})).not.toContain(
      "breadcrumbs",
    );
  });
});

describe("<today>", () => {
  it("states the date in full", () => {
    const body = sectionOf(
      buildSystemPrompt(household, KIANA, SEPTEMBER),
      "today",
    );
    expect(body).toContain("Today is Wednesday 2 September 2026 (2026-09-02).");
  });

  // The tool keys months from 0, so an off-by-one returns the wrong season's
  // produce without erroring. The prompt states the number rather than leaving
  // the model to derive it.
  it("gives the month as the zero-based number the tool takes", () => {
    const body = sectionOf(
      buildSystemPrompt(household, KIANA, SEPTEMBER),
      "today",
    );
    expect(body).toContain("This month is 8.");
    expect(body).toContain("Pass that number as the month argument");
    expect(body).toContain("check_seasonal_produce");
  });

  it("numbers January 0 and December 11", () => {
    const january = sectionOf(
      buildSystemPrompt(household, KIANA, new Date(2026, 0, 15)),
      "today",
    );
    const december = sectionOf(
      buildSystemPrompt(household, KIANA, new Date(2026, 11, 15)),
      "today",
    );
    expect(january).toContain("This month is 0.");
    expect(december).toContain("This month is 11.");
  });

  it("reads the clock when no date is given", () => {
    const now = new Date();
    expect(sectionOf(buildSystemPrompt(household, KIANA), "today")).toBe(
      sectionOf(buildSystemPrompt(household, KIANA, now), "today"),
    );
  });

  // The date changes daily; the sections before it never do. Keeping it after
  // <example> is what stops a new day invalidating the cacheable prefix.
  it("leaves the fixed prefix byte-identical across dates", () => {
    const prefixTo = (prompt: string) =>
      prompt.slice(0, prompt.indexOf("<today>"));

    expect(prefixTo(buildSystemPrompt(household, KIANA, SEPTEMBER))).toBe(
      prefixTo(buildSystemPrompt(household, KIANA, new Date(2026, 0, 15))),
    );
  });
});
