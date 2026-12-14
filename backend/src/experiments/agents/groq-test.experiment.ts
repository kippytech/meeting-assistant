
import "dotenv/config";
import { generateText } from "ai";
import { createGroq } from "@ai-sdk/groq";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

const result = await generateText({
  model: groq("openai/gpt-oss-120b"),
  prompt: "Explain the difference between an AI agent and an AI workflow in three sentences.",
});

console.log(result.text);
