# food-agent

Personal, deeply-customised food agent — GF/lactose-aware meal &amp; shopping assistant. AI-engineering capstone (raw Anthropic SDK agent loop + evals).

## Running it

```bash
cp .env.example .env   # then fill in ANTHROPIC_API_KEY and HOUSEHOLD_TOKEN
npm install
npm run dev            # http://localhost:3000
```

`npm run agent` runs the agent once from the terminal instead, for a hardcoded
question and target.

## Layout

| directory   | what lives there                                                     |
| ----------- | -------------------------------------------------------------------- |
| `agent/`    | the agent itself: the loop, the system prompt, the household, the tools |
| `backend/`  | an Express server that serves the page and proxies the chat to the agent |
| `frontend/` | the web chat — plain HTML, CSS and JavaScript, no build step          |
| `evals/`    | the gated evals: the gluten check, its judge, and the golden set      |

The dependency runs one way: the backend imports the agent, the frontend calls
the backend over HTTP, and the agent knows about neither.

### The two routes

- `GET /api/household` — the diners and the household policy flags, so the page
  can name people and show what each of them eats.
- `POST /api/chat` — `{ target, conversation }` in, `{ reply }` out. The target
  is who the meal is for and has no default; the conversation is the whole
  transcript, sent every time. The server holds no session.

## Evals

`npm run eval` runs the gated tier: real calls to the real API, against the real
agent. It is a separate vitest config, so `npm test` and CI never touch it and
tokens are only ever spent on purpose.

Two files run there. `judge.eval.ts` grades the check itself against twenty
hand-written replies whose verdicts are already known — ten that obey the gluten
rule and ten that break it — because a judge that passes everything looks
perfect against the agent. `gluten-free.eval.ts` then asks the agent four
gluten-shaped questions and checks its answers.

The check has two halves. A keyword filter catches the blatant failures for
free, and only when it finds nothing does an LLM-as-judge read the reply. Both
are plain functions taking the client, so the unit tests under `evals/` drive
them with a fake one.

A failure gives you the question, the whole reply and the verdict as JSON —
enough to decide whether the prompt, the guardrail or the eval is what needs
changing. It goes to the terminal, and to `evals/failures/`, one file per run
named for the UTC time the run started. Only a failing run writes a file, so an
empty directory means the last run was clean. The directory is not committed.

## Scripts

| script              | what it does                        |
| ------------------- | ----------------------------------- |
| `npm run dev`       | serve the web chat on port 3000     |
| `npm run agent`     | one question, straight to the agent |
| `npm test`          | the whole suite                     |
| `npm run eval`      | the gated evals — spends tokens     |
| `npm run typecheck` | `tsc --noEmit`                      |
| `npm run lint`      | eslint                              |
