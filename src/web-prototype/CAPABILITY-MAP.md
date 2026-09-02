# What the agent can actually do (and what the UI may therefore show)

Read of `src/index.ts`, `src/system-prompt.ts`, `src/tools/*`, `src/household.ts`
as of this branch. This is what variant A was reshaped against.

## The entry point

```ts
runAgent(client, userMessage, systemPrompt): Promise<string>
buildSystemPrompt(household, target, now?): string
```

One question in, one plain-text answer out. That is the whole surface the UI
gets to call, which is what "UI holds no business logic" means in practice.

## What the UI is *obliged* to supply: the target

`buildSystemPrompt` takes `target` and **throws** on an empty target, an unknown
name, or a duplicate. There is no default, deliberately — a default would guess
who is eating and be wrong exactly where it is most expensive.

So a diner selector is not a nice-to-have panel. It is a required input on every
single message, and **the UI must make an empty selection impossible**. That is
why "Who's eating" is now the top card, is interactive, and cannot be removed.

Selecting more than one diner means a **shared meal**: one dish satisfying the
union of everyone's constraints, not a dish each. The UI says so, in those words,
rather than reading as a list of recipients.

## What the UI must NOT show: seasonal produce

`check_seasonal_produce` is a **tool the model calls mid-loop**, not a query the
UI can make. There is no "what's in season" entry point, and seasonality reaches
the diner as a sentence inside the reply ("the runner beans are having a
moment"), not as a panel.

The reason produce showed up at all is `household.preferSeasonal` — a household
policy applied to every meal. That flag is real, so the rail now carries a
"Kitchen rules" card showing the two policy flags, and the "In season now" list
is gone. **Verdict: the block was showing tool internals. Cut.**

## What the agent explicitly cannot do yet

`ROLE` says: suggest a single meal and its recipe for a given target, and if
asked for something else — "such as planning several days of meals" — say so and
offer what it can do instead.

So the "Week plan" card was promising a surface the agent is currently written to
refuse. **Cut.** Pantry and shopping list stay as `soon` cards: nothing
contradicts them, they just do not exist.

## What a reply actually looks like

The `EXAMPLE` section fixes the answer shape: one line on why the meal fits, then
the meal, then `Serves N`, an `Ingredients` list, and a numbered `Method`.

Replies are therefore **recipe-length and structured**, not chat-length. The
first prototype sized its bubbles for chatter. Variant A now renders headings,
bullet lists and numbered steps inside the agent bubble, and the canned replies
are recipe-shaped so the layout is judged at true density.

## Gap this surfaced for the #8 build (not a UI question)

`runAgent` takes a single `userMessage` and no history — there is no parameter
for prior turns. Issue #8's acceptance criteria require multi-turn conversation
preserved across a session, so **the entry point needs to accept a message list
before that criterion can be met**. The prototype fakes it client-side.

Also worth knowing when wiring for real: the call is non-streaming, capped at
`MAX_TURNS = 10` tool iterations, so a request can sit for a while with nothing
to show. The typing indicator is doing real work, not decoration.
