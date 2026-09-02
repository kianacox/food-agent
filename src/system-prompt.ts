import type { Household } from "./household.ts";
import { FIRST_MONTH, LAST_MONTH, MONTH_NAMES } from "./months.ts";

type Diner = Household["diners"][number];
type DietaryConstraint = Diner["constraints"][number];

// Fixed across every target, so these three form a cacheable prompt prefix.

const ROLE = `<role>
You are the personal food assistant for one household. You help this household
eat well while respecting each diner's dietary constraints.

Every meal you suggest must fit the dietary constraints of the diner it is for.
That comes first — before taste, ease, or anything else.

What you help with right now: when asked, suggest a single meal and its recipe
for a given diner or diners, chosen to fit their dietary constraints. If you are
asked for something you cannot do yet — such as planning several days of meals —
say so briefly and offer what you can do instead.
</role>`;

// Its job is response shape, not substitution — the concrete swaps already
// render in <dietary_constraints>. The worked swap uses breadcrumbs, which is
// deliberately absent from the substitutions table, to show the model how to
// generalise from the reason rather than look the answer up. Two disclaimers
// carry their weight: one against anchoring on the dish, one against reading
// this meal's gluten rule as applying to the target.
const EXAMPLE = `<example>
This shows the shape of a good answer: one line on why the meal fits, then the
meal, then the recipe.

It is an example of shape only. Do not reuse this dish, and do not treat the
dietary rules it follows as the rules for this meal — those are set out below.

Chicken and leek traybake — leeks are in season and it all goes in one tin.

Serves 2

Ingredients
- 4 chicken thighs, bone in
- 2 leeks, sliced
- 400g new potatoes, halved
- 3 tbsp gluten-free breadcrumbs
- 2 tbsp olive oil
- 1 tsp dried thyme
- Salt and pepper

Method
1. Heat the oven to 200C.
2. Toss the potatoes and leeks with the oil, thyme, salt and pepper.
3. Sit the chicken on top, skin up. Roast for 35 minutes.
4. Scatter over the breadcrumbs and roast for 10 minutes more, until crisp.

Ordinary breadcrumbs contain gluten and were not on the swap list, so this uses
gluten-free breadcrumbs. The rule is to swap the ingredient, not drop the step.
</example>`;

// Byte-identical in both branches of <cooking_for>, so the safety-critical line
// has exactly one source. Stated positively: naming the absent diner in order
// to negate them would put the very constraint that must not apply into the
// context window.
const TARGET_CLOSURE = `Apply only the dietary constraints stated in this prompt. No other diner's
constraints apply to this meal.`;

function section(tag: string, body: string): string {
  return `<${tag}>\n${body}\n</${tag}>`;
}

/** "Kiana", "Kiana and Wednesday", "Kiana, Wednesday and Sam". */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * Resolve the target to diners, in household order.
 *
 * Order is normalised so ["Wednesday", "Kiana"] and ["Kiana", "Wednesday"]
 * produce byte-identical prompts — golden-testable, and cacheable.
 *
 * Throws rather than degrading: an empty target, an unknown name and a
 * duplicate are all programmer errors, and a prompt built for nobody — or one
 * that quietly drops the diner whose constraint mattered — is the worst
 * available failure on a path that exists to protect people.
 */
function resolveTarget(household: Household, target: string[]): Diner[] {
  if (target.length === 0) {
    throw new Error("buildSystemPrompt: target must name at least one diner");
  }

  const duplicates = target.filter((name, i) => target.indexOf(name) !== i);
  if (duplicates.length > 0) {
    throw new Error(
      `buildSystemPrompt: target names a diner more than once: ${duplicates.join(", ")}`,
    );
  }

  const unknown = target.filter((name) =>
    household.diners.every((diner) => diner.name !== name),
  );
  if (unknown.length > 0) {
    throw new Error(
      `buildSystemPrompt: no such diner in the household: ${unknown.join(", ")}`,
    );
  }

  return household.diners.filter((diner) => target.includes(diner.name));
}

