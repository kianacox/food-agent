import { describe, it, expect } from "vitest";
import { HouseholdSchema, household } from "./household.ts";

const valid = {
  diners: [
    { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
  ],
  preferSeasonal: true,
  minimiseUltraProcessed: true,
  substitutions: {},
};

describe("household", () => {
  it("accepts the hand-edited household", () => {
    expect(HouseholdSchema.safeParse(household).success).toBe(true);
  });

  it("rejects an unknown constraint type", () => {
    const bad = {
      ...valid,
      diners: [
        {
          name: "Test",
          constraints: [{ type: "banish", ingredient: "gluten" }],
          dislikes: [],
          safeFoods: [],
        },
      ],
    };
    expect(HouseholdSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects unknown keys (strict)", () => {
    expect(HouseholdSchema.safeParse({ ...valid, extra: true }).success).toBe(
      false,
    );
  });

  it("rejects a diner carrying a role", () => {
    const bad = {
      ...valid,
      diners: [
        {
          name: "Test",
          role: "self",
          constraints: [],
          dislikes: [],
          safeFoods: [],
        },
      ],
    };
    expect(HouseholdSchema.safeParse(bad).success).toBe(false);
  });

  // The meal's target is chosen by the caller, so the household stores no
  // pointer to whoever is talking to the agent.
  it("rejects a self pointer on the household", () => {
    expect(
      HouseholdSchema.safeParse({ ...valid, self: "Test" }).success,
    ).toBe(false);
  });

  it("rejects per-diner household policy", () => {
    const bad = {
      ...valid,
      diners: [
        {
          name: "Test",
          constraints: [],
          dislikes: [],
          safeFoods: [],
          preferSeasonal: true,
        },
      ],
    };
    expect(HouseholdSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects duplicate diner names", () => {
    const bad = {
      ...valid,
      diners: [
        { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
        { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
      ],
    };
    expect(HouseholdSchema.safeParse(bad).success).toBe(false);
  });

  it("keys substitutions by the constraint ingredient they serve", () => {
    expect(Object.keys(household.substitutions)).toContain("gluten");
    expect(household.substitutions["gluten"]?.["pasta"]).toBe(
      "gluten-free pasta",
    );
  });
});
