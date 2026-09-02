import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { household } from "./household.ts";
import { buildSystemPrompt } from "./system-prompt.ts";
import { runTool, tools } from "./tools/index.ts";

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
      tools,
      tool_choice: { type: "auto", disable_parallel_tool_use: true },
      messages,
    });

    if (response.stop_reason !== "tool_use") {
      const text = response.content.find((block) => block.type === "text");
      return text ? text.text : "";
    }

    // Verbatim: the API matches each result to its call by the id inside these
    // blocks, so a rewritten assistant turn leaves the results pointing nowhere.
    messages.push({ role: "assistant", content: response.content });

    // Every tool_use block must be answered, in one user turn, before the model
    // will say anything else — an unanswered call is a protocol error, hence
    // mapping over all of them rather than handling the first.
    const results = response.content
      .filter((block) => block.type === "tool_use")
      .map(runTool);

    messages.push({ role: "user", content: results });
  }

  return "I couldn't complete that — please rephrase.";
}

// Guarded so tests can import runAgent without making a real call.
if (import.meta.main) {
  const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });
  // Hardcoded because this entry point has no way to ask who is eating. The web
  // chat in #8 supplies it for real; this demonstrates one target, not a default.
  console.log(
    await runAgent(
      client,
      "What should I have for dinner tonight?",
      buildSystemPrompt(household, ["Kiana"]),
    ),
  );
}
