// PROTOTYPE — throwaway. Answers "what should the web chat in #8 look like?".
// Three structurally different variants on one route, switchable via ?variant=.
// Run with: npm run prototype
//
// The chat endpoint is a STUB. This prototype is about looks and layout, not
// about the agent, so it never calls the real runAgent and needs no API key.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC = join(fileURLToPath(new URL(".", import.meta.url)), "public");
const PORT = 4173;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

// Canned replies, cycled through. Long enough to show real text density.
const REPLIES = [
  "Ooh, lunch! It's September, so the runner beans and courgettes are having a moment. How about a courgette and lemon risotto — naturally gluten-free, and I'd use a splash of stock rather than a mountain of parmesan so the dairy stays a supporting act. Want it quicker than 25 minutes?",
  "Got it — quicker. Swap the risotto for a courgette and runner bean stir-fry over rice noodles, with gluten-free soy sauce. Twelve minutes, one pan. Shall I make it enough for two?",
  "For both of you then. Wednesday is a noodles-and-cheese sort of diner, so I'd split the pan at the end: her half gets a handful of cheddar stirred through, yours stays as is. Nothing with prawns in sight, promise.",
  "Here's the shopping shortfall for that: rice noodles, runner beans, spring onions, a lime. Everything else I'd expect you already have. Want me to check that against the pantry once it's wired up?",
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (req.method === "POST" && url.pathname === "/api/chat") {
    const turn = Number(url.searchParams.get("turn") ?? 0);
    const reply = REPLIES[turn % REPLIES.length];
    // Fake latency so the typing state is visible.
    setTimeout(() => {
      res.writeHead(200, { "content-type": TYPES[".json"]! });
      res.end(JSON.stringify({ reply }));
    }, 900);
    return;
  }

  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  try {
    const body = await readFile(join(PUBLIC, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "text/plain" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});

server.listen(PORT, () => {
  console.log(`\n  prototype chat UI -> http://localhost:${PORT}/?variant=A\n`);
});
