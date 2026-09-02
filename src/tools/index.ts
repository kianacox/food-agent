import type { Anthropic } from "@anthropic-ai/sdk";
import { runSeasonalProduce, seasonalProduceTool } from "./seasonal-produce.ts";

/**
 * A result rather than an exception, because invalid arguments are not an
 * error in the program — they are a turn in the conversation. The model reads
 * the reason and tries again, which only works if the failure travels as a
 * value all the way to the tool_result that carries it.
 */
export type ToolAnswer =
  | { ok: true; content: string }
  | { ok: false; error: string };

export const tools: Anthropic.Tool[] = [seasonalProduceTool];

const handlers: Record<string, (input: unknown) => ToolAnswer> = {
  [seasonalProduceTool.name]: runSeasonalProduce,
};

// Picked from the SDK block rather than restated, so a test can write a call
// by hand without the fields only a real API response carries.
type ToolCall = Pick<Anthropic.ToolUseBlock, "id" | "name" | "input">;

function failed(id: string, message: string): Anthropic.ToolResultBlockParam {
  return {
    type: "tool_result",
    tool_use_id: id,
    content: message,
    is_error: true,
  };
}

/** Never throws: every failure comes back as an error tool_result. */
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
    // failed answer, so anything caught here is a genuine defect.
    return failed(
      block.id,
      error instanceof Error ? error.message : String(error),
    );
  }
}
