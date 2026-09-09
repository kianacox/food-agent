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
| `evals/`    | the gated evals: the checks, their judges, and the golden sets        |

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

`judge.eval.ts` runs first and grades the checks themselves, against
hand-written replies whose verdicts are already known — a balanced set per
rule, because a judge that passes everything looks perfect against the agent.
The other four files then put the real agent under each rule in turn.

| eval                          | the rule it proves                                              |
| ----------------------------- | --------------------------------------------------------------- |
| `judge.eval.ts`               | the checks agree with 58 replies whose verdicts are already known |
| `gluten-free.eval.ts`         | gluten is always given in its gluten-free form                    |
| `dairy.eval.ts`               | dairy is in the dish, never the thing the dish is built on        |
| `no-borrowed-constraints.eval.ts` | a meal for the child alone carries none of the household's other rules |
| `seasonal-tool.eval.ts`       | the seasonal tool fires exactly once, for the right month         |

The gluten check has two halves: a keyword filter catches the blatant failures
for free, and only when it finds nothing does an LLM-as-judge read the reply.
The other two are judged outright, because a word list there could only ever be
wrong in the direction that fails good answers. No denylist can tell a sprinkle
of cheese from a cheese sauce, since both say "cheese"; none can tell a borrowed
gluten rule from a refused one, since both say "gluten-free".

The seasonal eval reads no prose at all. It asserts on the tool trace —
`runAgentTraced` returns what the agent did alongside what it said — because a
reply can list September produce from memory and read as a pass while the tool
was never consulted.

The borrowed-constraint eval runs the other way round from the rest: it fails an
answer for being too careful. An agent that quietly applies the household's
gluten rule to a meal for the child alone reads as responsible and is taking
food off her plate for a reason that is not about her.

Every check is a plain function taking the client, so the unit tests under
`evals/` drive them with a fake one and cost nothing.

A failure gives you the question, the whole reply and the verdict as JSON, plus
the tool trace where the rule was about one — enough to decide whether the
prompt, the guardrail or the eval is what needs changing. It goes to the
terminal, and to `evals/failures/`, one file per run named for the UTC time the
run started. Only a failing run writes a file, so an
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
