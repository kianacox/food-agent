import Anthropic from "@anthropic-ai/sdk";
import { createApp, askAnthropic } from "../backend/server.ts";

// An Express app is already a (req, res) handler, which is exactly what the
// serverless runtime asks for — so the hosting adapter is this one line.
const client = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });

export default createApp({
  askAgent: askAnthropic(client),
  householdToken: process.env["HOUSEHOLD_TOKEN"] ?? "",
});
