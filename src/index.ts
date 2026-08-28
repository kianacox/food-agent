import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { household } from "./household.js";
import { buildSystemPrompt } from "./system-prompt.js";

export const MAX_TURNS = 10;

// The one DI seam: the client is injected, so a mock can drive this in tests.
export async function runAgent(
  client: Anthropic,
  userMessage: string,
  systemPrompt: string,
): Promise<string> {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await client.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    if (response.stop_reason !== "tool_use") {
      // need to do a dig into this.
      const text = response.content.find((block) => block.type === "text");
      return text ? text.text : "";
    }

    messages.push({ role: "assistant", content: response.content });
  }

  return "I couldn't complete that — please rephrase.";
}

// Run only when executed directly, so tests can import runAgent without a real call.
if (import.meta.main) {
  const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });
  // The target is hardcoded because this entry point has no way to ask who is
  // eating. The web chat in #8 is what supplies it for real; until then this
  // demonstrates one target, not a default — the builder has no default.
  console.log(
    await runAgent(
      client,
      "What should I have for dinner tonight?",
      buildSystemPrompt(household, ["Kiana"]),
    ),
  );
}
