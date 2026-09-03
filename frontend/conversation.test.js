import { describe, it, expect } from "vitest";
import {
  withQuestion,
  withReply,
  withoutPendingQuestion,
  isUsableReply,
} from "./conversation.js";

const exchange = [
  { role: "user", content: "what's for dinner?" },
  { role: "assistant", content: "Courgette risotto." },
];

describe("withQuestion", () => {
  it("starts a conversation with the question", () => {
    expect(withQuestion([], "what's for dinner?")).toEqual([
      { role: "user", content: "what's for dinner?" },
    ]);
  });

  it("adds to a conversation the agent has answered", () => {
    expect(withQuestion(exchange, "something quicker?")).toEqual([
      ...exchange,
      { role: "user", content: "something quicker?" },
    ]);
  });

  it("leaves the conversation it was given alone", () => {
    const before = [...exchange];
    withQuestion(before, "something quicker?");
    expect(before).toEqual(exchange);
  });
});

describe("withReply", () => {
  it("adds the answer to the conversation", () => {
    const asked = withQuestion([], "what's for dinner?");
    expect(withReply(asked, "Courgette risotto.")).toEqual([
      { role: "user", content: "what's for dinner?" },
      { role: "assistant", content: "Courgette risotto." },
    ]);
  });

  it("leaves the conversation it was given alone", () => {
    const before = [...exchange];
    withReply(before, "Another one.");
    expect(before).toEqual(exchange);
  });
});

describe("withoutPendingQuestion", () => {
  it("drops a question the agent never answered", () => {
    const failed = [...exchange, { role: "user", content: "something quicker?" }];
    expect(withoutPendingQuestion(failed)).toEqual(exchange);
  });

  it("leaves an answered conversation as it is", () => {
    expect(withoutPendingQuestion(exchange)).toEqual(exchange);
  });

  it("copes with an empty conversation", () => {
    expect(withoutPendingQuestion([])).toEqual([]);
  });

  it("leaves the conversation it was given alone", () => {
    const before = [...exchange, { role: "user", content: "something quicker?" }];
    const copy = [...before];
    withoutPendingQuestion(before);
    expect(before).toEqual(copy);
  });
});

describe("isUsableReply", () => {
  it("accepts an answer with something in it", () => {
    expect(isUsableReply("Courgette risotto.")).toBe(true);
  });

  // The agent returns "" when the final response carries no text block — on a
  // token cap mid-tool-call, say. Stored, it becomes a turn the server's own
  // schema rejects, and every later question in that tab fails with it.
  it("refuses an empty answer, which would wedge the conversation", () => {
    expect(isUsableReply("")).toBe(false);
  });

  it("refuses a whitespace-only answer", () => {
    expect(isUsableReply("   \n  ")).toBe(false);
  });

  it("refuses an answer that is not a string at all", () => {
    expect(isUsableReply(undefined)).toBe(false);
    expect(isUsableReply(null)).toBe(false);
  });
});
