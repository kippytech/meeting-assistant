import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { LibSQLStore, LibSQLVector } from "@mastra/libsql";
import { fastembed } from "@mastra/fastembed";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = resolve(__dirname, "mastra.db");

const memoryStore = new LibSQLStore({
  id: "semantic-memory-memory",
  url: `file:${dbPath}`,
});

const memoryVector = new LibSQLVector({
  id: "semantic-memory-vectors",
  url: `file:${dbPath}`,
});

const memory = new Memory({
  storage: memoryStore,

  vector: memoryVector,

  embedder: fastembed,

  options: {
    lastMessages: 2,

    semanticRecall: {
      topK: 3,
      messageRange: 1,
      scope: "resource", //threshold: 0.7
    },
  },
});

const agent = new Agent({
  id: "semantic-recall-agent",
  name: "Semantic Recall Agent",
  instructions: `
    You are an engineering assistant.

    Answer using the conversation context available to you.

    Do not invent previous decisions or technical details.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
});

async function main() {
  const originalConversation = {
    resource: "user-123",
    thread: "architecture-discussion",
  };

  // Seed historical information.
  await agent.generate(
    "For Atlas, we decided to use cursor-based pagination because clients may need to traverse very large collections.",
    { memory: originalConversation },
  );

  await agent.generate(
    "The backend will be written in TypeScript rather than Python.",
    { memory: originalConversation },
  );

  await agent.generate(
    "Payment creation endpoints must enforce idempotency to prevent duplicate transactions.",
    { memory: originalConversation },
  );

  // New conversation: the old messages are not in this
  // thread's recent message history.
  const result = await agent.generate(
    "How did we decide to paginate very large API collections, and why?",
    {
      memory: {
        resource: "user-123",
        thread: "new-architecture-discussion",
      },
    },
  );

  console.log("Semantic recall response:", result.text);
}

main().catch(console.error);
