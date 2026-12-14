import { mastra } from "../../config/mastra.js";
import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";

const memory = new Memory({
    storage: memoryStore,
})

//Edit messages
await memory.updateMessages({
  messages: [
    {
      id: "messageId",
      content: {
        format: 2,
        parts: [
          {
            type: "text",
            text: "I prefer meetings before 10 AM.",
          },
        ],
      },
    },
  ],
  memoryConfig: {
    semanticRecall: {
      topK: 5,
      messageRange: 2,
      scope: 'resource'
    }
  }
});

//Delete messages
await memory.deleteMessages([
  //"messageId",
  { id: "messageId" },
  { id: "anotherMessageId" },
]);

//Update a thread's title and metadata
await memory.updateThread({
  id: "threadId",
  title: "Updated Thread Title",
  metadata: {
    topic: "Project Atlas",
    status: "active",
    titlePinned: true,
  },
})

//Produce a thread summary
await memory.summarizeThread({
  threadId: "threadId",
  model: "groq/openai/gpt-oss-120b",
})

//Delete a thread
await memory.deleteThread("threadId");

const mem = await mastra.getStorage()?.getStore("memory")

//Delete all observational memory for a thread and resource
//doesnt delete original messages/thread or guarantee cleanup of observation vectors
mem?.clearObservationalMemory("threadId", "resourceId")


// Replace the entire working-memory document
await memory.updateWorkingMemory({
  threadId: "threadId",
  resourceId: "resourceId",
  workingMemory: JSON.stringify({
    preferences: {
      meetingDuration: 30,
    },
  }),
});

// Merge only the supplied fields
await memory.mergeWorkingMemory({
  threadId: "threadId",
  resourceId: "resourceId",
  workingMemory: {
    preferences: {
      meetingDuration: 30,
    },
  },
});

// Clear the working-memory document
await memory.updateWorkingMemory({
  threadId: "threadId",
  resourceId: "resourceId",
  workingMemory: "",
});

// or use the lower-level storage API:
const memoryStore1 = await mastra
  .getStorage()
  ?.getStore("memory");

await memoryStore1?.updateResource({
  resourceId: "resourceId",
  workingMemory: "",
});

//Get everything needed for an LLM call in one shot(Assembles the system message (observations + working memory), loads unobserved messages from storage, and returns them ready to use.)
const context = await memory.getContext({threadId: "threadId", resourceId: "resourceId"})

const systemMessage = await memory.getSystemMessage({
  threadId: "threadId",
  resourceId: "resourceId",
});

// Delete all memory belonging to a user
async function deleteUserMemory(resourceId: string) {
  const agent = mastra.getAgentById("calendar-supervisor");
  const memory = await agent.getMemory();

  if (!memory) {
    throw new Error("Memory is not configured");
  }

  // 1. Find all threads owned by this resource.
  const { threads } = await memory.listThreads({
    filter: { resourceId },
    perPage: false,
  });

  // 2. Delete each thread.
  for (const thread of threads) {
    await memory.deleteThread(thread.id);
  }

  // 3. Clear resource-scoped working memory.
  const memoryStore = await mastra
    .getStorage()
    ?.getStore("memory");

  await memoryStore?.updateResource({
    resourceId,
    workingMemory: "",
  });

  // 4. Wait for pending OM and vector cleanup.
  await memory.settled();
}