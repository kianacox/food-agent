import { describe, it, expect } from "vitest";
import { ProfileSchema, profile } from "./profile.js";

describe("profile", () => {
  it("accepts the hand-edited profile", () => {
    expect(ProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("rejects an unknown constraint type", () => {
    const bad = {
      diners: [
        {
          name: "Test",
          role: "self",
          constraints: [{ type: "banish", ingredient: "gluten" }],
          dislikes: [],
          preferSeasonal: true,
          minimiseUltraProcessed: true,
          safeFoods: [],
        },
      ],
      substitutions: {},
    };
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects unknown keys (strict)", () => {
    const bad = {
      diners: [],
      substitutions: {},
      extra: true,
    };
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects an unknown diner role", () => {
    const bad = {
      diners: [
        {
          name: "Test",
          role: "pet",
          constraints: [],
          dislikes: [],
          preferSeasonal: true,
          minimiseUltraProcessed: true,
          safeFoods: [],
        },
      ],
      substitutions: {},
    };
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });
});
