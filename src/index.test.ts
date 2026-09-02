import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import { runAgent, MAX_TURNS } from "./index.ts";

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
    const reply = await runAgent(
      client,
      "How do I roast a chicken?",
      "<role>test</role>",
    );

    expect(reply).toBe("Roast at 200°C for 20 minutes");
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("sends the system prompt on every turn", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "ok" }],
    });
    const client = fakeClient(create);
    await runAgent(client, "Dinner?", "<role>the system prompt</role>");

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ system: "<role>the system prompt</role>" }),
    );
  });

  it("runs the tool the model asks for and hands back the result", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_1",
            name: "check_seasonal_produce",
            input: { month: "8" },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "end_turn",
        content: [{ type: "text", text: "Leeks, then." }],
      });

    const reply = await runAgent(fakeClient(create), "Dinner?", "<role>x</role>");

    expect(reply).toBe("Leeks, then.");
    expect(create).toHaveBeenCalledTimes(2);

    // The result must come back in its own user turn, tied to the call by id —
    // the model says nothing else until every tool_use block is answered.
    const secondTurn = create.mock.calls[1][0];
    expect(secondTurn.messages.at(-1)).toEqual({
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "toolu_1",
          content: expect.stringContaining("September"),
        },
      ],
    });
  });

  it("keeps the assistant turn verbatim, so results still match their calls", async () => {
    const toolUse = {
      type: "tool_use",
      id: "toolu_1",
      name: "check_seasonal_produce",
      input: { month: "8" },
    };
    const create = vi
      .fn()
      .mockResolvedValueOnce({ stop_reason: "tool_use", content: [toolUse] })
      .mockResolvedValueOnce({
        stop_reason: "end_turn",
        content: [{ type: "text", text: "ok" }],
      });

    await runAgent(fakeClient(create), "Dinner?", "<role>x</role>");

    const secondTurn = create.mock.calls[1][0];
    expect(secondTurn.messages.at(-2)).toEqual({
      role: "assistant",
      content: [toolUse],
    });
  });

  // The recovery path end to end: a month the tool cannot read comes back as
  // an error result, and the model gets another turn to correct it rather than
  // the conversation ending on a malformed argument.
  it("hands a bad argument back to the model, which retries and answers", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_bad",
            name: "check_seasonal_produce",
            input: { month: "September" },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_good",
            name: "check_seasonal_produce",
            input: { month: 8 },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "end_turn",
        content: [{ type: "text", text: "Blackberries, then." }],
      });

    const reply = await runAgent(fakeClient(create), "Dinner?", "<role>x</role>");

    expect(reply).toBe("Blackberries, then.");
    expect(create).toHaveBeenCalledTimes(3);

    // One array is pushed to across the run, so every call records the same
    // reference — read the finished transcript by position rather than asking
    // an earlier call what its last message was.
    const transcript = create.mock.calls[2][0].messages;

    // The rejected call is answered with the reason, flagged so the model
    // reads it as a failure rather than as produce.
    expect(transcript[2]).toEqual({
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "toolu_bad",
          content: expect.stringContaining("whole number"),
          is_error: true,
        },
      ],
    });

    // The corrected call is answered normally.
    expect(transcript[4]).toEqual({
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "toolu_good",
          content: expect.stringContaining("September"),
        },
      ],
    });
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
    const reply = await runAgent(
      client,
      "Loop forever and ever and ever",
      "<role>test</role>",
    );

    expect(reply).toBe("I couldn't complete that — please rephrase.");
    expect(create).toHaveBeenCalledTimes(MAX_TURNS);
  });
});
