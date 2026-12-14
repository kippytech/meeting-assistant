import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { z } from "zod";

const meetingOutputSchema = z.object({
  title: z.string().min(1).max(120),
  date: z.iso.date(),
  startTime: z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
  ),
  endTime: z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
  ),
  durationMinutes: z.number().int().min(15).max(240),
  participants: z.array(z.string().email()).min(1).max(10),
  location: z.string().min(1),
});

// Business validation is deliberately separate from
// the schema supplied to the model.
const meetingBusinessSchema = meetingOutputSchema.superRefine(
  (meeting, ctx) => {
    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };

    const start = toMinutes(meeting.startTime);
    const end = toMinutes(meeting.endTime);

    if (end <= start) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after start time",
      });
    }

    if (end - start !== meeting.durationMinutes) {
      ctx.addIssue({
        code: "custom",
        path: ["durationMinutes"],
        message: "Duration does not match the meeting times",
      });
    }
  },
);

const agent = new Agent({
  id: "structured-meeting-agent",
  name: "Structured Meeting Agent",

  instructions: `
    You are a meeting scheduling assistant.

    Generate a meeting proposal using the requested structure.
    Use 24-hour time.
    Include the full participant email addresses.
    Do not invent participant email addresses.
  `,

  model: "groq/openai/gpt-oss-120b",
});

async function main() {
  const result = await agent.generate(
    `
      Propose a one-hour meeting with Alice.

      Date: 2026-11-25
      Start time: 12:00
      End time: 11:00
      Participant: alice@example.test
      Location: Virtual meeting

      Seek clarification when things dont make sense.
    `,
    {
      structuredOutput: {
        schema: meetingOutputSchema,
        errorStrategy: "strict",
      },
    },
  );

  console.log("\n--- Generated object ---");
  console.dir(result.object, { depth: 5 });

  console.log("\n--- Business validation ---");

  const validation = meetingBusinessSchema.safeParse(
    result.object,
  );

  if (!validation.success) {
    console.error(
      "Business validation failed:",
      validation.error.issues,
    );

    return;
  }

  console.log("Meeting passed validation:");
  console.dir(validation.data, { depth: 5 });
}

main().catch(console.error);
