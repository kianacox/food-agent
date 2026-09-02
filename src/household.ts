import { z } from "zod";

const DietaryConstraint = z
  .object({
    type: z.enum(["exclude", "substitute", "avoid_as_primary"]),
    ingredient: z.string(),
  })
  .strict();

const Diner = z
  .object({
    name: z.string(),
    constraints: z.array(DietaryConstraint),
    dislikes: z.array(z.string()),
    safeFoods: z.array(z.string()),
  })
  .strict();

export const HouseholdSchema = z
  .object({
    diners: z.array(Diner),
    // Household policy: applies to every meal, whoever it is for.
    preferSeasonal: z.boolean(),
    minimiseUltraProcessed: z.boolean(),
    // Kitchen knowledge, keyed by the constraint ingredient each swap serves, so
    // the prompt builder can render only the swaps a target actually needs.
    substitutions: z.record(z.string(), z.record(z.string(), z.string())),
  })
  .strict()
  // Diners are targeted by name, so a duplicate name makes a target ambiguous.
  .refine(
    (h) => new Set(h.diners.map((d) => d.name)).size === h.diners.length,
    { message: "diner names must be unique", path: ["diners"] },
  );

export type Household = z.infer<typeof HouseholdSchema>;

// hand edited household info
export const household: Household = {
  diners: [
    {
      name: "Kiana",
      constraints: [
        { type: "substitute", ingredient: "gluten" },
        { type: "avoid_as_primary", ingredient: "dairy" },
      ],
      dislikes: ["prawns", "shrimp", "oysters", "mussels", "olives"],
      safeFoods: [],
    },
    {
      name: "Wednesday",
      constraints: [],
      dislikes: [],
      safeFoods: [
        "pasta",
        "rice",
        "noodles",
        "berries",
        "cheese",
        "bacon",
        "digestive biscuits",
      ],
    },
  ],
  preferSeasonal: true,
  minimiseUltraProcessed: true,
  substitutions: {
    gluten: {
      "soy sauce": "gluten-free soy sauce",
      "pasta": "gluten-free pasta",
      "bread": "gluten-free bread",
      "noodles": "rice noodles",
    },
    // Not rendered while dairy is an avoid_as_primary constraint — supporting
    // amounts are allowed, so there is nothing to swap. Kept as kitchen
    // knowledge for if that constraint ever tightens to a substitute.
    dairy: {
      "milk": "soy milk",
    },
  },
};
