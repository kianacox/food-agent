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
    role: z.enum(["self", "child"]),
    constraints: z.array(DietaryConstraint),
    dislikes: z.array(z.string()),
    preferSeasonal: z.boolean(),
    minimiseUltraProcessed: z.boolean(),
    safeFoods: z.array(z.string()),
  })
  .strict();

export const ProfileSchema = z
  .object({
    diners: z.array(Diner),
    substitutions: z.record(z.string(), z.string()),
  })
  .strict();

export type Profile = z.infer<typeof ProfileSchema>;

// hand edited user profile info
export const profile: Profile = {
  diners: [
    {
      name: "Kiana",
      role: "self",
      constraints: [
        { type: "substitute", ingredient: "gluten" },
        { type: "avoid_as_primary", ingredient: "dairy" },
      ],
      dislikes: ["prawns", "shrimp", "oysters", "mussels", "olives"],
      preferSeasonal: true,
      minimiseUltraProcessed: true,
      safeFoods: [],
    },
    {
      name: "Wednesday",
      role: "child",
      constraints: [],
      dislikes: [],
      preferSeasonal: true,
      minimiseUltraProcessed: true,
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
  substitutions: {
    "soy sauce": "gluten-free soy sauce",
    "pasta": "gluten-free pasta",
    "bread": "gluten-free bread",
    "noodles": "rice noodles",
    "milk": "soy milk",
  },
};
