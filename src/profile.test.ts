import { describe, it, expect } from "vitest";
import { ProfileSchema, profile } from "./profile.js";

const valid = {
  diners: [
    { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
  ],
  self: "Test",
  preferSeasonal: true,
  minimiseUltraProcessed: true,
  substitutions: {},
};

describe("profile", () => {
  it("accepts the hand-edited profile", () => {
    expect(ProfileSchema.safeParse(profile).success).toBe(true);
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
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects unknown keys (strict)", () => {
    expect(ProfileSchema.safeParse({ ...valid, extra: true }).success).toBe(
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
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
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
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects duplicate diner names", () => {
    const bad = {
      ...valid,
      diners: [
        { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
        { name: "Test", constraints: [], dislikes: [], safeFoods: [] },
      ],
    };
    expect(ProfileSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects a self that names no diner", () => {
    expect(
      ProfileSchema.safeParse({ ...valid, self: "Nobody" }).success,
    ).toBe(false);
  });

  it("keys substitutions by the constraint ingredient they serve", () => {
    expect(Object.keys(profile.substitutions)).toContain("gluten");
    expect(profile.substitutions["gluten"]?.["pasta"]).toBe(
      "gluten-free pasta",
    );
  });
});
