import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createNotificationInboxTool } from "@mastra/core/notifications";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";

const storage = new LibSQLStore({
  id: "notification-storage",
  url: "file:./notifications.db",
});

const notificationsStorage = await storage.getStore("notifications");

// const inboxTool = createNotificationInboxTool({ storage: notificationsStorage! });

// console.dir(inboxTool.inputSchema, { depth: null });

const agent = new Agent({
  id: "notification-agent",
  name: "Notification Agent",
  instructions: `
    You monitor engineering notifications.
    Use the notification inbox tool to inspect and manage notifications.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory: new Memory({ storage }),
  tools: {
    notificationInbox: createNotificationInboxTool({
      storage: notificationsStorage!
    }),
  },
  notifications: {
    deliveryPolicy: {
      priorities: {
        urgent: "deliver",
        high: "deliver",
        medium: "summarize",
        low: "summarize",
      },
    },
  },
});

const thread = {
  resourceId: "user-1",
  threadId: "notification-thread",
};

await agent.generate("Monitor my CI pipeline.", {
   memory: {
    thread: thread.threadId,
    resource: thread.resourceId,
   },
});

// First event.
const first = await agent.sendNotificationSignal(
  {
    source: "github",
    kind: "ci-failure",
    priority: "low",
    summary: "CI failed: 3 tests failed.",
    payload: {
      repository: "acme/app",
      branch: "main",
      failedTests: ["auth.test.ts", "user.test.ts", "api.test.ts"],
    },
    dedupeKey: "acme-app-main-ci-failure",
    coalesceKey: "acme-app-main",
  },
  thread,
);

console.log("First notification:", first.record);
console.log("Delivery decision:", first.decision);

// Same logical event: should merge if the original record is still pending.
const duplicate = await agent.sendNotificationSignal(
  {
    source: "github",
    kind: "ci-failure",
    priority: "low",
    summary: "CI failed again: 4 tests failed.",
    payload: {
      repository: "acme/app",
      branch: "main",
      failedTests: ["auth.test.ts", "user.test.ts", "api.test.ts", "db.test.ts"],
    },
    dedupeKey: "acme-app-main-ci-failure",
    coalesceKey: "acme-app-main",
  },
  thread,
);

console.log("Merged notification:", duplicate.record);
console.log("Coalesced count:", duplicate.record.coalescedCount);

// Ask the agent to use its inbox tool.
const inboxResult = await agent.generate(
  "List my pending notifications and summarize the CI failures.",
  { memory: {
    thread: thread.threadId,
    resource: thread.resourceId,
  } },
);

console.log(inboxResult.text);

await storage.close();