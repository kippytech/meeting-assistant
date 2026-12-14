import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";

const uptimeAgent = new Agent({
  id: "uptime-agent",
  name: "Uptime Monitor",

  model: "groq/openai/gpt-oss-120b",

  instructions: `
    You are a system monitoring agent.

    Inspect the supplied service and produce a concise
    health report.

    Distinguish verified information from unavailable
    information. Never invent monitoring results.
  `,
  memory: new Memory(),
});

const mastra = new Mastra({
  agents: {
    uptimeAgent,
  },

  storage: new LibSQLStore({
    id: "schedule-experiment-storage",
    url: "file:./schedules.db",
  }),

  schedules: {
    // prepare: async ({ schedule, trigger }) => {
    //   console.log("\n[SCHEDULE] Preparing occurrence:", {
    //     id: schedule.id,
    //     firedAt: trigger.firedAt,
    //   });

    //   return {
    //     prompt: `
    //       Perform a monitoring check.

    //       Scheduled occurrence:
    //       ${trigger.firedAt.toISOString()}

    //       Report the current system status.
    //     `,
    //   };
    // },

    onFinish: async ({ agentId, outcome, runId }) => {
      console.log("[SCHEDULE] Finished:", {
        agentId,
        outcome,
        runId,
      });
    },

    onError: async ({ agentId, phase, error }) => {
      console.error("[SCHEDULE] Error:", {
        agentId,
        phase,
        error,
      });
    },
  },
});

async function main() {
  // Start Mastra's background workers.
  await mastra.startWorkers();

  //const scheduleId = "agent_uptime-monitor";
  const scheduleId = "agent_uptime-thread-check";

  try {
    // Make the experiment repeatable.
    await mastra.schedules.delete(scheduleId);

    // threaded schedule ->
    const agent = mastra.getAgent("uptimeAgent");
    const memory = await agent.getMemory();

    await memory?.createThread({
    threadId: "uptime-conversation",
    resourceId: "monitoring-user",
    title: "Uptime Monitoring",
    });

    const schedule = await mastra.schedules.create({
        id: "uptime-thread-check",
        agentId: "uptime-agent",

        cron: "*/5 * * * *",
        timezone: "Africa/Nairobi",

        prompt: "Report any changes in system health.",

        threadId: "uptime-conversation",
        resourceId: "monitoring-user",

        signalType: "user",

        ifIdle: {
            behavior: "wake",
        },

        // ifActive: {
        //     behavior: "discard",
        // }
    });

    // threaded schedule <-

    // const schedule = await mastra.schedules.create({
    //   id: "uptime-monitor",
    //   agentId: "uptime-agent",

    //   cron: "*/1 * * * *",
    //   timezone: "Africa/Nairobi",

    //   prompt: "Check system health and report the result.",

    //   metadata: {
    //     purpose: "schedule-experiment",
    //   },
    // });

    console.log("\n[CREATED]", schedule);

    // Fire once immediately instead of waiting for the next minute.
    const manualRun = await mastra.schedules.run(schedule.id);

    console.log("\n[MANUAL TRIGGER]", manualRun);

    // Inspect persisted schedules.
    const schedules = await mastra.schedules.list({
      agentId: "uptime-agent",
    });

    console.log("\n[ALL SCHEDULES]", schedules);

    console.log(`
      Scheduler is running.
      Wait for the next cron occurrence.
      Press Ctrl+C to stop.
    `);

    // Keep the process alive while workers execute.
    await new Promise<void>((resolve) => {
      process.once("SIGINT", () => resolve());
      process.once("SIGTERM", () => resolve());
    });
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
