
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

// --------------------------------------------------
// Shared schemas
// --------------------------------------------------

const meetingInputSchema = z.object({
  title: z.string().min(1),
  startIso: z.iso.datetime({ offset: true }),
  endIso: z.iso.datetime({ offset: true }),
});

const preparedMeetingSchema = z.object({
  title: z.string(),
  startIso: z.string(),
  endIso: z.string(),
  durationMinutes: z.number(),
});

// --------------------------------------------------
// CHILD WORKFLOW
// --------------------------------------------------

const prepareMeetingStep = createStep({
  id: "prepare-meeting",

  inputSchema: meetingInputSchema,
  outputSchema: preparedMeetingSchema,

  execute: async ({ inputData }) => {
    const title = inputData.title.trim();

    if (!title) {
      throw new Error("Meeting title cannot be empty");
    }

    const start = new Date(inputData.startIso);
    const end = new Date(inputData.endIso);

    const durationMinutes =
      (end.getTime() - start.getTime()) / 60_000;

    if (durationMinutes <= 0) {
      throw new Error("Meeting end must be after its start");
    }

    console.log("Preparing meeting:", title);

    return {
      title,
      startIso: inputData.startIso,
      endIso: inputData.endIso,
      durationMinutes,
    };
  },
});

export const meetingPreparationSubworkflow = createWorkflow({
  id: "meeting-preparation-subworkflow",

  inputSchema: meetingInputSchema,
  outputSchema: preparedMeetingSchema,
})
  .then(prepareMeetingStep)
  .commit();

// --------------------------------------------------
// PARENT A: CALENDAR DRAFT WORKFLOW
// --------------------------------------------------

const createCalendarDraftStep = createStep({
  id: "create-calendar-draft",

  inputSchema: preparedMeetingSchema,

  outputSchema: z.object({
    type: z.literal("calendar-draft"),
    summary: z.string(),
    durationMinutes: z.number(),
  }),

  execute: async ({ inputData }) => {
    console.log("Creating calendar draft...");

    return {
      type: "calendar-draft" as const,
      summary: `Calendar event: ${inputData.title}`,
      durationMinutes: inputData.durationMinutes,
    };
  },
});

export const calendarDraftWorkflow = createWorkflow({
  id: "calendar-draft-workflow",

  inputSchema: meetingInputSchema,

  outputSchema: z.object({
    type: z.literal("calendar-draft"),
    summary: z.string(),
    durationMinutes: z.number(),
  }),
})
  .then(meetingPreparationSubworkflow)
  .then(createCalendarDraftStep)
  .commit();

// --------------------------------------------------
// PARENT B: REMINDER DRAFT WORKFLOW
// --------------------------------------------------

const createReminderDraftStep = createStep({
  id: "create-reminder-draft",

  inputSchema: preparedMeetingSchema,

  outputSchema: z.object({
    type: z.literal("reminder-draft"),
    message: z.string(),
    reminderLeadMinutes: z.number(),
  }),

  execute: async ({ inputData }) => {
    console.log("Creating reminder draft...");

    return {
      type: "reminder-draft" as const,
      message: `Reminder: ${inputData.title} starts soon.`,
      reminderLeadMinutes: 15,
    };
  },
});

export const reminderDraftWorkflow = createWorkflow({
  id: "reminder-draft-workflow",

  inputSchema: meetingInputSchema,

  outputSchema: z.object({
    type: z.literal("reminder-draft"),
    message: z.string(),
    reminderLeadMinutes: z.number(),
  }),
})
  .then(meetingPreparationSubworkflow)
  .then(createReminderDraftStep)
  .commit();
