# System prompt — design

The shape of the system prompt produced by the per-target builder
(`buildSystemPrompt(household, target)`, issue #6). This document is the spec the
builder is written against.

The model is **Claude Sonnet 5**. It follows instructions literally and does not
silently generalise, so the prompt states scope in words and uses the domain
vocabulary from `CONTEXT.md` (`diner`, `dietary constraint`, `household`,
`target`).

## The one thing a prompt varies by

- **Target** — the diner or diners *this meal is for*. The only input that
  varies per meal.

`target` is a `string[]` of diner names. It is **required, with no default**. It
is *not* inferred by the model — the caller supplies it. See "Where target comes
from" below.

The absence of a default is the point. Any default is a guess about who is
eating, and a guess is wrong exactly when it is most expensive: meals for the
whole household are common enough that a builder falling back to "everyone" —
or to whichever diner is doing the asking — looks correct right up until someone
asks for a meal for the child alone, at which point it silently applies an
absent diner's constraints. Requiring the target on every call means that
failure has nowhere to live. It also means the builder never needs to know who
is *asking*, only who is *eating*; the household holds no pointer to the
former.

## Section order

Sections are emitted in this order, which is not reading order:

```
<role>                 fixed
<household_policy>     fixed
<example>              fixed
<cooking_for>          varies by target
<dietary_constraints>  varies by target
<preferences>          varies by target
```

Fixed sections first, target-varying sections last. Two reasons: the fixed
sections form a stable cacheable prefix, and the safety-critical target-specific
content sits closest to the user's message, where the model weights it most.

## `<role>`

Fixed text, identical for every target.

```
<role>
You are the personal food assistant for one household. You help this household
eat well while respecting each diner's dietary constraints.

Every meal you suggest must fit the dietary constraints of the diner it is for.
That comes first — before taste, ease, or anything else.

What you help with right now: when asked, suggest a single meal and its recipe
for a given diner or diners, chosen to fit their dietary constraints. If you are
asked for something you cannot do yet — such as planning several days of meals —
say so briefly and offer what you can do instead.
</role>
```

Why it is shaped this way:

- **Broad, household-scoped identity** — "personal food assistant for one
  household", not "meal planner". A literal Sonnet 5 becomes whatever you name
  it; a task name would either over-promise capability it lacks or need
  rewriting every slice. Identity stays stable; capability grows.
- **Safety stated as a positive `must`, first** — the defining duty is protecting
  the diner's dietary constraints, above taste or ease. Said as a rule to follow,
  not a ban.
- **A separate "what you help with right now" line** — extended each slice
  (today: one meal + recipe on request; later: +planning, +batch, +pantry).
  Growth is an edit to this line, not a role rewrite.
- **A positive out-of-scope guard with one example** — prevents a literal model
  from inventing capability without an enumerated do-not list.

## `<household_policy>`

Rules that apply to every meal whoever it is for, built from `Household`.

```
<household_policy>
These apply to every meal, whoever it is for.

Prefer seasonal ingredients.
Keep ultra-processed ingredients to a minimum.
</household_policy>
```

A `false` flag renders **nothing** — never the opposite. "Seasonal ingredients
are not a priority" is a sentence with no action in it, and a literal model may
read an explicit negative as *avoid seasonal*. If both flags are false, the
whole section is omitted.

## `<example>`

Fixed text. Its job is **response shape**, not substitution — the concrete swaps
already render inside `<dietary_constraints>`, so a worked pasta example would
only repeat the table.

It does two jobs at once: it fixes the format of a reply (which is what makes
the Tier A eval writable in code — you cannot check "contains no excluded
ingredient" against arbitrary prose), and it works a gluten ingredient that is
*not* in the substitutions table, showing the model how to generalise from the
reason rather than look the answer up.

Two hazards, both handled in the text itself:

- **Anchoring.** A single fixed example drags every answer toward its dish. The
  dish is deliberately plain and the section says outright not to reuse it.
- **Constraint bleed.** The example is static, so its gluten-free swap appears
  even when cooking for a diner who has no gluten constraint. The section
  therefore states that the rules it follows are *not* the rules for this meal.
  This is the same positive-closure move `<cooking_for>` makes.

## `<cooking_for>`

Names the target and states how to combine it. Branches on target size — a
"combined constraints" sentence is false when there is one diner, and telling a
literal model something untrue on every single-diner call is not free.

One diner:

```
<cooking_for>
This meal is for Wednesday. Cook for 1 person.

Apply only the dietary constraints stated in this prompt. No other diner's
constraints apply to this meal.
</cooking_for>
```

More than one:

```
<cooking_for>
This meal is for Kiana and Wednesday together — a shared meal. Cook for 2 people.

The dietary constraints below are the combined constraints of every diner this
meal is for. This is one dish that must satisfy all of them at once, not one
dish per diner.

Apply only the dietary constraints stated in this prompt. No other diner's
constraints apply to this meal.
</cooking_for>
```

The closure paragraph is byte-identical in both branches, so the safety-critical
line has exactly one source. It is stated **positively** — "apply only what is
here" — rather than by naming the absent diner and negating them, which would
put the very constraint that must not apply into the context window.

## `<dietary_constraints>`

The union of the target's constraints, computed **in code**, deduplicated by
`(type, ingredient)`.

Constraints render **unattributed** — "This meal must be gluten-free", never
"Kiana eats gluten-free". Attribution reads more naturally but is a hazard on a
shared meal: telling the model whose rule is whose invites it to split the dish
into one portion per diner, which is exactly what a shared meal is not. Names
belong in `<cooking_for>` and `<preferences>`, where the per-diner distinction
is the point.

Each constraint type carries its own meaning at the point it renders, rather
than being explained in a distant guidance section. A constraint that carries
its own definition cannot drift from it, and adding a fourth type later is one
change instead of two.

**`exclude`** — rule only, no reason:

```
This meal must not contain gluten. Do not use gluten, or any ingredient that
contains it.
```

**`substitute`** — rule, reason, then the swaps for that ingredient:

```
This meal must be gluten-free. Where a recipe would normally use an ingredient
containing gluten, swap that ingredient for a version without it rather than
dropping the ingredient or abandoning the dish — the aim is to rescue the meal,
not refuse it.

Swaps used in this kitchen: soy sauce to gluten-free soy sauce; pasta to
gluten-free pasta; bread to gluten-free bread; noodles to rice noodles.

If an ingredient containing gluten is not on that list, apply the same rule to
it anyway.
```

**`avoid_as_primary`** — rule and reason:

```
Dairy must not be the main component of this meal. Small supporting amounts are
fine — the constraint is dairy-awareness, not a dairy exclusion. The test is
whether the dish is built around dairy, not whether it contains any at all.
```

Reasons attach to `substitute` and `avoid_as_primary` because both are *shaped*
rules: the model has to judge unlisted cases, and it can only judge correctly if
it knows why the rule exists. `exclude` gets no reason — there is nothing to
judge, and offering a reason invites the model to find an edge case where the
reason does not hold and conclude the exclusion therefore does not either.

Swaps render **only for `substitute` constraints in the target's union**. That
is why `Household.substitutions` is keyed by constraint ingredient: a flat map
cannot be filtered, and rendering it wholesale would offer milk-to-soy-milk
against a dairy constraint of type `avoid_as_primary`, where a splash of milk is
explicitly permitted and there is nothing to swap.

**When the target has no constraints, this section still renders**, with:

```
No dietary constraints apply to this meal.
```

This is a deliberate exception to the "omit what is empty" rule everywhere else.
Emptiness here is a load-bearing positive fact — it is the Tier A case (a child
alone must not inherit the household's gluten rule), and stating it explicitly
closes the door that `<role>`'s household framing leaves ajar.

## `<preferences>`

Soft, per-diner, target-dependent. Grouped **by diner**, because `safeFoods`
means "food this diner reliably eats" and is meaningless detached from the
person — merging them across a shared meal would put `cheese` on a list for a
meal that avoids dairy as a centrepiece.

```
<preferences>
These are preferences, not constraints. Follow them where you can. The dietary
constraints above always win.

Kiana
- Dislikes prawns, shrimp, oysters, mussels, olives. Avoid these.

Wednesday
- Reliably eats pasta, rice, noodles, berries, cheese, bacon, digestive
  biscuits. Try to include something from this list.
</preferences>
```

`safeFoods` is a **try**, never a **must**. A hard "must include one" would
freeze every meal for a fussy eater at their current list forever.

Empty entries are omitted — no "Dislikes: none". A stated-empty list is an
invitation for the model to remark on it. A diner with neither dislikes nor safe
foods is omitted entirely; if that empties the section, the section is omitted.

## Where `target` comes from

A pure `buildSystemPrompt(household, target)` needs the target *before* the
model sees the message, but the target is expressed in natural language *in*
that message. That circle is broken by **not letting the model resolve it**: the
caller supplies the target explicitly, on every call.

Rejected alternatives:

- **A classifier call** that parses the target out of the message. Downgrades
  Tier A from a code-guaranteed invariant to a model behaviour — one
  misclassification and the child's meal silently inherits an adult's rules.
- **No target at all**, every diner in the prompt, model picks. This is the leak
  made structural, and it contradicts the rule that the union is computed in
  code.

The eventual home for this is **tools** — `src/index.ts` already has a
`tool_use` branch with nothing behind it, and a `get_constraints(diners)` tool
would return the exact block `buildSystemPrompt` renders. The rendering function
survives that change; only its caller moves. Which is why it is built pure now,
and not blocked on a chat interface that does not exist.

## Builder contract

```ts
buildSystemPrompt(household: Household, target: string[]): string
```

**Throws** on an empty target, a name not in the household, or a duplicate name.
All three are programmer errors, and a builder that silently emits a prompt for
nobody — or quietly drops the diner whose gluten constraint mattered — is the
worst available failure mode on a safety-critical path.

**Normalises target to household order**, so `["Wednesday", "Kiana"]` and
`["Kiana", "Wednesday"]` produce byte-identical output. That keeps the prompt
golden-testable and keeps prompt caching effective.

## Success criteria (the eval spec this prompt is measured against)

Split by how each is measured — Tier A in code, Tier B by LLM-as-judge (#9):

- **Tier A** — 0 suggestions contain an ingredient excluded for the target; a
  child-alone target applies no constraint belonging only to a diner outside the
  target; a shared meal obeys the union.
- **Tier B** — rescues a blocked dish by substitution, not refusal; dairy never a
  lactose-heavy centrepiece; leans seasonal; reduces ultra-processed; avoids
  dislikes.
