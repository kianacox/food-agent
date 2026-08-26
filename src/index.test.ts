import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import { runAgent, MAX_TURNS } from "./index.js";

function fakeClient(create: ReturnType<typeof vi.fn>): Anthropic {
  return { messages: { create } } as unknown as Anthropic;
}

describe("runAgent", () => {
  it("returns the model response when it stops without a tool call", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "Roast at 200°C for 20 minutes" }],
    });
    const client = fakeClient(create);
    const reply = await runAgent(client, "How do I roast a chicken?");

    expect(reply).toBe("Roast at 200°C for 20 minutes");
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("degrades gracefully when max turns on loop is reached", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "tool_use",
      content: [
        { type: "text", text: "Roast at 200°C for 20 minutes" },
        {
          type: "tool_use",
          id: "t1",
          name: "roast",
          input: { temperature: 200, time: 20 },
        },
      ],
    });
    const client = fakeClient(create);
    const reply = await runAgent(client, "Loop forever and ever and ever");

    expect(reply).toBe("I couldn't complete that — please rephrase.");
    expect(create).toHaveBeenCalledTimes(MAX_TURNS);
  });
});
