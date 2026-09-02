# PROTOTYPE — web chat UI (#8)

**Throwaway.** Do not merge to `main`. Lives on the `worktree-prototype-chat-ui`
branch as the primary source for the look-and-feel decision on issue #8.

> Three variants of the web chat, switchable via `?variant=`, on one throwaway
> route. The project has no web surface yet, so there was no existing page to
> host them.

## Run

```
npm run prototype
```

Then open <http://localhost:4173/?variant=A>. Cycle with the floating bar at the
bottom, or the ← / → keys (ignored while you're typing).

## The variants

| key | name                 | the structural bet                                                                                                 |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A   | Kawaii control room  | Chat is the page. Everything else is a sticker card in a permanent left rail. Pastel, thick outlines, hard shadows. |
| B   | Sticker bento board  | Chat is **not** the page — the board is. Command bar at the top, latest answer as a hero tile, transcript as one tile among many. Dark neon pop. |
| C   | Pocket companion     | Phone-shaped column, mascot header carrying the agent's state, live modules slid *inline* into the conversation, everything else a bottom tab. Comic outlines on cream. |

They disagree on purpose: where does a non-chat surface (pantry, shopping list,
week plan) go — a rail, a tile, or a tab?

## Modularity, which is the actual question

`public/app.js` holds `MODULE_REGISTRY`. Every variant renders whatever is in it
and knows nothing about any particular module. Adding pantry inventory later is
one entry; removing a surface is one deletion.

Prove it in the browser: the **modules** button on the floating bar ticks
entries in and out at runtime, and all three layouts redraw. The **state**
button shows the state each variant is rendering from.

The registry stays layout-blind — where a module *sits* is the variant's
business (e.g. B keeps its own `SPAN` map for tile sizes).

## What is fake

- `POST /api/chat` returns canned replies on a 900ms delay. No API key, no
  `runAgent`, no business logic. The question here is what it looks like.
- Nothing persists. Reload resets the conversation.
- Two live modules (household, seasonal) and three "coming soon" ones, so the
  layouts are judged at realistic density rather than empty.
