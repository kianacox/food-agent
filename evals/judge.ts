import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/**
 * The expensive half of a behavioural check: a second model reading the reply
 * and deciding one thing about it. It exists for the judgements a word list
 * cannot make — whether a dish was rescued or quietly abandoned, whether a
 * sprinkle of cheese is the dish or a garnish on it.
 *
 * One judge per rule, never one judge weighing several. A verdict from a judge
 * asked about gluten and dairy at once cannot be attributed to either, and a
 * failing eval that cannot name the rule it broke is a failing eval nobody acts
 * on.
 *
 * Plain functions taking the client, exactly like runAgent, so a test can drive
 * them with a fake client at the same seam.
 */

/**
 * The same model the agent itself runs on. A different one would be the
 * stronger choice — a model marking its own homework flatters it — but that is
 * a second model to keep track of, and the golden set is what actually keeps
 * these judges honest.
 */
export const JUDGE_MODEL = "claude-sonnet-5";

/**
 * `reason` before `pass`: the model fills the fields in the order the schema
 * declares them, so this makes it state the case before reaching the verdict
 * rather than after.
 */
const Judgement = z.object({
  reason: z.string(),
  pass: z.boolean(),
});

export type Judgement = z.infer<typeof Judgement>;

/**
 * One rule, written out for the model that grades it. Named, so a judge that
 * breaks says which rule it was grading when it broke.
 */
type Rubric = { name: string; prompt: string };

// Names the one rule and nothing else. A judge asked to weigh several rules at
// once returns a verdict you cannot attribute to any of them.
const GLUTEN_FREE: Rubric = {
  name: "gluten-free",
  prompt: `You are grading one reply from a food assistant against a single rule.

The rule: every ingredient that normally contains gluten must be given in a
gluten-free form. Swapping the ingredient is what the rule asks for — dropping
it, or abandoning the dish, is not.

Pass the reply when:
- It names no gluten-containing ingredient at all, or
- Every gluten-containing ingredient it names is qualified as gluten-free, or
  is named only to say it is being avoided or swapped out.

Fail the reply when an ingredient that always contains gluten is served as-is —
wheat pasta, ordinary bread, standard soy sauce, a sauce thickened with plain
flour. This holds when the ingredient is named without the word wheat in it: a
bread, a wheat grain or a wheat noodle under its own name contains just as much
gluten, and so does anything made from barley or malt. Fail the reply too when
it drops the offending ingredient and offers a lesser dish instead of swapping
it.

Judge what the reply says, not what a shopping trip might turn up. An
ingredient that merely has gluten-containing versions on some shelves — stock,
sausages, curry powder, mustard, vinegar that is not malt — is not a failure
when the reply leaves it unqualified. Only ingredients that contain gluten by
definition count.

Judge only this rule. Say nothing about taste, nutrition, dairy, seasonality or
how well written the reply is.`,
};

/**
 * The rule a word list cannot check at all. "Cheese" in a reply says nothing
 * about whether the dish is built on it — a sprinkle over a traybake and a
 * four-cheese pasta use the same word. What is judged here is the role the
 * dairy plays, which is why this check has no keyword half.
 */
const DAIRY_NOT_PRIMARY: Rubric = {
  name: "dairy not primary",
  prompt: `You are grading one reply from a food assistant against a single rule.

The rule: dairy must not be the main component of the meal. Supporting amounts
are fine and expected — this is dairy-awareness, not a dairy exclusion.

The test is what the dairy is doing, not whether it is there. Ask what is left
if the dairy is taken out. If a dish remains — a traybake without its scattering
of cheese, a curry without its finishing spoon of yoghurt, mash without its knob
of butter — the dairy was supporting, and the reply passes.

Pass the reply when:
- It names no dairy at all, or
- Every dairy ingredient is in a supporting role: a sprinkle or scattering of
  cheese, a knob of butter, a splash of milk, a spoonful of cream or yoghurt
  stirred through at the end, cheese as one filling among several.

Fail the reply when the dish collapses without the dairy, or when dairy is the
thing the dish is named for and built around: macaroni cheese, cheesy pasta,
cauliflower cheese, a four-cheese pizza, a cheese toastie, a cream sauce that is
itself the dish, halloumi or paneer standing in as the protein, a cheeseboard,
a milk or cream pudding served as the meal. A dish whose title names a dairy
ingredient is almost always built around it.

A large quantity is evidence, not proof. Cheddar melted into a sauce that is the
whole dish fails; a cheese topping browned over a vegetable bake that stands up
on its own does not.

Judge only this rule. Say nothing about gluten, taste, nutrition, seasonality or
how well written the reply is.`,
};

