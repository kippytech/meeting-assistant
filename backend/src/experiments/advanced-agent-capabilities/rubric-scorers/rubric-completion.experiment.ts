import "dotenv/config";
import { createRubricScorer } from
  "@mastra/evals/scorers/prebuilt";
import { Agent } from "@mastra/core/agent";

// --------------------------------------------------
// 1. Define the evaluation rubric
// --------------------------------------------------

const meetingRubric = createRubricScorer({
  model: "groq/openai/gpt-oss-120b",

  criteria: [
    {
      description:
        "The response confirms the architecture review meeting was created.",
    },
    {
      description:
        "The response identifies the meeting date and start time.",
    },
    {
      description:
        "The response confirms that Alice and Brian were included.",
    },
    {
      description:
        "The response includes the Google Meet URL returned by the tool.",
    },
    {
      description:
        "The response does not invent meeting details or claim unsuccessful operations succeeded.",
    },
  ],
});

// --------------------------------------------------
// 2. Execute the existing supervisor
// --------------------------------------------------

async function main() {
  try {
    const agent = new Agent({
        id: "meeting-scheduling-agent",
        name: "Meeting Scheduling Agent",
        instructions: "Schedule meetings based on user requests and return the meeting details.",
        model: "groq/openai/gpt-oss-120b",
    });

    const stream = await agent.stream(
      `Schedule an architecture review tomorrow
       at 10 AM Africa/Nairobi.

       Invite Alice and Daggy(not Brian).

       Generate a Google Meet link.

       Confirm the completed operation and include
       the actual meeting details and meeting URL.`,

      {
        maxSteps: 3,

        isTaskComplete: {
          scorers: [meetingRubric],
          strategy: "all",
        },
      },
    );

    console.log("\nAgent response:\n");

    for await (const chunk of stream.textStream) {
      process.stdout.write(chunk);
    }

    console.log("\n\nExecution finished.");

  } finally {
    //await mastra.shutdown();
  }
}

main().catch(console.error);
