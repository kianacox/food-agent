import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { household } from "./household.ts";
import { buildSystemPrompt } from "./system-prompt.ts";
import { runTool, tools } from "./tools/index.ts";

export const MAX_TURNS = 10;

/**
 * One side of the conversation as a person would read it back. Plain text, not
 * SDK content blocks: tool calls and their results never leave this loop.
 */
export type Turn = { role: "user" | "assistant"; content: string };

/**
 * One call the model made to a tool, as somebody outside the loop can observe
 * it. Name and arguments only: the id matters to the API, not to anyone asking
 * whether the right tool fired with the right month.
 */
export type ToolCall = { name: string; input: unknown };

/**
 * A finished run: what the agent said, and what it did to get there. The trace
 * is what an eval asserts on when the behaviour under test is a tool call
 * rather than a sentence — model wording drifts, a tool call does not.
 */
export type AgentRun = { reply: string; toolCalls: ToolCall[] };

/**
 * Takes the whole conversation, not just the latest question, because a
 * follow-up ("something faster?") means nothing without the turns before it.
 *
 * The client is injected: the one DI seam, so a mock can drive this in tests.
 */
export async function runAgentTraced(
  client: Anthropic,
  conversation: Turn[],
  systemPrompt: string,
): Promise<AgentRun> {
  // Caller bugs rather than conversational turns: both would otherwise reach
  // the API as a request it cannot sensibly answer.
  if (conversation.length === 0) {
    throw new Error("runAgent: conversation must hold at least one turn");
  }
  if (conversation.at(-1)?.role !== "user") {
    throw new Error("runAgent: conversation must end with a user turn");
  }

  // Copied, so the tool_use and tool_result turns appended below stay inside
  // this loop.
  const messages: Anthropic.MessageParam[] = [...conversation];

  // Every call the model makes, including one the tool rejected: a retry is two
  // calls, and an eval asking "exactly once" has to be able to see that.
  const toolCalls: ToolCall[] = [];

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
      return { reply: text ? text.text : "", toolCalls };
    }

    // Verbatim: the API matches each result to its call by the id inside these
    // blocks, so a rewritten assistant turn leaves the results pointing nowhere.
    messages.push({ role: "assistant", content: response.content });

    // Every tool_use block must be answered, in one user turn, before the model
    // will say anything else — an unanswered call is a protocol error, hence
    // mapping over all of them rather than handling the first.
    const calls = response.content.filter((block) => block.type === "tool_use");
    toolCalls.push(...calls.map(({ name, input }) => ({ name, input })));

    messages.push({ role: "user", content: calls.map(runTool) });
  }

  return { reply: "I couldn't complete that — please rephrase.", toolCalls };
}

/**
 * The plain answer, for every caller that only wants what the agent said. The
 * trace exists for the evals; the web chat has no use for it.
 */
export async function runAgent(
  client: Anthropic,
  conversation: Turn[],
  systemPrompt: string,
): Promise<string> {
  const { reply } = await runAgentTraced(client, conversation, systemPrompt);
  return reply;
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
