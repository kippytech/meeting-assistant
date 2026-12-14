
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

// ----------------------------------------
// Schemas
// ----------------------------------------

const contactSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  timezone: z.string(),
});

const normalizedContactSchema = z.object({
  fullName: z.string(),
});

const notificationSchema = z.object({
  recipient: z.string(),
  timezone: z.string(),
  message: z.string(),
});

// ----------------------------------------
// STEP 1: Normalize the contact
// ----------------------------------------

const normalizeContact = createStep({
  id: "normalize-contact",

  inputSchema: contactSchema,
  outputSchema: normalizedContactSchema,

  execute: async ({ inputData }) => {
    console.log("Normalizing contact...");

    return {
      fullName: `${inputData.firstName.trim()} ${inputData.lastName.trim()}`,
    };
  },
});

// ----------------------------------------
// STEP 2: Build notification
// ----------------------------------------

const buildNotification = createStep({
  id: "build-notification",

  inputSchema: notificationSchema,
  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => {
    console.log("Building notification...");

    return {
      confirmation:
        `Notification prepared for ${inputData.recipient}: ` +
        `${inputData.message} (Timezone: ${inputData.timezone})`,
    };
  },
});

// ----------------------------------------
// WORKFLOW
// ----------------------------------------

export const mapExperimentWorkflow = createWorkflow({
  id: "map-experiment",

  inputSchema: contactSchema,

  outputSchema: z.object({
    confirmation: z.string(),
  }),
})
  .then(normalizeContact)

  // Transform the previous step's output
  // into the next step's required input.
  .map(async ({ inputData, getInitData, getStepResult }) => {
    const normalizeResult = normalizedContactSchema.parse(getStepResult("normalize-contact"));
    const originalInput = contactSchema.parse(getInitData<unknown>())
    // const originalInput = getInitData<{
    //     firstName: string;
    //     lastName: string;
    //     timezone: string;
    // }>();

    console.log("Mapping data...");

    return {
      recipient: normalizeResult.fullName,
      timezone: originalInput.timezone,
      message: `Hello ${inputData.fullName}, your appointment is ready.`,
    };
  })

  .then(buildNotification)
  .commit();
