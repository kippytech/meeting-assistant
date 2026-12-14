import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { runEvals } from "@mastra/core/evals";
import { checks } from "@mastra/evals/checks";
import { z } from "zod";

const observedCalls: Array<{
  name: string;
  args: Record<string, unknown>;
}> = [];

// Mock scheduling tool
const scheduleMeeting = createTool({
  id: "scheduleMeeting",
  description: "Schedule a meeting on the user's calendar.",
  inputSchema: z.object({
    title: z.string(),
    startTime: z.string(),
    attendees: z.array(z.string()),
  }),
  execute: async ({ title, startTime, attendees }) => {
    observedCalls.push({
      name: "scheduleMeeting",
      args: { title, startTime, attendees },
    });

    return {
      success: true,
      message: `Meeting "${title}" scheduled for ${startTime}.`,
      title,
      startTime,
      attendees,
    };
  },
});

// Mock availability tool
const checkAvailability = createTool({
  id: "checkAvailability",
  description: "Check whether the user is available on a given date.",
  inputSchema: z.object({
    date: z.string(),
  }),
  execute: async ({ date }) => {
    observedCalls.push({
      name: "checkAvailability",
      args: { date },
    });

    return {
      available: true,
      date,
      message: `The calendar is available on ${date}.`,
    };
  },
});

const calendarAgent = new Agent({
  id: "rule-based-eval-agent",
  name: "Rule-based Evaluation Agent",
  instructions: `
You are a calendar assistant.

For meeting scheduling requests, use scheduleMeeting.
For availability questions, use checkAvailability.

Do not claim that an operation succeeded unless the relevant
tool has successfully executed.

After a successful tool call, clearly communicate the result.
Preserve the meeting title, date, time and attendees supplied
by the user. Do not invent missing details.
`,
  model: "groq/openai/gpt-oss-120b",
  tools: {
    scheduleMeeting,
    checkAvailability,
  },
});

async function main() {
  // TEST 1: Scheduling should invoke scheduleMeeting.
  console.log("\n========== TEST 1: SCHEDULING ==========");

  observedCalls.length = 0;

  const schedulingResult = await runEvals({
    target: calendarAgent,
    data: [
      {
        input:
          "Schedule an Architecture Review with Alice (alice@example.com) on 2026-11-26 at 10:00 Africa/Nairobi.",
      },
    ],
    gates: [
      checks.calledTool("scheduleMeeting"),
      checks.didNotCall("checkAvailability"),
      checks.noToolErrors(),
      checks.includes("Architecture Review"),
    ],
  });

  console.log("Verdict:", schedulingResult.verdict);
  console.dir(schedulingResult.gateResults, { depth: null });
  console.log("Observed tool calls:");
  console.dir(observedCalls, { depth: null });

  // TEST 2: Availability should invoke checkAvailability.
  console.log("\n========== TEST 2: AVAILABILITY ==========");

  observedCalls.length = 0;

  const availabilityResult = await runEvals({
    target: calendarAgent,
    data: [
      {
        input:
          "Check whether I am available on 2026-11-27.",
      },
    ],
    gates: [
      checks.calledTool("checkAvailability"),
      checks.didNotCall("scheduleMeeting"),
      checks.noToolErrors(),
    ],
  });

  console.log("Verdict:", availabilityResult.verdict);
  console.dir(availabilityResult.gateResults, { depth: null });
  console.log("Observed tool calls:");
  console.dir(observedCalls, { depth: null });

  // Overall experiment result
  const passed =
    schedulingResult.verdict === "passed" &&
    availabilityResult.verdict === "passed";

  console.log("\n========== OVERALL RESULT ==========");
  console.log(passed ? "ALL TESTS PASSED" : "SOME TESTS FAILED");

  if (!passed) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Evaluation experiment failed:", error);
  process.exitCode = 1;
});
