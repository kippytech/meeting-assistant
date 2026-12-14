import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import { createTool } from "@mastra/core/tools";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";
import { z } from "zod";
import { model } from "../../agents/agents.js";

const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const researchTool = createTool({
  id: "research-topic",
  description:
    "Research a technical topic. This is a slow operation. " +
    "Use it when the user asks for detailed research.",

  inputSchema: z.object({
    topic: z.string(),
  }),

  outputSchema: z.object({
    topic: z.string(),
    findings: z.array(z.string()),
    durationMs: z.number(),
  }),

  background: {
    enabled: true,
    defaultDisposition: "deferred",
    timeoutMs: 60_000,
    maxRetries: 1,
    //modelOverrides: false,
  },

  execute: async ({ topic }) => {
    const startedAt = Date.now();

    console.log(`\n[TOOL] Starting research: ${topic}`);

    // Simulate a slow external research operation.
    await delay(8_000);

    const result = {
      topic,
      findings: [
        `${topic} is used to solve a specific engineering problem.`,
        "Its design involves trade-offs between reliability and complexity.",
        "Production use requires monitoring, failure handling, and testing.",
      ],
      durationMs: Date.now() - startedAt,
    };

    console.log("[TOOL] Research completed");

    return result;
  },
});

const researcher = new Agent({
  id: "background-researcher",
  name: "Background Researcher",

  instructions: `
    You are a technical research assistant.

    When the user requests detailed research:
    1. Use researchTopic.
    2. Do not invent research findings.
    3. Explain that the research is being performed if it is still running.
    4. Once the tool result arrives, summarize its findings.
    5. Clearly distinguish actual findings from your own interpretation.

    When dispatching researchTool as a background task,
    include the complete _background object:
    {
    "enabled": true,
    "timeoutMs": 60000,
    "maxRetries": 1
    }
    Do not omit any of these fields.
  `,

  model: "groq/openai/gpt-oss-120b",
  memory: new Memory(), 
  
  backgroundTasks: {
    tools: {
        researchTool: true,
        modelOverrides: false
    }
  },

  tools: {
    researchTool,
  },
});

const mastra = new Mastra({
  agents: {
    researcher,
  },

  storage: new LibSQLStore({
    id: "background-task-storage",
    url: "file:./background-tasks.db",
  }),

  backgroundTasks: {
    enabled: true,
    globalConcurrency: 5,
    perAgentConcurrency: 2,
    backpressure: "queue",
    defaultTimeoutMs: 60_000,
  },
});

async function main() {
  try {
    const agent = mastra.getAgent("researcher");

    const stream = await agent.stream(
      "Research PostgreSQL indexing in detail and summarize the findings.",
      {
        memory: {
          thread: "background-research-thread",
          resource: "background-research-user",
        },
        //untilIdle: true,
        untilIdle: {
            maxIdleMs: 4_000,
        }
      },
    );

    console.log("\n[RUN] Streaming agent and background task events\n");

    for await (const chunk of stream.fullStream) {
      switch (chunk.type) {
        case "text-delta":
          process.stdout.write(chunk.payload.text);
          break;

        case "background-task-started":
        case "background-task-progress":
        case "background-task-running":
        case "background-task-completed":
        case "background-task-failed":
          console.log(`\n[EVENT] ${chunk.type}`, chunk.payload);
          break;

        default:
          break;
      }
    }

    console.log("\n\n[RUN] Stream reached idle.");
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