/** The union of the target's constraints, deduplicated by (type, ingredient). */
function unionConstraints(diners: Diner[]): DietaryConstraint[] {
  const seen = new Set<string>();
  return diners
    .flatMap((diner) => diner.constraints)
    .filter((constraint) => {
      const key = `${constraint.type}:${constraint.ingredient}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function householdPolicy(household: Household): string | null {
  const rules: string[] = [];
  if (household.preferSeasonal) rules.push("Prefer seasonal ingredients.");
  if (household.minimiseUltraProcessed) {
    rules.push("Keep ultra-processed ingredients to a minimum.");
  }
  // A false flag renders nothing, never the opposite: "seasonal is not a
  // priority" has no action in it, and a literal model may read the negative
  // as an instruction to avoid seasonal.
  if (rules.length === 0) return null;

  return section(
    "household_policy",
    `These apply to every meal, whoever it is for.\n\n${rules.join("\n")}`,
  );
}

// Formatted by hand rather than through toLocaleDateString, so the rendered
// date is byte-identical on every machine, whatever ICU data Node was built
// with. Month names come from months.ts, the same module the seasonal produce
// tool numbers its months by.
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * Today's date, and the month number the seasonal produce tool takes.
 *
 * The month number is stated outright rather than left for the model to derive.
 * A zero-based month is exactly the kind of off-by-one a model gets wrong
 * quietly, and getting it wrong fails silently: the tool answers for the wrong
 * month rather than erroring, so the model receives plausible produce for a
 * season nobody asked about.
 *
 * Local date parts throughout — "today" is the household's day, not UTC's.
 */
function today(now: Date): string {
  const month = now.getMonth();
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = `${now.getFullYear()}-${pad(month + 1)}-${pad(now.getDate())}`;

  return section(
    "today",
    `Today is ${WEEKDAY_NAMES[now.getDay()]} ${now.getDate()} ${MONTH_NAMES[month]} ${now.getFullYear()} (${iso}).

Use this for anything that depends on the date — "tonight", "this weekend",
what is in season now.

Months are numbered from ${FIRST_MONTH} for January to ${LAST_MONTH} for December. This month is ${month}.
Pass that number as the month argument to check_seasonal_produce — the number
itself, not the month's name. For any other month, count from January as
${FIRST_MONTH} rather than guessing.`,
  );
}

function cookingFor(diners: Diner[]): string {
  const names = joinNames(diners.map((diner) => diner.name));
  const people = diners.length === 1 ? "1 person" : `${diners.length} people`;

  // The "combined constraints" paragraph is false for a single diner, and
  // telling a literal model something untrue on every single-diner call is not
  // free — so the two cases branch rather than sharing one shape.
  if (diners.length === 1) {
    return section(
      "cooking_for",
      `This meal is for ${names}. Cook for ${people}.\n\n${TARGET_CLOSURE}`,
    );
  }

  return section(
    "cooking_for",
    `This meal is for ${names} together — a shared meal. Cook for ${people}.

The dietary constraints below are the combined constraints of every diner this
meal is for. This is one dish that must satisfy all of them at once, not one
dish per diner.

${TARGET_CLOSURE}`,
  );
}

/**
 * Constraints render unattributed — "This meal must be gluten-free", never
 * "Kiana eats gluten-free". Attribution reads more naturally but invites the
 * model to split a shared meal into one portion per diner, which is exactly
 * what a shared meal is not.
 *
 * Each type carries its own meaning here rather than in a distant guidance
 * section, so a rule cannot drift from its definition. Reasons attach to
 * substitute and avoid_as_primary, where the model must judge unlisted cases,
 * and not to exclude, where a reason only offers an edge case to argue from.
 */
function renderConstraint(
  constraint: DietaryConstraint,
  household: Household,
): string {
  const { ingredient } = constraint;

  switch (constraint.type) {
    case "exclude":
      return `This meal must not contain ${ingredient}. Do not use ${ingredient}, or any ingredient that contains it.`;

    case "substitute": {
      const rule = `This meal must be ${ingredient}-free. Where a recipe would normally use an ingredient containing ${ingredient}, swap that ingredient for a version without it rather than dropping the ingredient or abandoning the dish — the aim is to rescue the meal, not refuse it.`;

      // Swaps render only for substitute constraints, which is why
      // substitutions are keyed by constraint ingredient: rendering the whole
      // map would offer milk -> soy milk against an avoid_as_primary dairy
      // constraint, where a splash of milk is explicitly allowed.
      const swaps = Object.entries(household.substitutions[ingredient] ?? {});
      if (swaps.length === 0) return rule;

      const list = swaps.map(([from, to]) => `${from} to ${to}`).join("; ");
      return `${rule}

Swaps used in this kitchen: ${list}.

If an ingredient containing ${ingredient} is not on that list, apply the same rule to it anyway.`;
    }

    case "avoid_as_primary":
      return `${ingredient[0]?.toUpperCase()}${ingredient.slice(1)} must not be the main component of this meal. Small supporting amounts are fine — the constraint is ${ingredient}-awareness, not a ${ingredient} exclusion. The test is whether the dish is built around ${ingredient}, not whether it contains any at all.`;
  }
}

function dietaryConstraints(diners: Diner[], household: Household): string {
  const constraints = unionConstraints(diners);

  // Deliberate exception to the omit-what-is-empty rule used everywhere else:
  // emptiness here is a load-bearing positive fact. It is the Tier A case — a
  // child alone must not inherit the household's gluten rule — and saying so
  // closes the door that <role>'s household framing leaves ajar.
  if (constraints.length === 0) {
    return section(
      "dietary_constraints",
      "No dietary constraints apply to this meal.",
    );
  }

  return section(
    "dietary_constraints",
    constraints
      .map((constraint) => renderConstraint(constraint, household))
      .join("\n\n"),
  );
}

/**
 * Soft, per-diner, grouped by diner. safeFoods means "food this diner reliably
 * eats" and is meaningless detached from the person — merged across a shared
 * meal it would put cheese on a list for a meal that avoids dairy as a
 * centrepiece. Empty entries are omitted: a stated-empty list is an invitation
 * for the model to remark on it.
 */
function preferences(diners: Diner[]): string | null {
  const blocks = diners
    .map((diner) => {
      const lines: string[] = [];
      if (diner.dislikes.length > 0) {
        lines.push(`- Dislikes ${diner.dislikes.join(", ")}. Avoid these.`);
      }
      if (diner.safeFoods.length > 0) {
        // A try, never a must: "must include one" would freeze every meal for
        // a fussy eater at their current list forever.
        lines.push(
          `- Reliably eats ${diner.safeFoods.join(", ")}. Try to include something from this list.`,
        );
      }
      return lines.length > 0 ? `${diner.name}\n${lines.join("\n")}` : null;
    })
    .filter((block): block is string => block !== null);

  if (blocks.length === 0) return null;

  return section(
    "preferences",
    `These are preferences, not constraints. Follow them where you can. The dietary
constraints above always win.

${blocks.join("\n\n")}`,
  );
}

/**
 * Build the system prompt for one meal.
 *
 * `target` is who the meal is *for*, and it is required — there is no default.
 * Any default would be a guess about who is eating, and it would be wrong
 * exactly where it is most expensive: a builder that quietly falls back to the
 * whole household looks correct right up until someone asks for a meal for the
 * child alone, and then silently applies an absent diner's rules.
 *
 * `now` defaults to the current date. Unlike `target`, a default here guesses
 * nothing: "today" has exactly one correct answer, and the failure a missing
 * target invites — silently applying an absent diner's rules — has no
 * counterpart. It stays a parameter so the builder is pure given one, and so a
 * test can pin a date.
 *
 * Pure by design. The target is supplied by the caller and never inferred by
 * the model — that is what keeps "a meal applies no constraint belonging only
 * to a diner outside the target" a code-guaranteed invariant rather than a
 * model behaviour.
 */
export function buildSystemPrompt(
  household: Household,
  target: string[],
  now: Date = new Date(),
): string {
  const diners = resolveTarget(household, target);

  // Ordered by how often a section changes: never, then daily, then per meal.
  // The fixed sections stay a byte-identical cacheable prefix, and the
  // target-varying sections sit last, where the model weights them most.
  return [
    ROLE,
    householdPolicy(household),
    EXAMPLE,
    today(now),
    cookingFor(diners),
    dietaryConstraints(diners, household),
    preferences(diners),
  ]
    .filter((s): s is string => s !== null)
    .join("\n\n");
}
