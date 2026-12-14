
import { createStep } from "@mastra/core/workflows";
import { z } from "zod";

export class CalendarServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly retryable: boolean,
  ) {
    super(message);
    this.name = "CalendarServiceError";
  }
}

const meetingSchema = z.object({
  title: z.string().min(1),
  startIso: z.iso.datetime({ offset: true }),
  endIso: z.iso.datetime({ offset: true }),
});

// Experiment only: simulate a service that fails twice,
// then succeeds.
let attempts = 0;

export const checkCalendarAvailability = createStep({
  id: "check-calendar-availability",

  inputSchema: meetingSchema,
  outputSchema: meetingSchema,

  // Two retries after the initial attempt = three attempts total.
  retries: 2,

  execute: async ({ inputData }) => {
    attempts++;

    console.log(`Checking availability... attempt ${attempts}`);

    if (attempts <= 2) {
      console.log("Temporary error: Calendar API unavailable");

      // Throwing signals a failed execution to Mastra.
      throw new Error("503 Service Unavailable");
    }

    // if (attempts <= 10) {
    //     throw new CalendarServiceError(
    //         "Google Calendar is temporarily unavailable.",
    //         503,
    //         true,
    //     );
    // }

    console.log("Availability confirmed");

    // Preserve the original meeting data for the next step.
    return inputData;
  },
});
