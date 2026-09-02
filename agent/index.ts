import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { household } from "./household.ts";
import { buildSystemPrompt } from "./system-prompt.ts";
import { runTool, tools } from "./tools/index.ts";

export const MAX_TURNS = 10;

/**
 * One side of the conversation as a person would read it back. Plain text, not
 * SDK content blocks: tool calls and their results are this loop's business and
 * never leave it, so a caller holding a transcript holds only what was said.
 */
export type Turn = { role: "user" | "assistant"; content: string };

/**
 * Takes the whole conversation, not just the latest question, because a
 * follow-up ("something faster?") means nothing without the turns before it.
 * The caller owns the transcript — this loop is stateless between calls.
 *
 * The client is injected: the one DI seam, so a mock can drive this in tests.
 */
export async function runAgent(
  client: Anthropic,
  conversation: Turn[],
  systemPrompt: string,
): Promise<string> {
  // Both are caller bugs rather than conversational turns, and both would
  // otherwise reach the API as a request it cannot sensibly answer.
  if (conversation.length === 0) {
    throw new Error("runAgent: conversation must hold at least one turn");
  }
  if (conversation.at(-1)?.role !== "user") {
    throw new Error("runAgent: conversation must end with a user turn");
  }

  // Copied, so the tool_use and tool_result turns this loop appends stay inside
  // it and the caller's transcript keeps holding only what was said.
  const messages: Anthropic.MessageParam[] = [...conversation];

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
  // chat supplies it for real; this demonstrates one target, not a default.
  console.log(
    await runAgent(
      client,
      [{ role: "user", content: "What should I have for dinner tonight?" }],
      buildSystemPrompt(household, ["Kiana"]),
    ),
  );
}
