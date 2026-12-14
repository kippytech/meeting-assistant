import "dotenv/config";
import { generateText, tool } from "ai";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";

async function main() {
  const result = await generateText({
    model: groq("openai/gpt-oss-120b"),
    prompt: `
      Call optional_probe with required set to "hello".
      Do not provide optional.
    `,
    tools: {
      optional_probe: tool({
        description: "Test optional tool arguments.",
        inputSchema: z.object({
          required: z.string(),
          optional: z.string().optional(),
        }),
        execute: async (args) => {
          console.log("Received:", args);
          return { success: true };
        },
      }),
    },
  });

  console.log(result.text);
}

main().catch(console.error);