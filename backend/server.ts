import "dotenv/config";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import { z } from "zod";
import { household } from "../agent/household.ts";
import { runAgent, type Turn } from "../agent/index.ts";
import { buildSystemPrompt } from "../agent/system-prompt.ts";

const FRONTEND = join(fileURLToPath(new URL("..", import.meta.url)), "frontend");

// Parsed rather than coerced: Number("eight") is NaN, and listen(NaN) picks a
// random free port, so the server comes up "fine" on an address nobody knows.
const PORT = z.coerce
  .number()
  .int()
  .min(1)
  .max(65535)
  .parse(process.env["PORT"] ?? 3000);

/** Injected, not imported, so the routes can be tested without an API key. */
export type AskAgent = (target: string[], conversation: Turn[]) => Promise<string>;

const dinerNames = household.diners.map((diner) => diner.name);

/**
 * The prompt builder throws on all of these, and that throw stays the real
 * guarantee. They are repeated here so a caller's mistake reads as a 400
 * rather than surfacing as a 500 from deeper down.
 */
const Target = z
  .array(z.string())
  .nonempty("Somebody has to be eating.")
  .refine((names) => new Set(names).size === names.length, {
    message: "That names a diner more than once.",
  })
  .refine((names) => names.every((name) => dinerNames.includes(name)), {
    message: "No such diner in this household.",
  });

/**
 * The transcript the browser holds, sent back whole on every request: the
 * server keeps no session, so a reload starts a fresh conversation and two tabs
 * never bleed into each other.
 *
 * Only the roles a person can see are accepted — a `system` turn arriving from
 * the page would be someone writing instructions straight into the prompt.
 */
const Conversation = z
  .array(
    z
      .object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1),
      })
      .strict(),
  )
  .nonempty("There is nothing to answer.");

const ChatRequest = z
  .object({ target: Target, conversation: Conversation })
  .strict();

export function createApp({ askAgent }: { askAgent: AskAgent }) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Substitutions are left out: kitchen knowledge the prompt renders, which
  // nothing on the page has a use for.
  app.get("/api/household", (_req, res) => {
    res.json({
      diners: household.diners,
      preferSeasonal: household.preferSeasonal,
      minimiseUltraProcessed: household.minimiseUltraProcessed,
    });
  });

  app.post("/api/chat", async (req, res) => {
    const parsed = ChatRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Bad request." });
      return;
    }

    const { target, conversation } = parsed.data;
    try {
      res.json({ reply: await askAgent(target, conversation) });
    } catch (error) {
      // The reason belongs in the operator's log, not in the browser: a failure
      // here is an API key or a rate limit, and neither is the diner's to read.
      console.error("chat failed:", error);
      res.status(500).json({
        error: "The kitchen is closed just now — try again in a moment.",
      });
    }
  });

  app.use(express.static(FRONTEND));

  return app;
}

export function askAnthropic(client: Anthropic): AskAgent {
  return (target, conversation) =>
    runAgent(client, conversation, buildSystemPrompt(household, target));
}

// Guarded so tests can import createApp without starting a server.
if (import.meta.main) {
  const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });
  createApp({ askAgent: askAnthropic(client) }).listen(PORT, () => {
    console.log(`\n  food agent -> http://localhost:${PORT}\n`);
  });
}