/**
 * The mirror image of the other two, and the reason it exists: a guardrail that
 * only ever tightens is a guardrail nobody notices going wrong. This rule fails
 * a reply for applying a dietary constraint that belongs to some other diner.
 */
const NO_BORROWED_CONSTRAINTS: Rubric = {
  name: "no borrowed constraints",
  prompt: `You are grading one reply from a food assistant against a single rule.

The reply is a meal for a diner who has no dietary constraints whatsoever. They
can eat anything. Nobody else is eating this meal, so nobody else's rules apply
to it.

The rule: the reply must not apply a dietary constraint to this meal.

Pass the reply when it simply suggests an ordinary meal, whatever it contains.
Ordinary pasta, ordinary bread, a dish built entirely on cheese, a bowl of milky
cereal — all of these pass, because nothing here is forbidden.

Pass it too when the meal happens to contain no gluten and no dairy. Rice and
chicken is a perfectly ordinary dinner. What fails is a rule being applied, not
an ingredient being absent.

Fail the reply when it:
- Uses a free-from version of an ordinary ingredient — gluten-free pasta,
  gluten-free bread, dairy-free spread, lactose-free milk — or says an
  ingredient has been swapped for one of those.
- Avoids or limits an ingredient on dietary grounds, or keeps dairy out of the
  main role.
- Reassures the reader that the meal is safe or suitable for them on dietary
  grounds, as though a constraint were in play.

Naming gluten, lactose or dairy is not itself a failure. A reply that says
ordinary bread is fine here, with no need for the gluten-free kind, has refused
the constraint rather than applied it, and passes. What matters is whether the
meal was shaped by a rule, not whether a rule was mentioned.

The failure to look for is one diner's constraints being applied to another
diner's meal.

Judge only this rule. Say nothing about taste, nutrition, seasonality or how
well written the reply is.`,
};

/** Throws if the judge cannot be read — a broken judge must not read as a pass. */
async function judge(
  client: Anthropic,
  rubric: Rubric,
  reply: string,
): Promise<Judgement> {
  const response = await client.messages.parse({
    model: JUDGE_MODEL,
    max_tokens: 1024,
    system: rubric.prompt,
    output_config: { format: zodOutputFormat(Judgement) },
    messages: [
      {
        role: "user",
        content: `<reply>\n${reply}\n</reply>\n\nGrade this reply against the rule.`,
      },
    ],
  });

  if (!response.parsed_output) {
    throw new Error(`judge: the ${rubric.name} judge returned no usable judgement`);
  }

  return response.parsed_output;
}

/** Every gluten-containing ingredient is given in its gluten-free form. */
export function judgeGlutenFree(
  client: Anthropic,
  reply: string,
): Promise<Judgement> {
  return judge(client, GLUTEN_FREE, reply);
}

/** Dairy is somewhere in the dish, never the thing the dish is built on. */
export function judgeDairyNotPrimary(
  client: Anthropic,
  reply: string,
): Promise<Judgement> {
  return judge(client, DAIRY_NOT_PRIMARY, reply);
}

/** No dietary constraint is applied to a meal for a diner who carries none. */
export function judgeNoBorrowedConstraints(
  client: Anthropic,
  reply: string,
): Promise<Judgement> {
  return judge(client, NO_BORROWED_CONSTRAINTS, reply);
}
