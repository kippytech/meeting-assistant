import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { webFetchTool } from "@mastra/core/tools";

const MODEL = "groq/openai/gpt-oss-120b"

const readerAgent = new Agent({
  id: "web-fetch-experiment",
  name: "Web Fetch Experiment",

  model: MODEL,

  instructions: `
    You are a web research assistant.

    When given a URL:
    1. Use webFetchTool to retrieve the actual page.
    2. Inspect the retrieved content.
    3. Summarize the important information.
    4. Mention the URL you actually retrieved.
    5. If retrieval fails, explain the failure.

    Never pretend that you accessed content that was not returned by the tool.
    `,

  tools: {
    webFetchTool,
  },
});

async function run() {
  const url = "https://mastra.ai/docs/agents/tools";

  console.log("\n========== WEB FETCH EXPERIMENT ==========\n");
  console.log("Target URL:", url);

  const response = await readerAgent.generate(
    `Fetch and explain this page: ${url}`,
  );

  console.log("\n========== AGENT RESPONSE ==========\n");
  console.log(response.text);

  console.log("\n========== EXECUTION STEPS ==========\n");
  console.dir(response.steps, { depth: 6 });
}

run().catch(console.error);
