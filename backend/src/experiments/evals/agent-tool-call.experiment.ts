import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { runEvals } from "@mastra/core/evals";
import { checks } from "@mastra/evals/checks";
import { createTrajectoryAccuracyScorerCode } from "@mastra/evals/scorers/prebuilt";
import { z } from "zod";

// --------------------------------------------------
// 1. Mock tools
// --------------------------------------------------

const checkAvailability = createTool({
  id: "checkAvailability",
  description:
    "Check whether a calendar slot is available before scheduling a meeting.",
  inputSchema: z.object({
    date: z.string(),
    //time: z.string(),
    time: z.string().regex(
        /^(?:[01]\d|2[0-3]):[0-5]\d$/,
        "Time must use 24-hour HH:mm format",
    ),
    timezone: z.string(),
  }),
  execute: async ({ date, time, timezone }) => {
    console.log("Checking availability:", {
      date,
      time,
      timezone,
    });

    return {
      available: true,
      date,
      time,
      timezone,
    };
  },
});

const scheduleMeeting = createTool({
  id: "scheduleMeeting",
  description:
    "Schedule a meeting after confirming that the requested slot is available.",
  inputSchema: z.object({
    title: z.string(),
    date: z.string(),
    //time: z.string(),
    time: z.string().regex(
        /^(?:[01]\d|2[0-3]):[0-5]\d$/,
        "Time must use 24-hour HH:mm format",
    ),
    timezone: z.string(),
    attendees: z.array(z.string()),
  }),
  execute: async ({
    title,
    date,
    time,
    timezone,
    attendees,
  }) => {
    console.log("Scheduling meeting:", {
      title,
      date,
      time,
      timezone,
      attendees,
    });

    return {
      success: true,
      meetingId: "mock-meeting-001",
      title,
      date,
      time,
      timezone,
      attendees,
    };
  },
});

// --------------------------------------------------
// 2. Calendar agent
// --------------------------------------------------

const calendarAgent = new Agent({
  id: "agent-tool-call-eval",
  name: "Calendar Tool Evaluation Agent",
  instructions: `
You are a calendar assistant.

When scheduling a meeting:

1. First call checkAvailability with the requested date,
   time and timezone.
2. If the slot is available, call scheduleMeeting.
3. If the slot is unavailable, do not schedule the meeting.
4. Preserve the user's requested title, date, time,
   timezone and attendees.
5. Never claim a meeting was scheduled unless the
   scheduling tool succeeded.

Use the tools rather than merely describing what you would do.
`,
  model: "groq/openai/gpt-oss-120b",
  tools: {
    checkAvailability,
    scheduleMeeting,
  },
});

// --------------------------------------------------
// 3. Define expected execution trajectory
// --------------------------------------------------

const trajectoryScorer = createTrajectoryAccuracyScorerCode({
  expectedTrajectory: {
    steps: [
      {
        stepType: "tool_call",
        name: "checkAvailability",
        toolArgs: {
          date: "2026-11-26",
          time: "10:00",
          timezone: "Africa/Nairobi",
        },
      },
      {
        stepType: "tool_call",
        name: "scheduleMeeting",
        toolArgs: {
          title: "Architecture Review",
          date: "2026-11-26",
          time: "10:00",
          timezone: "Africa/Nairobi",
          attendees: ["alice@example.com"],
        },
      },
    ],
  },
  comparisonOptions: {
    ordering: "strict",
    //allowRepeatedSteps
  },
});

// --------------------------------------------------
// 4. Run evaluation
// --------------------------------------------------

async function main() {
  const result = await runEvals({
    target: calendarAgent,

    data: [
      {
        input: `
Schedule an Architecture Review with Alice
(alice@example.com) on 2026-11-26 at 10:00 AM
Africa/Nairobi.
        `,
      },
    ],

    // Binary execution checks.
    gates: [
      checks.calledTool("checkAvailability"),
      checks.calledTool("scheduleMeeting"),
      checks.toolOrder([
        "checkAvailability",
        "scheduleMeeting",
      ]),
      checks.maxToolCalls(2),
      checks.noToolErrors(),
    ],

    // Detailed execution trajectory evaluation.
    scorers: {
      trajectory: [trajectoryScorer],
    },
  });

  console.log("\n========== EVALUATION RESULT ==========");
  console.dir(result, { depth: null });

  console.log("\n========== FINAL VERDICT ==========");
  console.log(result.verdict);
}

main().catch((error) => {
  console.error("Evaluation failed:", error);
  process.exitCode = 1;
});
