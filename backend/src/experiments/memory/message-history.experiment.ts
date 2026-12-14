import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";

const memory = new Memory({
  storage: memoryStore,
  options: {
    lastMessages: 10,
  },
});

export const memoryAgent = new Agent({
  id: "memory-experiment-agent",
  name: "Memory Experiment Agent",
  instructions: `
    You are a helpful assistant.
    Answer using the conversation context when relevant.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
});


const first = await memoryAgent.generate(
  "My project is called Atlas and it uses TypeScript.",
  {
    memory: {
      resource: "user-123",
      thread: "project-chat",
    },
  },
);

const second = await memoryAgent.generate(
  "What language does my project use?",
  {
    memory: {
      resource: "user-123",
      thread: "project-chat",
    },
  },
);

console.log(second.text);

