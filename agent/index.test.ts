import { describe, it, expect, vi } from "vitest";
import type { Anthropic } from "@anthropic-ai/sdk";
import { runAgent, runAgentTraced, MAX_TURNS, type Turn } from "./index.ts";

function fakeClient(create: ReturnType<typeof vi.fn>): Anthropic {
  return { messages: { create } } as unknown as Anthropic;
}

/** A one-question conversation — what most of these tests need. */
const ask = (text: string): Turn[] => [{ role: "user", content: text }];

describe("runAgent", () => {
  it("returns the model response when it stops without a tool call", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "Roast at 200°C for 20 minutes" }],
    });
    const client = fakeClient(create);
    const reply = await runAgent(
      client,
      ask("How do I roast a chicken?"),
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
    await runAgent(client, ask("Dinner?"), "<role>the system prompt</role>");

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

    const reply = await runAgent(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    expect(reply).toBe("Leeks, then.");
    expect(create).toHaveBeenCalledTimes(2);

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

    await runAgent(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    const secondTurn = create.mock.calls[1][0];
    expect(secondTurn.messages.at(-2)).toEqual({
      role: "assistant",
      content: [toolUse],
    });
  });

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

    const reply = await runAgent(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    expect(reply).toBe("Blackberries, then.");
    expect(create).toHaveBeenCalledTimes(3);

    // One array is pushed to across the run, so every call records the same
    // reference — read the finished transcript by position rather than asking
    // an earlier call what its last message was.
    const transcript = create.mock.calls[2][0].messages;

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
      ask("Loop forever and ever and ever"),
      "<role>test</role>",
    );

    expect(reply).toBe("I couldn't complete that — please rephrase.");
    expect(create).toHaveBeenCalledTimes(MAX_TURNS);
  });

  it("sends every prior turn, so a follow-up can refer back", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "Rice noodles, then." }],
    });

    await runAgent(
      fakeClient(create),
      [
        { role: "user", content: "What's for lunch?" },
        { role: "assistant", content: "Courgette risotto." },
        { role: "user", content: "Something faster?" },
      ],
      "<role>x</role>",
    );

    expect(create.mock.calls[0][0].messages).toEqual([
      { role: "user", content: "What's for lunch?" },
      { role: "assistant", content: "Courgette risotto." },
      { role: "user", content: "Something faster?" },
    ]);
  });

  it("leaves the caller's conversation untouched", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "tool_use",
      content: [
        {
          type: "tool_use",
          id: "t1",
          name: "check_seasonal_produce",
          input: { month: 8 },
        },
      ],
    });
    const conversation: Turn[] = [{ role: "user", content: "Dinner?" }];

    await runAgent(fakeClient(create), conversation, "<role>x</role>");

    expect(conversation).toEqual([{ role: "user", content: "Dinner?" }]);
  });

  it("refuses a conversation with nothing to answer", async () => {
    const create = vi.fn();

    await expect(runAgent(fakeClient(create), [], "<role>x</role>")).rejects.toThrow(
      /at least one/,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("refuses a conversation whose last turn is not the diner's", async () => {
    const create = vi.fn();

    await expect(
      runAgent(
        fakeClient(create),
        [
          { role: "user", content: "Dinner?" },
          { role: "assistant", content: "Risotto." },
        ],
        "<role>x</role>",
      ),
    ).rejects.toThrow(/must end with/);
    expect(create).not.toHaveBeenCalled();
  });
});

describe("runAgentTraced", () => {
  it("reports the reply and no tool calls when the model used none", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "Roast a chicken." }],
    });

    const run = await runAgentTraced(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    expect(run).toEqual({ reply: "Roast a chicken.", toolCalls: [] });
  });

  it("records every tool call the model made, in order, with its arguments", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_1",
            name: "check_seasonal_produce",
            input: { month: 8 },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_2",
            name: "check_seasonal_produce",
            input: { month: 11 },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "end_turn",
        content: [{ type: "text", text: "Blackberries now, sprouts later." }],
      });

    const run = await runAgentTraced(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    expect(run).toEqual({
      reply: "Blackberries now, sprouts later.",
      toolCalls: [
        { name: "check_seasonal_produce", input: { month: 8 } },
        { name: "check_seasonal_produce", input: { month: 11 } },
      ],
    });
  });

  it("records a call the tool rejected, so a retry reads as two calls", async () => {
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
        stop_reason: "end_turn",
        content: [{ type: "text", text: "Sorry." }],
      });

    const run = await runAgentTraced(fakeClient(create), ask("Dinner?"), "<role>x</role>");

    expect(run.toolCalls).toEqual([
      { name: "check_seasonal_produce", input: { month: "September" } },
    ]);
  });

  it("reports the trace even when the loop runs out of turns", async () => {
    const create = vi.fn().mockResolvedValue({
      stop_reason: "tool_use",
      content: [
        {
          type: "tool_use",
          id: "t1",
          name: "check_seasonal_produce",
          input: { month: 8 },
        },
      ],
    });

    const run = await runAgentTraced(
      fakeClient(create),
      ask("Loop forever"),
      "<role>x</role>",
    );

    expect(run.reply).toBe("I couldn't complete that — please rephrase.");
    expect(run.toolCalls).toHaveLength(MAX_TURNS);
  });
});
