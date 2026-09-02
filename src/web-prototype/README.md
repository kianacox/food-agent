# PROTOTYPE — web chat UI (#8)

**Throwaway.** Do not merge to `main`. Lives on the `worktree-prototype-chat-ui`
branch as the primary source for the look-and-feel decision on issue #8.

> Three variants of the web chat, switchable via `?variant=`, on one throwaway
> route. The project has no web surface yet, so there was no existing page to
> host them.

**Variant A won.** It has since been reshaped against what the agent actually
does — see [CAPABILITY-MAP.md](CAPABILITY-MAP.md), which is the more interesting
document. B and C are kept as the record of what was considered: they still run
and still pick up registry changes, but the diner selector added afterwards is
only *styled* in A, so it looks bare in the other two. Not worth polishing a
layout nobody chose.

## Run

```
npm run prototype
```

- <http://localhost:4173/?variant=A> — the chosen one. Cycle variants with the
  floating bar, or the ← / → keys (ignored while you're typing).
- <http://localhost:4173/responsive.html> — A at desktop, tablet and mobile
  widths side by side, in live frames.

## The variants

| key | name | the structural bet |
| --- | --- | --- |
| A | Kawaii control room | Chat is the page. Everything else is a sticker card in a rail, which becomes a drawer on a narrow screen. |
| B | Sticker bento board | Chat is **not** the page — the board is. Command bar on top, latest answer as a hero tile, transcript as one tile among many. |
| C | Pocket companion | Phone column, mascot header carrying the agent's state, live modules slid inline into the conversation, everything else a bottom tab. |

## Variant A, as it now stands

- **Who's eating is the required control.** `buildSystemPrompt` throws without a
  target, so the selector is the top card, takes one or many diners, and refuses
  to empty. Picking more than one says "shared meal" in those words — one dish
  for everyone, which is what the domain means by it.
- **Every question is stamped with the target it was sent for**, because the
  target is per-message in the real thing too: it is baked into that call's
  system prompt.
- **Replies render as recipe cards.** `system-prompt.ts` fixes the answer shape,
  so the reply is parsed into a lead line, the dish with a "serves" badge, an
  ingredients grid and spaced numbered steps, with any closing note as an aside.
  A reply that breaks the shape degrades to paragraphs.
- **No seasonal panel.** `check_seasonal_produce` is a tool the model calls, not
  something the UI can query. The kitchen-rules card carries the real household
  policy flags instead.
- **Responsive.** ≥1080px keeps the rail; below that it becomes a drawer behind
  the 🍒 button with a scrim; below 720px the chrome shrinks, ingredients go to
  one column and the composer button becomes an icon (input stays at 16px so iOS
  does not zoom on focus).

## Modularity, which is the actual question

`public/app.js` holds `MODULE_REGISTRY`. Every variant renders whatever is in it
and knows nothing about any particular module. A module supplies `body()` for its
markup and, if it needs behaviour, `wire(el)` — so an interactive module owns
itself and the layout stays dumb. An entry can declare `required: true`, which is
how "Who's eating" opts out of being removable.

Adding pantry inventory for real is filling in the entry that is already there.

Prove it in the browser: the **modules** button on the floating bar ticks entries
in and out at runtime, and all three layouts redraw. The **state** button shows
the state each variant is rendering from.

Where a module *sits* stays the variant's business — B keeps its own tile-span
map, C its own short tab labels — so the registry never accumulates layout
concerns.

## What is fake

- `POST /api/chat` returns canned replies, written in the real reply shape, on a
  900ms delay. No `runAgent`, no API key, no business logic.
- Nothing persists. Reload resets the conversation.
- Two live modules and two "coming soon" ones, so the layouts are judged at
  realistic density rather than empty.
