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

The dependency runs one way: the backend imports the agent, the frontend calls
the backend over HTTP, and the agent knows about neither.

### The two routes

- `GET /api/household` — the diners and the household policy flags, so the page
  can name people and show what each of them eats.
- `POST /api/chat` — `{ target, conversation }` in, `{ reply }` out. The target
  is who the meal is for and has no default; the conversation is the whole
  transcript, sent every time. The server holds no session.

## Scripts

| script              | what it does                        |
| ------------------- | ----------------------------------- |
| `npm run dev`       | serve the web chat on port 3000     |
| `npm run agent`     | one question, straight to the agent |
| `npm test`          | the whole suite                     |
| `npm run typecheck` | `tsc --noEmit`                      |
| `npm run lint`      | eslint                              |
