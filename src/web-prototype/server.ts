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

// Canned replies, cycled through. Written in the shape system-prompt.ts fixes —
// why it fits, the dish, Serves N, Ingredients, a numbered Method, a closing
// note — so the UI is judged against a real reply and not a chat message.
const REPLIES = [
  `Courgettes are at their best right now and this keeps the dairy to a background note, so it works for you.

Courgette and lemon risotto
Serves 1

Ingredients
- 150g risotto rice
- 1 courgette, coarsely grated
- 1 small onion, finely chopped
- 700ml hot gluten-free vegetable stock
- 1 lemon, zest and juice
- 2 tbsp olive oil
- 1 tbsp grated parmesan
- Salt and pepper

Method
1. Soften the onion in the oil over a low heat for 8 minutes, until translucent but not coloured.
2. Stir in the rice and let it toast for a minute, until the grains look glassy at the edges.
3. Add the stock a ladle at a time, stirring, waiting for each to be absorbed before the next. About 18 minutes.
4. Stir the grated courgette through for the last 5 minutes so it keeps some bite.
5. Off the heat, beat in the lemon zest and juice, the parmesan, and plenty of pepper. Rest for 2 minutes before serving.

Stock cubes are a common hidden source of gluten, so this uses a gluten-free one. The parmesan is a seasoning here rather than the body of the dish, which keeps dairy out of the main role.`,

  `Faster, then — same vegetables, no stirring, and it comes in at about twelve minutes.

Courgette and runner bean noodles
Serves 1

Ingredients
- 100g rice noodles
- 1 courgette, cut into half moons
- 100g runner beans, sliced on the angle
- 2 spring onions, sliced
- 1 tbsp gluten-free soy sauce
- 1 tsp sesame oil
- 1 clove garlic, sliced
- 1 lime

Method
1. Soak the rice noodles in just-boiled water for 4 minutes, then drain.
2. Get a wide pan very hot with the sesame oil. Add the beans first and leave them alone for 2 minutes to catch.
3. Add the courgette and garlic, tossing for 2 minutes more.
4. Tip in the drained noodles and the soy sauce, tossing to coat.
5. Off the heat, add the spring onions and a good squeeze of lime.

Ordinary soy sauce is a wheat product, so this uses the gluten-free bottle. Rice noodles need no swap at all.`,

  `For both of you together, so this is one dish that has to work for each of you. Wednesday's noodles are doing the heavy lifting, and I've kept the cheese as something you add at the end rather than cook in.

Courgette and runner bean noodles, for two
Serves 2

Ingredients
- 200g rice noodles
- 2 courgettes, cut into half moons
- 200g runner beans, sliced on the angle
- 4 spring onions, sliced
- 2 tbsp gluten-free soy sauce
- 2 tsp sesame oil
- 2 cloves garlic, sliced
- 1 lime
- A handful of grated cheddar, to serve

Method
1. Soak the rice noodles in just-boiled water for 4 minutes, then drain.
2. Get your widest pan very hot with the sesame oil, and cook the beans for 2 minutes without moving them.
3. Add the courgette and garlic and toss for 3 minutes.
4. Add the noodles and soy sauce, tossing until everything is glossy.
5. Split between two bowls. Scatter the cheddar over Wednesday's, and finish both with spring onions and lime.

No prawns or olives anywhere near it. The cheese goes on one bowl at the table rather than through the pan, so the dish stays right for both of you.`,

  `Here's what that leaves you short of, assuming the store cupboard is stocked.

Runner beans, spring onions, a lime, and a courgette if you only have the one. The noodles, soy sauce, sesame oil and garlic you should already have.

I can't check that against your cupboard yet — the pantry isn't wired up. For now I'm guessing at what's in there.`,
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
