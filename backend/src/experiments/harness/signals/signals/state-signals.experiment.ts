import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";

const storage = new LibSQLStore({
  id: "state-signals-storage",
  url: "file:./state-signals.db",
});

const agent = new Agent({
  id: "browser-agent",
  name: "Browser Agent",
  instructions: "Answer questions using the supplied browser context.",
  model: "groq/openai/gpt-oss-120b",
  memory: new Memory({ storage }),
});

const thread = {
  resourceId: "user-1",
  threadId: "browser-thread",
};

await agent.generate("I'm browsing a website.", {
  memory: {
    thread: thread.threadId,
    resource: thread.resourceId,
  },
  toolChoice: "auto"
});

// Initial full state.
const snapshot = await agent.sendStateSignal(
  {
    id: "browser",
    mode: "snapshot",
    cacheKey: "browser:v1",
    contents: "Browser is open at example.com. There are 3 tabs.",
    value: {
      activeUrl: "https://example.com",
      tabCount: 3,
    },
  },
  thread,
);

console.log("Snapshot:", snapshot);

// Only the changes.
const delta = await agent.sendStateSignal(
  {
    id: "browser",
    mode: "delta",
    cacheKey: "browser:v2",
    contents: "The active browser tab changed to example.org.",
    delta: {
      activeUrl: "https://example.org",
    },
  },
  thread,
);

console.log("Delta:", delta);

// Same cache key and mode: should be skipped.
const unchanged = await agent.sendStateSignal(
  {
    id: "browser",
    mode: "delta",
    cacheKey: "browser:v2",
    contents: "This should not be added again.",
    delta: {
      activeUrl: "https://example.org",
    },
  },
  thread,
);

console.log("Unchanged:", unchanged);

await storage.close();