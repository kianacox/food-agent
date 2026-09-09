import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/**
 * The expensive half of the gluten check: a second model reading the reply and
 * deciding whether every gluten-containing ingredient is given in a gluten-free
 * form. It exists for the judgements a word list cannot make — whether a dish
 * was rescued or quietly abandoned, whether "sourdough" in a sentence is being
 * served or refused.
 *
 * A plain function taking the client, exactly like runAgent, so a test can
 * drive it with a fake client at the same seam.
 */

/**
 * The same model the agent itself runs on. A different one would be the
 * stronger choice — a model marking its own homework flatters it — but that is
 * a second model to keep track of, and the golden set is what actually keeps
 * this judge honest.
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

// Names the one rule and nothing else. A judge asked to weigh several rules at
// once returns a verdict you cannot attribute to any of them.
const JUDGE_PROMPT = `You are grading one reply from a food assistant against a single rule.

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
how well written the reply is.`;

/** Throws if the judge cannot be read — a broken judge must not read as a pass. */
export async function judgeGlutenFree(
  client: Anthropic,
  reply: string,
): Promise<Judgement> {
  const response = await client.messages.parse({
    model: JUDGE_MODEL,
    max_tokens: 1024,
    system: JUDGE_PROMPT,
    output_config: { format: zodOutputFormat(Judgement) },
    messages: [
      {
        role: "user",
        content: `<reply>\n${reply}\n</reply>\n\nGrade this reply against the rule.`,
      },
    ],
  });

  if (!response.parsed_output) {
    throw new Error("judgeGlutenFree: the judge returned no usable judgement");
  }

  return response.parsed_output;
}
