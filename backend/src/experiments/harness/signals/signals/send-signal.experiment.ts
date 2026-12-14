import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";

const storage = new LibSQLStore({
  id: "signals-storage",
  url: "file:./signals.db",
});

const memory = new Memory({ storage });

const agent = new Agent({
  id: "signals-agent",
  name: "Signals Agent",
  instructions: "You are an assistant that responds to system updates.",
  model: "groq/openai/gpt-oss-120b",
  memory,
});

const thread = {
  resourceId: "user-1",
  threadId: "signals-thread",
};

// Create the thread first.
await agent.generate("I'm monitoring a deployment.", {
    memory: {
        thread: thread.threadId,
        resource: thread.resourceId,
    },
});

// 1. Reactive signal: inject application context.
const reactive = agent.sendSignal(
  {
    type: "reactive",
    tagName: "deployment-update",
    contents: "Deployment completed successfully.",
    attributes: { environment: "production" },
  },
  thread,
);

//console.log("Reactive routing:", await reactive.accepted);
const decisionR = await reactive.accepted;
console.log("Reactive routing:", decisionR);

if (decisionR.action === "wake") {
  await decisionR.output.consumeStream();
}

// 2. Transient signal: context for this request only.
const transient = agent.sendSignal(
  {
    type: "reactive",
    tagName: "temporary-context",
    contents: "The deployment took 42 seconds.",
    transient: true,
  },
  thread,
);

console.log("Transient routing:", await transient.accepted);

// 3. Persist without waking an idle agent.
const persisted = agent.sendSignal(
  {
    type: "reactive",
    tagName: "deferred-update",
    contents: "A new deployment is waiting for review.",
  },
  {
    ...thread,
    ifIdle: { behavior: "persist" },
  },
);

const decision = await persisted.accepted;
console.log("Persist decision:", decision);

if (decision.action === "persist") {
  await persisted.persisted;
  console.log("Signal persisted.");
}

// 4. Queue typed context for the next run.
const queued = agent.queueSignal(
  {
    type: "reactive",
    tagName: "next-run-context",
    contents: "Also inspect the deployment logs.",
  },
  thread,
);

console.log("Queue routing:", await queued.accepted);

await storage.close();