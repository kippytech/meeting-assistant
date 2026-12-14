import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import { checkCalendarAvailability } from "./check-calendar-availability.step.js";

const meetingSchema = z.object({
  title: z.string().min(1),
  startIso: z.iso.datetime({ offset: true }),
  endIso: z.iso.datetime({ offset: true }),
});

const requestApproval = createStep({
  id: "request-approval",

  inputSchema: meetingSchema,
  outputSchema: meetingSchema,

  suspendSchema: z.object({  //contains the meeting details and approval prompt
    message: z.string(),
    meeting: meetingSchema,
  }),

  resumeSchema: z.object({  //contains the user's decision
    approved: z.boolean(),
  }),

  execute: async ({
    inputData,
    resumeData,
    suspend,
    bail,
  }) => {
    // No decision received yet: pause and ask.
    if (resumeData === undefined) {
      return await suspend({
        message: "Please approve this meeting before it is created.",
        meeting: inputData,
      });
    }

    // User rejected the meeting.
    if (!resumeData.approved) {
      return bail({
        reason: "User rejected the meeting.",
      });
    }

    // User approved: pass the original meeting details onward.
    return inputData;
  },
});

const createMeeting = createStep({
  id: "create-meeting",

  inputSchema: meetingSchema,

  outputSchema: z.object({
    eventId: z.string(),
    message: z.string(),
  }),

  execute: async ({ inputData }) => {
    console.log("Creating meeting:", inputData.title);

    // Simulation only. Later, call the calendar service here.
    return {
      eventId: crypto.randomUUID(),
      message: `${inputData.title} was created successfully.`,
    };
  },
});

export const meetingApprovalWorkflow = createWorkflow({
  id: "meeting-approval",

  inputSchema: meetingSchema,

  outputSchema: z.object({
    eventId: z.string(),
    message: z.string(),
  }),
})
  .then(requestApproval)
  .then(checkCalendarAvailability)
  .then(createMeeting)
  .commit();