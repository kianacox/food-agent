import type { Anthropic } from "@anthropic-ai/sdk";
import { runSeasonalProduce, seasonalProduceTool } from "./seasonal-produce.ts";

/**
 * What a tool hands back: the answer for the model, or the reason it could not
 * be given.
 *
 * A result rather than an exception, because invalid arguments are not an
 * error in the program — they are a turn in the conversation. The model reads
 * the reason and tries again, which only works if the failure travels as a
 * value all the way to the tool_result that carries it.
 */
export type ToolAnswer =
  | { ok: true; content: string }
  | { ok: false; error: string };

/** Every tool the agent is given, in the shape the API expects. */
export const tools: Anthropic.Tool[] = [seasonalProduceTool];

/**
 * What actually runs when the model asks for a tool. Keyed by the same name
 * the API sees, so a tool cannot be offered without an implementation behind
 * it — or implemented under a name the model was never told about.
 */
const handlers: Record<string, (input: unknown) => ToolAnswer> = {
  [seasonalProduceTool.name]: runSeasonalProduce,
};

/**
 * The parts of a tool_use block this needs: what was called, with what, and
 * the id to answer against. Taken from the SDK block rather than restated, so
 * a real block is always assignable — and so a test can write one by hand
 * without the fields that only a real API response carries.
 */
type ToolCall = Pick<Anthropic.ToolUseBlock, "id" | "name" | "input">;

function failed(id: string, message: string): Anthropic.ToolResultBlockParam {
  return {
    type: "tool_result",
    tool_use_id: id,
    content: message,
    is_error: true,
  };
}

/**
 * Run one tool_use block and shape the answer into the tool_result the API
 * requires back.
 *
 * Never throws. A tool that fails is a turn the model can recover from — it
 * reads the error and tries again — whereas an exception here kills a
 * conversation over a malformed argument.
 */
export function runTool(block: ToolCall): Anthropic.ToolResultBlockParam {
  const handler = handlers[block.name];
  if (!handler) return failed(block.id, `No such tool: ${block.name}.`);

  try {
    const answer = handler(block.input);
    return answer.ok
      ? { type: "tool_result", tool_use_id: block.id, content: answer.content }
      : failed(block.id, answer.error);
  } catch (error) {
    // A backstop, not the validation path: handlers report bad arguments as a
    // failed answer, so anything caught here is a genuine defect. It still
    // goes to the model rather than past it — one broken tool call should not
    // take the conversation with it.
    return failed(
      block.id,
      error instanceof Error ? error.message : String(error),
    );
  }
}
