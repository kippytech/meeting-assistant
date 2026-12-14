import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import { createTool } from "@mastra/core/tools";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";
import { z } from "zod";

const indexResearchTool = createTool({
  id: "research-index-types",
  description:
    "Retrieve technical information about PostgreSQL index types.",

  inputSchema: z.object({}),

  outputSchema: z.object({
    indexes: z.array(
      z.object({
        name: z.string(),
        purpose: z.string(),
        strengths: z.array(z.string()),
        limitations: z.array(z.string()),
      }),
    ),
  }),

  execute: async () => {
    console.log("\n[TOOL] Collecting PostgreSQL index information");

    return {
      indexes: [
        {
          name: "B-tree",
          purpose: "General-purpose ordered indexing.",
          strengths: [
            "Equality and range queries",
            "Sorting and ordering",
          ],
          limitations: [
            "Not suitable for every complex data structure",
          ],
        },
        {
          name: "GIN",
          purpose: "Indexing composite values and contained elements.",
          strengths: [
            "Array and JSONB containment",
            "Full-text search",
          ],
          limitations: [
            "Can have higher write-maintenance costs",
          ],
        },
        {
          name: "BRIN",
          purpose: "Block-range summaries for physically correlated data.",
          strengths: [
            "Compact indexes on very large tables",
            "Efficient for naturally ordered data",
          ],
          limitations: [
            "Less selective when physical correlation is poor",
          ],
        },
      ],
    };
  },
});

const researcher = new Agent({
  id: "postgres-goal-researcher",
  name: "PostgreSQL Goal Researcher",

  instructions: `
    You are a PostgreSQL research specialist.

    Work toward the persistent thread objective.

    Use researchIndexTypes to obtain technical evidence.

    Produce a comparison covering:
    - How each index works.
    - Suitable query patterns.
    - Strengths and limitations.
    - Practical selection guidance.

    Do not claim completion until all required areas
    have been addressed accurately.
  `,

  model: "groq/openai/gpt-oss-120b",
  memory: new Memory(),

  tools: {
    indexResearchTool,
  },

  goal: {
    judge: "groq/openai/gpt-oss-120b",
    maxRuns: 3,

    prompt: `
      Evaluate whether the agent has fulfilled the objective.

      Require:
      1. Coverage of B-tree, GIN and BRIN.
      2. An explanation of their different use cases.
      3. Meaningful strengths and limitations.
      4. Practical selection guidance.

      Do not accept an answer merely because it claims
      that the research is complete.
    `,
  },
});

const mastra = new Mastra({
  agents: {
    researcher,
  },

  storage: new LibSQLStore({
    id: "goal-experiment-storage",
    url: "file:./goals.db",
  }),
});

async function main() {
  const threadId = "postgres-index-goal-001";
  const resourceId = "engineering-user-001";

  try {
    // Clear any previous objective on this experiment thread.
    await researcher.clearObjective({ threadId });

    // Set the persistent objective.
    await researcher.setObjective(
      "Produce a technically accurate comparison of PostgreSQL B-tree, GIN and BRIN indexes, including their use cases, strengths, limitations and practical selection guidance.",
      {
        threadId,
        resourceId,
      },
    );

    console.log("[GOAL] Objective configured.");

    const stream = await researcher.stream(
      "Start working toward the research objective.",
      {
        memory: {
          thread: threadId,
          resource: resourceId,
        },
      },
    );

    for await (const chunk of stream.fullStream) {
      switch (chunk.type) {
        case "text-delta":
          process.stdout.write(chunk.payload.text);
          break;

        // case "tool-call":
        //   console.log("\n[TOOL CALL]", chunk.payload);
        //   break;

        case "tool-result":
          console.log("\n[TOOL RESULT]", chunk.payload);
          break;

        case "goal":
          console.log("\n[GOAL EVALUATION]", {
            objective: chunk.payload.objective,
            iteration: chunk.payload.iteration,
            maxRuns: chunk.payload.maxRuns,
            passed: chunk.payload.passed,
            status: chunk.payload.status,
            reason: chunk.payload.reason,
            results: chunk.payload.results,
          });
          break;
      }
    }

    const finalObjective = await researcher.getObjective({
      threadId,
    });

    console.log("\n\n[PERSISTED OBJECTIVE]", finalObjective);
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
