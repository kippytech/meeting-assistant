
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const reminderSchema = z.object({
  meetingTitle: z.string(),
  recipient: z.string(),
});

const reminderOutputSchema = z.object({
  message: z.string(),
  recipient: z.string(),
});

// STEP 1: Prepare reminder
const prepareReminder = createStep({
  id: "prepare-reminder",
  inputSchema: reminderSchema,
  outputSchema: reminderOutputSchema,

  execute: async ({ inputData }) => {
    console.log(
      `[${new Date().toISOString()}] Preparing reminder...`,
    );

    return {
      message: `Your meeting "${inputData.meetingTitle}" starts soon.`,
      recipient: inputData.recipient,
    };
  },
});

// STEP 2: Deliver reminder
const deliverReminder = createStep({
  id: "deliver-reminder",
  inputSchema: reminderOutputSchema,
  outputSchema: z.object({
    delivered: z.boolean(),
    message: z.string(),
  }),

  execute: async ({ inputData }) => {
    console.log(
      `[${new Date().toISOString()}] Delivering reminder...`,
    );

    console.log(`To: ${inputData.recipient}`);
    console.log(inputData.message);

    return {
      delivered: true,
      message: inputData.message,
    };
  },
});

// Dynamic deadline: five seconds from when the
// workflow evaluates this sleep.
const reminderDeadline = () => new Date(Date.now() + 5_000);

//Declarative workflow scheduling:
// const dailyReportWorkflow = createWorkflow({
//   id: "daily-report",
//   inputSchema: z.object({
//     reportType: z.string(),
//   }),
//   outputSchema: z.object({
//     generated: z.boolean(),
//   }),

//   schedule: {
//     cron: "0 8 * * *",
//     inputData: {
//       reportType: "daily",
//     },
//   },
// })
//   .then(generateReportStep)
//   .commit();

export const timeBasedExecutionWorkflow = createWorkflow({
  id: "time-based-execution",

  inputSchema: reminderSchema,
  outputSchema: z.object({
    delivered: z.boolean(),
    message: z.string(),
  }),
})
  .then(prepareReminder)

  // First wait: fixed duration of 2 seconds.
  .sleep(2_000)

  // Second wait: until an absolute deadline.
  .sleepUntil(reminderDeadline())

  .then(deliverReminder)
  .commit();

// RUN
const run = await timeBasedExecutionWorkflow.createRun();

console.log("Workflow started:", new Date().toISOString());

const result = await run.start({
  inputData: {
    meetingTitle: "Meeting with John",
    recipient: "john@example.com",
  },
});

console.log("Workflow result:");
console.dir(result, { depth: null });


import { Mastra } from "@mastra/core/mastra";
import { memoryStore } from "../../config/memory.js";

// export const mastra = new Mastra({
//   agents: {
//     //meetingAgent,
//   },

//   workflows: {
//     //meetingReminderWorkflow,
//    },

//     observability: new Observability({
//         configs: {
//         default: {
//             serviceName: "calendar-assistant",
//             exporters: [
//             new MastraStorageExporter(),
//             ], or
//             exporters: [
//             new OtelExporter({
//             // Configure your OTLP provider/exporter
//             }),
//         ],
//         },
//         },
//     }),

//    storage: memoryStore,//storageInstance,

//   scheduler: {
//     enabled: true,
//   },
// });

//in index.ts
// await mastra.startWorkers();
// app.listen(PORT, () => {
//   console.log(`Server listening on ${PORT}`);
// });

//Dynamic scheduling through mastra.schedules
// const schedule = await mastra.schedules.create({
//   workflowId: "daily-report",
//   name: "daily-report-schedule",
//   runAt: new Date("2026-11-20T09:45:00+03:00"), //or cron: "0 8 * * *",
//   cron: "0 8 * * *",
//   inputData: {
//     reportType: "daily",
//   },
// });

// // Pause
// await mastra.schedules.pause(schedule.id);

// // Resume
// await mastra.schedules.resume(schedule.id);

// // Manually trigger
// await mastra.schedules.run(schedule.id);

// // Delete
// await mastra.schedules.delete(schedule.id);

// LIST
// const schedules = await mastra.schedules.list({
//   workflowId: "daily-report",
// });