import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";

export const MAX_TURNS = 10;

// The one DI seam: the client is injected, so a mock can drive this in tests.
export async function runAgent(
  client: Anthropic,
  userMessage: string,
): Promise<string> {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await client.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      messages,
    });

    if (response.stop_reason !== "tool_use") {
      // need to do a dig into this.
      const text = response.content.find((block) => block.type === "text");
      return text ? text.text : "";
    }

    messages.push({ role: "assistant", content: response.content });
  }

  return "I couldn't complete that — please rephrase.";
}

// Run only when executed directly, so tests can import runAgent without a real call.
if (import.meta.main) {
  const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });
  console.log(
    await runAgent(
      client,
      "Hey Claude!. Tell me what tools you currently have available.",
    ),
  );
}
