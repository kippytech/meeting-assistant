// Workflows (multi-step, deterministic AI processes), Agent Orchestration (coordinating multiple agents or agent handoffs), Evaluations (systematically testing agent accuracy and tool behaviour), Observability (tracing, monitoring and debugging agent executions), and Guardrails/Processors (validating inputs and outputs, enforcing safety policies and controlling what the agent can do).


import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const validateMeeting = createStep({
  id: "validate-meeting",

  inputSchema: z.object({
    title: z.string().min(1),
    startIso: z.iso.datetime({ offset: true }),
    endIso: z.iso.datetime({ offset: true } ),
  }),

  outputSchema: z.object({
    title: z.string(),
    startIso: z.string(),
    endIso: z.string(),
    durationMinutes: z.number(),
  }),

  execute: async ({ inputData }) => {
    const start = new Date(inputData.startIso);
    const end = new Date(inputData.endIso);

    const durationMinutes =
      (end.getTime() - start.getTime()) / 60_000;

    if (durationMinutes <= 0) {
      throw new Error("Meeting end must be after its start");
    }

    return {
      title: inputData.title.trim(),
      startIso: inputData.startIso,
      endIso: inputData.endIso,
      durationMinutes,
    };
  },
});


const buildConfirmation = createStep({
  id: "build-confirmation",

  inputSchema: z.object({
    title: z.string(),
    startIso: z.string(),
    endIso: z.string(),
    durationMinutes: z.number(),
  }),

  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => {
    return {
      confirmation:
        `${inputData.title} is a ${inputData.durationMinutes}-minute meeting.`,
    };
  },
});

const validatedMeetingSchema = z.object({
  title: z.string(),
  startIso: z.string(),
  endIso: z.string(),
  durationMinutes: z.number(),
});

const shortMeetingStep = createStep({
  id: "short-meeting",

  inputSchema: validatedMeetingSchema,

  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => ({
    confirmation:
      `${inputData.title}: short meeting (${inputData.durationMinutes} minutes).`,
  }),
});

const standardMeetingStep = createStep({
  id: "standard-meeting",

  inputSchema: validatedMeetingSchema,

  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => ({
    confirmation:
      `${inputData.title}: standard meeting (${inputData.durationMinutes} minutes).`,
  }),
});

const formatBranchResult = createStep({
  id: "format-branch-result",

  inputSchema: z.object({
    "short-meeting": z.object({
      confirmation: z.string(),
    }).optional(),

    "standard-meeting": z.object({
      confirmation: z.string(),
    }).optional(),
  }),

  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => {
    const selected =
      inputData["short-meeting"] ??
      inputData["standard-meeting"];

    if (!selected) {
      throw new Error("No matching branch was executed");
    }

    return selected;
  },
});

const buildMeetingSummary = createStep({
  id: "meeting-summary",

  inputSchema: z.object({
    title: z.string(),
    startIso: z.string(),
    endIso: z.string(),
    durationMinutes: z.number(),
  }),

  outputSchema: z.object({
    summary: z.string(),
  }),

  execute: async ({ inputData }) => ({
    summary: `${inputData.title} (${inputData.startIso} – ${inputData.endIso})`,
  }),
});

const classifyMeetingLength = createStep({
  id: "meeting-length",

  inputSchema: z.object({
    title: z.string(),
    startIso: z.string(),
    endIso: z.string(),
    durationMinutes: z.number(),
  }),

  outputSchema: z.object({
    category: z.enum(["short", "standard", "long"]),
  }),

  execute: async ({ inputData }) => {
    const { durationMinutes } = inputData;

    const category: "short" | "standard" | "long" =
      durationMinutes <= 30
        ? "short"
        : durationMinutes <= 60
          ? "standard"
          : "long";

    return { category };
  },
});

const combineMeetingAnalysis = createStep({
  id: "combine-meeting-analysis",

  inputSchema: z.object({
    "meeting-summary": z.object({
      summary: z.string(),
    }),

    "meeting-length": z.object({
      category: z.enum(["short", "standard", "long"]),
    }),
  }),

  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData }) => {
    const summary = inputData["meeting-summary"].summary;
    const category = inputData["meeting-length"].category;

    return {
      confirmation: `${summary}. Classification: ${category}.`,
    };
  },
});


// export const meetingPreparationWorkflow = createWorkflow({
//   id: "meeting-preparation",

//   inputSchema: z.object({
//     title: z.string().min(1),
//     startIso: z.iso.datetime({ offset: true }),
//     endIso: z.iso.datetime({ offset: true }),
//   }),

//   outputSchema: z.object({
//     confirmation: z.string(),
//   }),
// })
//   .then(validateMeeting)
//   .then(buildConfirmation)
//   .commit();

// export const meetingPreparationWorkflow = createWorkflow({
//   id: "meeting-preparation",

//   inputSchema: z.object({
//     title: z.string().min(1),
//     startIso: z.iso.datetime({ offset: true }),
//     endIso: z.iso.datetime({ offset: true } ),
//   }),

//   outputSchema: z.object({
//     confirmation: z.string(),
//   }),
// })
//   .then(validateMeeting)
//   .branch([
//     [
//       async ({ inputData }) =>
//         inputData.durationMinutes <= 30,
//       shortMeetingStep,
//     ],
//     [
//       async ({ inputData }) =>
//         inputData.durationMinutes > 30,
//       standardMeetingStep,
//     ],
//   ])
//   .then(formatBranchResult)
//   .commit();

export const meetingPreparationWorkflow = createWorkflow({
  id: "meeting-preparation",

  inputSchema: z.object({
    title: z.string().min(1),
    startIso: z.iso.datetime({ offset: true }),
    endIso: z.iso.datetime({ offset: true }),
  }),

  outputSchema: z.object({
    confirmation: z.string(),
  }),
})
  .then(validateMeeting)
  .parallel([
    buildMeetingSummary,
    classifyMeetingLength,
  ])
  .then(combineMeetingAnalysis)
  .commit();