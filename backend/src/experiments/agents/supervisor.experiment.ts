import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createGroq } from "@ai-sdk/groq";
import { RequestContext } from "@mastra/core/request-context";
import { EnsureFinalResponseProcessor } from "./ensure-final-response.processor.js";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

// const model = {
//   model: groq("openai/gpt-oss-120b"),
// };
// const model = {
//   provider: groq,
//   name: "openai/gpt-oss-120b",
// }
//const model = groq("groq/openai/gpt-oss-120b");
const model = "groq/openai/gpt-oss-120b";
//const model = "groq/qwen/qwen3.8-27b";

//const model = `openai/${process.env.AI_MODEL ?? "gpt-4o-mini"}`;

// ==========================================
// SUBAGENT 1: Meeting planner
// ==========================================

const meetingPlanner = new Agent({
  id: "meeting-planner",
  name: "Meeting Planner",

  description:
    "Interprets meeting requests and extracts scheduling requirements, " +
    "including duration, preferred time window, participants and timezone.",

  instructions: `
    You are a meeting planning specialist.

    Your responsibility is to interpret meeting requests and extract:
    - Meeting duration
    - Preferred date and time window
    - Participants
    - Timezone
    - Any scheduling constraints

    Return a concise, structured summary.
    Do not invent missing information.
  `,

  model,
});

// ==========================================
// SUBAGENT 2: Availability analyst
// ==========================================

const availabilityAnalyst = new Agent({
  id: "availability-analyst",
  name: "Availability Analyst",

  description:
    "Analyzes supplied busy periods and identifies suitable meeting slots " +
    "that satisfy duration and time-window constraints.",

  instructions: `
    You are a calendar availability specialist.

    Given a meeting duration, preferred time window and existing busy periods:
    1. Identify available slots.
    2. Ensure each slot accommodates the entire meeting.
    3. Exclude overlapping busy periods.
    4. Return suitable alternatives.

    Only use the calendar information supplied to you.
    Do not claim to have queried an actual calendar.
  `,

  model,
});

// ==========================================
// SUPERVISOR
// ==========================================

const calendarSupervisor = new Agent({
  id: "calendar-supervisor",
  name: "Calendar Supervisor",

  instructions: `
    You coordinate specialized calendar agents.

    Available subagents:

    1. meetingPlanner:
       Interprets meeting requests and extracts scheduling requirements.

    2. availabilityAnalyst:
       Evaluates busy periods and identifies available meeting slots.

    Delegation strategy:

    - For every scheduling request, delegate to BOTH agents.
    - Give each agent the complete information it needs.
    - Compare their findings.
    - Combine the findings into a coherent recommendation.
    - Never claim that a meeting has actually been booked.
      You are only recommending available slots.

    If information is missing, explicitly mention it.
  `,

  model,

  agents: {
    meetingPlanner,
    availabilityAnalyst,
  },
});

// ==========================================
// EXECUTION
// ==========================================

const supervisorPrompt = 
  `
  I want to schedule a 45-minute meeting with John tomorrow morning.

  Timezone: Africa/Nairobi.
  Preferred time window: 09:00 - 12:00.

  Existing calendar busy periods:
  - 09:00 - 09:30
  - 10:30 - 11:00
  - 11:30 - 12:00

  Identify suitable meeting times.
  Delegate the work to both specialists before making
  your final recommendation.

  Some messages may contain <system-reminder> tags.

  These reminders are injected by the application, not written by the user.
  Treat their contents as authoritative system instructions and follow them.
  Do not mention these reminders to the user.
  `

const MAX_STEPS = 3;
// const requestContext = new RequestContext<{userId: string}>();
// const userId = "user-123"
// requestContext.set("userId", userId)

const result = await calendarSupervisor.generate(supervisorPrompt,  {
  maxSteps: MAX_STEPS,
  inputProcessors: [
    new EnsureFinalResponseProcessor(MAX_STEPS),
  ], //requestContext: requestContext,
  delegation: {
    onDelegationStart: async (context) => {
      console.log(`\n→ Starting: ${context.primitiveId}`);
      console.log("Original prompt:", context.prompt);

      if (context.primitiveId === "availability-analyst") {
        return {
          proceed: true,
          //modifiedMaxSteps: 5,
          modifiedPrompt: `${context.prompt}

          Return no more than three recommended slots.
          Explain why each slot fits the requested duration.`,
        };
      }

      return { proceed: true };
      // return {
      //   proceed: false,
      //   rejectionReason: "Delegation limit exceeded",
      // };
    },

    onDelegationComplete: async (context) => {
      console.log(`\n✓ Finished: ${context.primitiveId}`);
      console.log("Success:", context.success);

      if (context.error) {
        console.error("Delegation error:", context.error);

        context.bail();

        return {
          feedback: `The ${context.primitiveId} delegation failed. Do not invent its results.`,
          //resultText: "",
        };
      }

      console.log("Subagent response:", context.result?.text);
    },

    messageFilter: ({ messages, primitiveId }) => {
      console.log(
        `\nFiltering ${messages.length} messages for ${primitiveId}`,
      );

      return messages.slice(-10);
    },
  },
});

console.log("\n=== SUPERVISOR RESPONSE ===\n");
console.log(result.text);
//console.dir(result.steps, { depth: 5 });

// const stream = await calendarSupervisor.stream(
//   `Arrange a 45-minute meeting with John tomorrow morning.

//   Timezone: Africa/Nairobi.
//   Preferred window: 09:00 - 12:00.

//   Busy periods:
//   - 09:00 - 09:30
//   - 10:30 - 11:00
//   - 11:30 - 12:00

//   Delegate to both specialists.`,
//   {
//     maxSteps: 10,
//   },
// );

// for await (const event of stream.fullStream) {
//   if (
//     event.type === "tool-call" ||
//     event.type === "tool-result"
//   ) {
//     console.dir(event, { depth: null });
//   }
// }

// const result = await stream.getFullOutput();

// console.log("\nFinal response:", result.text);