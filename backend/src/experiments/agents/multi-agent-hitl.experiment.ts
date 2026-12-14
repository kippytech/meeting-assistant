import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createAgentMemory, memoryStore } from "../../config/memory.js";
import { Mastra } from "@mastra/core";
import { mastra } from "../../config/mastra.js";

// export const model = "groq/openai/gpt-oss-120b";

// // ---------------------------------------------
// // 1. Approval-gated calendar tool
// // ---------------------------------------------

// const createMeetingTool = createTool({
//   id: "create-meeting",
//   description:
//     "Creates a calendar event after the user approves the proposed details.",

//   inputSchema: z.object({
//     title: z.string(),
//     startTime: z.string(),
//     durationMinutes: z.number(),
//     participants: z.array(z.string()),
//   }),

//   outputSchema: z.object({
//     success: z.boolean(),
//     eventId: z.string(),
//     message: z.string(),
//   }),

//   // background: {
//   //   enabled: true,
//   //   timeoutMs: 900_000,
//   // },

//   requireApproval: true,

//   execute: async (inputData) => {
//     console.log("\n[EXECUTOR] Tool execution started!");

//     //context.agent?.suspend

//     // Simulated side effect.
//     const result = {
//       success: true,
//       eventId: "mock-event-001",
//       message: `Created ${inputData.title}`,
//     };

//     console.log("[EXECUTOR] Simulated event created:", result);

//     return result;
//   },
// });

// // ---------------------------------------------
// // 2. Meeting planner subagent
// // ---------------------------------------------

// export const meetingPlanner = new Agent({
//   id: "meeting-planner",
//   name: "Meeting Planner",
//   description: "Plans meeting details and proposes a suitable time.",

//   instructions: `
//     You are a meeting planning specialist.

//     When asked to plan a meeting:
//     - Extract the title.
//     - Identify the participants.
//     - Determine the duration.
//     - Propose a suitable start time.

//     Do not create calendar events.
//     Return the proposed details clearly.
//   `,

//   model,
// });

// // ---------------------------------------------
// // 3. Calendar executor subagent
// // ---------------------------------------------

// export const calendarExecutor = new Agent({
//   id: "calendar-executor",
//   name: "Calendar Executor",
//   description: "Creates calendar events using the create-meeting tool.",

//   instructions: `
//     You are responsible for calendar event creation.

//     When given approved meeting details:
//     - Invoke the createMeetingTool.
//     - Never claim an event was created unless the tool succeeds.
//     - Do not attempt to bypass the approval requirement.
//   `,

//   model,
//   tools: {
//     createMeetingTool,
//   },
// });

// // ---------------------------------------------
// // 4. Supervisor
// // ---------------------------------------------

// const memory = createAgentMemory()

// export const supervisor = new Agent({
//   id: "calendar-supervisor",
//   name: "Calendar Supervisor",

//   instructions: `
//     You coordinate meeting planning and calendar execution.

//     For a meeting booking request:

//     1. Delegate planning to meetingPlanner.
//     2. Review the proposed meeting details.
//     3. Delegate event creation to calendarExecutor.
//     4. Report the final outcome.

//     Never claim a booking succeeded before the executor confirms it.
//   `,

//   model,

//   agents: {
//     meetingPlanner,
//     calendarExecutor,
//   },

//   backgroundTasks: {
//     tools: {
//       meetingPlanner: {
//         enabled: true,
//         timeoutMs: 900_000,
//       },
//       calendarExecutor: {
//         enabled: true,
//         timeoutMs: 900_000,
//       },
//     }
//   }

//   //memory: memory,
// });

// ---------------------------------------------
// 5. Start execution
// ---------------------------------------------

// Retrieve the registered agent.
const registeredSupervisor = mastra.getAgent("supervisor");

//for subcription
// const subscription = registeredSupervisor.subscribeToThread({threadId: 'thread-123', resourceId: 'user-123'})
// const sendAgentMessageResult = registeredSupervisor.sendMessage(
//   "Research AI in healthcare.",
//   {threadId: 'thread-123', resourceId: 'user-123'}, 
// );
// await sendAgentMessageResult.accepted

// registeredSupervisor.sendSignal(
//   {
//     type: "notification",
//     contents: "The background research has completed.",
//   },
//   {
//     resourceId: "user-123",
//     threadId: "thread-123",
//   },
// );

//const result = await supervisor.generate(
const result = await registeredSupervisor.generate(
  `Schedule a 45-minute architecture review with Alice and Bob
   tomorrow at 10:00 AM Africa/Nairobi time.`,
  {
    maxSteps: 10, //requireToolApproval: true, toolChoice: 'required'
    // requestContext: { 
    //   untilIdle: true
    // }
    // memory: { //the agent needs a thread and resource context if you expect completion notifications to wake it
    //   thread: "thread-123",
    //   resource: "user-123",
    // },
  },
);

// console.log("RUN ID:", result.runId);

// console.dir(result.suspendPayload, {
//   depth: null,
//   colors: true,
// });

console.log("\nInitial result:");
console.log("Finish reason:", result.finishReason);

if (result.finishReason === "suspended") {
  const pending = result.suspendPayload;

  console.log("\n[HITL] Approval required!");
  console.log("Tool:", pending.toolName);
  console.log("Arguments:", pending.args);
  console.log("Delegated tool:", pending.delegatedToolName);
  console.log("Delegated tool call:", pending.delegatedToolCallId);

  // Simulate the human approving the request.
  const approved = true;

  if (approved) {
    console.log("\n[HITL] User approved.");

    const resumed = await registeredSupervisor.approveToolCallGenerate({
      runId: result.runId!,
      toolCallId: pending.toolCallId,
    });

    console.log("\nFinal supervisor response:");
    console.log(resumed.text);
  } else {
    const declined = await registeredSupervisor.declineToolCallGenerate({
      runId: result.runId!,
      toolCallId: pending.toolCallId,
      reason: "The user rejected this booking.",
    });

    console.log("\nAfter decline:");
    console.log(declined.text);
  }
} else {
  console.log(result.text);
}
