import { Agent } from "@mastra/core/agent";
import { TokenLimiterProcessor, ToolCallFilter, ToolSearchProcessor } from "@mastra/core/processors";
import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";


const memory = new Memory({
    storage: memoryStore,
})

const agent = new Agent({
  id: "memory-processors-agent",
  name: "Memory Processors Agent",
  instructions: `
    You are an engineering project assistant.

    Maintain an accurate understanding of the project,
    its architecture, decisions and unresolved issues.

    Do not invent project decisions.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
  inputProcessors: [
    new ToolCallFilter({
      exclude: [],
      preserveModelOutput: true,
      //filterAfterToolSteps: 2
    }),

    //valuable when the cost of exposing hundreds of tool definitions outweighs the discovery overhead(unsuitable for <10 tools)
    new ToolSearchProcessor({
      tools: {},
      search: {
        topK: 5,
        minScore: 0,
        autoLoad: false,
      },
      storage: "context",
    }),

    new TokenLimiterProcessor({
      limit: 8_000, atMaxRemoveTokens: 2000, //onMemoryTrim, countMode, strategy,
      trimMode: "memory-only" //"best-fit",
    }),
  ],
});
