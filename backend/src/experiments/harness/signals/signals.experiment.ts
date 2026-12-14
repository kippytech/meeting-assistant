import "dotenv/config"; 
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";
import { TaskSignalProvider, TimeSignalProvider, WebhookSignalProvider } from "@mastra/core/signals";

const storage = new LibSQLStore({
  id: "signals-experiment-storage",
  url: "file:./signals.db",
});

const githubWebhooks = new WebhookSignalProvider({
  extractResourceId: (payload) =>
    (payload as { repository: string }).repository,

  buildNotification: (payload, subscription) => {
    const event = payload as {
      action: string;
      pullRequest: number;
      title: string;
      branch: string;
    };

    return {
      source: "github",
      kind: "pull-request",
      priority: "high",

      summary:
        `Pull request #${event.pullRequest} ` +
        `(${event.title}) was ${event.action} ` +
        `in ${subscription.externalResourceId}. ` +
        `Branch: ${event.branch}.`,

      // Stored in the inbox, not automatically exposed
      // to the model as part of the notification signal.
      attributes: {
        branch: event.branch,
      },
    };
  },
});

const agent = new Agent({
  id: "github-assistant",
  name: "GitHub Assistant",

  model: "groq/openai/gpt-oss-120b",

  instructions: `
    You are a GitHub repository assistant.

    When a repository notification arrives:
    1. Identify the event and affected repository.
    2. Explain what happened.
    3. Recommend the next useful action.
    4. Do not claim to have inspected a pull request
       unless you actually have its contents.
  `,

  memory: new Memory({ storage }),

  signals: [githubWebhooks], //new TaskSignalProvider(), new TimeSignalProvider({ timeZones: ['UTC', 'Africa/Nairobi'] })
});

const mastra = new Mastra({
  agents: {
    githubAssistant: agent,
  },
  storage,
});

async function main() {
  const thread = {
    resourceId: "engineering-user",
    threadId: "github-thread-001",
  };

  try {
    // First run creates the memory-backed thread.
    await agent.generate(
      "I want you to monitor acme/app for pull-request updates.",
      {
        memory: {
          thread: thread.threadId,
          resource: thread.resourceId,
        },
      },
    );

    // Subscribe the thread to this repository.
    githubWebhooks.subscribeThread(
      thread,
      "acme/app",
    );

    console.log("[PROVIDER] Subscribed to acme/app");

    // Subscribe to ongoing thread output.
    const subscription = await agent.subscribeToThread(thread);

    // Simulate a validated webhook from GitHub.
    const webhookResult = await githubWebhooks.handleWebhook({
      body: {
        repository: "acme/app",
        action: "opened",
        pullRequest: 142,
        title: "Add authentication middleware",
        branch: "feature/auth",
      },
      headers: {},
    });

    console.log("[WEBHOOK]", webhookResult);

    // The high-priority notification should wake
    // the idle thread and start an agent run.
    for await (const chunk of subscription.stream) {
      if (chunk.type === "text-delta") {
        process.stdout.write(chunk.payload.text);
      }

      if (chunk.type === "finish") {
        console.log("\n[AGENT] Notification handled.");
        break;
      }
    }

    subscription.unsubscribe();

    githubWebhooks.unsubscribeThread(
      thread,
      "acme/app",
    );
  } finally {
    // The provider is responsible for its own lifecycle.
    githubWebhooks.stop();
    await mastra.shutdown();
  }
}

main().catch(console.error);
