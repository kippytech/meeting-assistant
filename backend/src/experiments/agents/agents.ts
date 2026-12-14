import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createDurableAgent } from "@mastra/core/agent/durable";

export const model = "groq/openai/gpt-oss-120b";

// ---------------------------------------------
// 1. Approval-gated calendar tool
// ---------------------------------------------

const createMeetingTool = createTool({
  id: "create-meeting",
  description:
    "Creates a calendar event after the user approves the proposed details.",

  inputSchema: z.object({
    title: z.string(),
    startTime: z.string(),
    durationMinutes: z.number(),
    participants: z.array(z.string()),
  }),

  outputSchema: z.object({
    success: z.boolean(),
    eventId: z.string(),
    message: z.string(),
  }),

  // background: {
  //   enabled: true,
  //   timeoutMs: 900_000,
  // },

  requireApproval: true,

  execute: async (inputData) => {
    console.log("\n[EXECUTOR] Tool execution started!");

    //context.agent?.suspend

    // Simulated side effect.
    const result = {
      success: true,
      eventId: "mock-event-001",
      message: `Created ${inputData.title}`,
    };

    console.log("[EXECUTOR] Simulated event created:", result);

    return result;
  },
});

// ---------------------------------------------
// 2. Meeting planner subagent
// ---------------------------------------------

export const meetingPlanner = new Agent({
  id: "meeting-planner",
  name: "Meeting Planner",
  description: "Plans meeting details and proposes a suitable time.",

  instructions: `
    You are a meeting planning specialist.

    When asked to plan a meeting:
    - Extract the title.
    - Identify the participants.
    - Determine the duration.
    - Propose a suitable start time.

    Do not create calendar events.
    Return the proposed details clearly.
  `,

  model,
});

// ---------------------------------------------
// 3. Calendar executor subagent
// ---------------------------------------------

export const calendarExecutor = new Agent({
  id: "calendar-executor",
  name: "Calendar Executor",
  description: "Creates calendar events using the create-meeting tool.",

  instructions: `
    You are responsible for calendar event creation.

    When given approved meeting details:
    - Invoke the createMeetingTool.
    - Never claim an event was created unless the tool succeeds.
    - Do not attempt to bypass the approval requirement.
  `,

  model,
  tools: {
    createMeetingTool,
  },
});

// ---------------------------------------------
// 4. Supervisor
// ---------------------------------------------

export const supervisor = new Agent({
  id: "calendar-supervisor",
  name: "Calendar Supervisor",

  instructions: `
    You coordinate meeting planning and calendar execution.

    For a meeting booking request:

    1. Delegate planning to meetingPlanner.
    2. Review the proposed meeting details.
    3. Delegate event creation to calendarExecutor.
    4. Report the final outcome.

    Never claim a booking succeeded before the executor confirms it.
  `,

  model: model,

  agents: {
    meetingPlanner,
    calendarExecutor,
  },

  // backgroundTasks: {
  //   tools: {
  //     meetingPlanner: {
  //       enabled: true,
  //       timeoutMs: 900_000,
  //     },
  //     calendarExecutor: {
  //       enabled: true,
  //       timeoutMs: 900_000,
  //     },
  //   }
  // }

  //memory: memory,
});


// --------------------------------------------------
// 1. Define a read-only research tool
// --------------------------------------------------

const researchTopic = createTool({
  id: "research-topic",

  description:
    "Retrieve research material for a given topic.",

  inputSchema: z.object({
    topic: z.string(),
  }),

  execute: async ({ topic }) => {
    console.log(`Researching: ${topic}`);

    // Simulate a slow external operation.
    await new Promise((resolve) =>
      setTimeout(resolve, 3000),
    );

    return {
      topic,
      findings: [
        "Distributed systems use replication to improve availability.",
        "Consensus protocols coordinate agreement across nodes.",
        "Leader election establishes coordination authority.",
        "Quorums help determine when operations can proceed.",
      ],
    };
  },
});

// --------------------------------------------------
// 2. Create a durable agent
// --------------------------------------------------

const researcher = new Agent({
  id: "durable-researcher",
  name: "Durable Researcher",

  model: "groq/openai/gpt-oss-120b",

  instructions: `
    You are a distributed systems researcher.

    Use the research-topic tool to retrieve material.

    Analyze the findings and produce a structured report.

    Explain:
    - The underlying concepts.
    - How the components interact.
    - Practical applications.
    - Engineering trade-offs.
  `,

  tools: {
    researchTopic,
  },

//   durable: {
//     executionEngine: "default",
//   },
});

export const durableResearcher = createDurableAgent({
  agent: researcher,
});