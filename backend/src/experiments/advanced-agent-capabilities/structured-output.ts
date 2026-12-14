import "dotenv/config";
import { z } from "zod";
import { Agent } from "@mastra/core/agent";

const MeetingSchema = z.object({
  title: z.string(),
  date: z.string().describe("Date in YYYY-MM-DD format"),
  startTime: z.string().describe("24-hour HH:mm format"),
  timezone: z.string(),
  durationMinutes: z.number().int().positive(),
  attendees: z.array(z.string()),
  requiresClarification: z.boolean(),
  missingInformation: z.array(z.string()),
});

async function main() {
  try {
    const agent = new Agent({
        id: "structured-output-agent",
        name: "Structured Output Agent",
        instructions: "Extract meeting details from user requests and return them in a structured format.",
        model: "groq/openai/gpt-oss-120b",
    })

    const response = await agent.generate(
      `Extract the meeting details from this request:

       Schedule an architecture review tomorrow at 10 AM
       Nairobi time. It should last 60 minutes.
       Invite Alice and Brian.

       Return the available details and identify missing
       information without inventing email addresses.`,
      {
        structuredOutput: {
          schema: MeetingSchema,
        //   fallbackValue: {},
        //   model: "groq/gpt-oss-120b",
           jsonPromptInjection: false,
        },
      },
    );

    console.log("Structured result:");
    console.dir(response.object, { depth: null });

    console.log(
      "Fallback used:",
      response.usedFallbackValue,
    );
  } finally {
    //await mastra.shutdown();
  }
}

main().catch(console.error);
