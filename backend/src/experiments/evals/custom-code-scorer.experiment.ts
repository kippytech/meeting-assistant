import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { runEvals, createScorer } from "@mastra/core/evals";
import {
  getAssistantMessageFromRunOutput,
  extractToolCalls,
} from "@mastra/evals/scorers/utils";
import { z } from "zod";

const scheduleMeeting = createTool({
  id: "scheduleMeeting",
  description: "Schedule a meeting on the user's calendar.",
  inputSchema: z.object({
    title: z.string(),
    startTime: z.string(),
    attendees: z.array(z.string()),
  }),
  execute: async ({ title, startTime, attendees }) => ({
    success: true,
    message: `Meeting "${title}" scheduled for ${startTime}.`,
    title,
    startTime,
    attendees,
  }),
});

const checkAvailability = createTool({
  id: "checkAvailability",
  description: "Check whether the user is available on a given date.",
  inputSchema: z.object({
    date: z.string(),
  }),
  execute: async ({ date }) => ({
    available: true,
    date,
    message: `The calendar is available on ${date}.`,
  }),
});

const calendarAgent = new Agent({
  id: "custom-code-scorer-agent",
  name: "Calendar Evaluation Agent",
  instructions: `
You are a calendar assistant.

For meeting scheduling requests, use scheduleMeeting.
For availability questions, use checkAvailability.

Do not claim an operation succeeded unless the relevant
tool has successfully executed.

Preserve the meeting title, date, time and attendees supplied
by the user. Do not invent missing details.
`,
  model: "groq/openai/gpt-oss-120b",
  tools: {
    scheduleMeeting,
    checkAvailability,
  },
});

// Small helper for deterministic text comparisons.
function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\w@]/g, "");
}

function mentionsDate(response: string): boolean {
  const normalized = normalize(response);

  return (
    normalized.includes("20261126") ||
    normalized.includes("november262026")
  );
}

function mentionsTime(response: string): boolean {
  return /10:00|10\s*(am|a\.m\.)/i.test(response);
}

// Custom deterministic scorer.
const meetingFidelityScorer = createScorer({
  id: "meeting-response-fidelity",
  name: "Meeting Response Fidelity",
  description:
    "Measures whether the agent preserves requested meeting details.",
  type: "agent",
})
  .preprocess(({ run }) => {
    const response =
      getAssistantMessageFromRunOutput(run.output) ?? "";

    const { tools } = extractToolCalls(run.output);

    return {
      response,
      tools,
    };
  })
  .generateScore(({ results }) => {
    const { response, tools } = results.preprocessStepResult;

    let score = 0;

    // 40%: correct tool selection.
    if (tools.includes("scheduleMeeting")) {
      score += 0.4;
    }

    // 15%: meeting title.
    if (normalize(response).includes("architecture review".replace(/\s/g, ""))) {
      score += 0.15;
    }

    // 20%: date.
    if (mentionsDate(response)) {
      score += 0.2;
    }

    // 15%: time.
    if (mentionsTime(response)) {
      score += 0.15;
    }

    // 10%: attendee.
    if (normalize(response).includes("alice")) {
      score += 0.1;
    }

    return Number(score.toFixed(2));
  })
  .generateReason(({ results, score }) => {
    const { response, tools } = results.preprocessStepResult;

    const checks = {
      correctTool: tools.includes("scheduleMeeting"),
      title: normalize(response).includes("architecturereview"),
      date: mentionsDate(response),
      time: mentionsTime(response),
      attendee: normalize(response).includes("alice"),
    };

    return [
      `Score: ${score}/1.00`,
      `Checks: ${JSON.stringify(checks)}`,
    ].join("\n");
  });

async function main() {
  const result = await runEvals({
    target: calendarAgent,
    data: [
      {
        input:
          "Schedule an Architecture Review with Alice on 2026-11-26 at 10:00 AM Africa/Nairobi.",
      },
    ],
    scorers: [
      {
        scorer: meetingFidelityScorer,
        threshold: 0.8,
      },
    ],
  });

  console.log("\n========== EVALUATION RESULT ==========");
  console.dir(result, { depth: null });
}

main().catch((error) => {
  console.error("Evaluation failed:", error);
  process.exitCode = 1;
});
