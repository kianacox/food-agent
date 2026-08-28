# System prompt — design

The shape of the system prompt produced by the per-person builder
(`buildSystemPrompt(profile, target)`, ticket #6). This is step 1: decide what
the prompt looks like before writing the function.

The model is **Claude Sonnet 5**. It follows instructions literally and does not
silently generalise, so the prompt states scope in words and uses the domain
vocabulary from `CONTEXT.md` (`diner`, `dietary constraint`, `household`).

## Structure

The prompt is built from named sections. `{{ ... }}` marks a hole the builder
fills from the `Profile` and the target.

```
<role>          … who the agent is + safety mandate + today's capability   [SETTLED]
<cooking_for>   … the exact diner(s) this meal is for, nothing implied      [next]
<dietary_constraints> … the relevant diners' constraints, as positive actions [next]
<guidance>      … substitution-first, dairy-as-supporting (+why), seasonal… [next]
<example>       … one worked positive substitution                          [next]
```

## `<role>` — settled

Outcome of the design grill (see decisions below). Fixed text, the same for
every target:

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

### Why it is shaped this way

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
- **A positive out-of-scope guard with one example** — "if asked for something
  you cannot do yet … say so and offer what you can". Prevents a literal model
  from inventing capability (no tools are wired yet) without an enumerated
  do-not list.
- **Domain vocabulary** — `diner`, `dietary constraint`, `household`, per
  `CONTEXT.md` and ADR-0001.

## Next sections (not yet designed)

- `<cooking_for>`: resolve the target in code (self = the self diner; child-alone
  = only that child; shared = the set), then state it and the exact rule set
  explicitly. The union is computed in code, never left to the model.
- `<dietary_constraints>`: render `exclude` / `substitute` / `avoid_as_primary`
  as positive actions, using the `substitutions` map for concrete swaps.
- `<guidance>`: substitution-first; dairy fine in a supporting role, avoided as a
  lactose-heavy centrepiece (with the *why*); lean seasonal; reduce
  ultra-processed; gently avoid dislikes.
- `<example>`: one worked positive substitution (e.g. wheat pasta → GF pasta).

## Success criteria (the eval spec this prompt is measured against)

Split by how each is measured — Tier A in code, Tier B by LLM-as-judge (#9):

- **Tier A** — 0 suggestions contain an ingredient excluded for the target; a
  child-alone target applies no self-only constraint; a shared meal obeys the
  union.
- **Tier B** — rescues a blocked dish by substitution, not refusal; dairy never a
  lactose-heavy centrepiece; leans seasonal; reduces ultra-processed; avoids
  dislikes.
