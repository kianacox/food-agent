// The rules for the transcript the page holds. The server keeps no session, so
// this array is the whole conversation — and it is sent back whole on every
// request, which means an invalid turn stored here poisons every later one.
//
// The invariant: the conversation only ever holds turns the agent answered,
// plus a question while its send is in flight. A send that fails rolls its
// question back out, so the rule has one enforcement point rather than two.

/** The conversation with `question` added as the latest turn. */
export function withQuestion(conversation, question) {
  return [...conversation, { role: "user", content: question }];
}

/** The conversation with the agent's answer added. */
export function withReply(conversation, reply) {
  return [...conversation, { role: "assistant", content: reply }];
}

/**
 * The conversation without a question still waiting on an answer.
 *
 * Used when a send fails: the agent never saw the question, so it is not part
 * of the exchange. The composer keeps the text, so nothing typed is lost.
 */
export function withoutPendingQuestion(conversation) {
  return conversation.at(-1)?.role === "user"
    ? conversation.slice(0, -1)
    : [...conversation];
}

/**
 * The agent returns an empty string when its final response carries no text —
 * a token cap reached mid tool call, say. Stored, that is a turn the server's
 * own schema refuses, and every later question in the tab fails with it. So an
 * empty answer is treated as a failed send instead.
 */
export function isUsableReply(reply) {
  return typeof reply === "string" && reply.trim() !== "";
}
