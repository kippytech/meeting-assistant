
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

// ------------------------------------------
// Schemas
// ------------------------------------------

const meetingSchema = z.object({
  title: z.string(),
  durationMinutes: z.number(),
});

const processedMeetingSchema = z.object({
  title: z.string(),
  durationMinutes: z.number(),
});

const workflowStateSchema = z.object({
  processedCount: z.number(),
  processedTitles: z.array(z.string()),
  source: z.string(),
});

// ------------------------------------------
// STEP 1: Normalize meeting
// ------------------------------------------

const normalizeMeeting = createStep({
  id: "normalize-meeting",

  inputSchema: meetingSchema,
  outputSchema: processedMeetingSchema,

  // This step only needs these two state properties.
  stateSchema: z.object({
    processedTitles: z.array(z.string()),
  }),

  execute: async ({ inputData, state, setState }) => {
    const title = inputData.title.trim();

    await setState({
      ...state,
      processedTitles: [...state.processedTitles, title],
    });

    return {
      title,
      durationMinutes: inputData.durationMinutes,
    };
  },
});

// ------------------------------------------
// STEP 2: Process meeting
// ------------------------------------------

const processMeeting = createStep({
  id: "process-meeting",

  inputSchema: processedMeetingSchema,
  outputSchema: z.object({
    summary: z.string(),
  }),

  stateSchema: z.object({
    processedCount: z.number(),
  }),

  execute: async ({ inputData, state, setState }) => {
    await setState({
      ...state,
      processedCount: state.processedCount + 1,
    });

    //useful in concurrency
    // await updateState({
    //     processedCount: state.processedCount + 1,
    // });

    return {
      summary: `${inputData.title} (${inputData.durationMinutes} minutes)`,
    };
  },
});

// ------------------------------------------
// STEP 3: Generate report
// ------------------------------------------

const generateReport = createStep({
  id: "generate-report",

  inputSchema: z.object({
    summary: z.string(),
  }),

  outputSchema: z.object({
    report: z.string(),
  }),

  stateSchema: workflowStateSchema,

  execute: async ({ inputData, state }) => {
    return {
      report: [
        `Source: ${state.source}`,
        `Processed meetings: ${state.processedCount}`,
        `Titles: ${state.processedTitles.join(", ")}`,
        `Latest meeting: ${inputData.summary}`,
      ].join("\n"),
    };
  },
});

// ------------------------------------------
// WORKFLOW
// ------------------------------------------

export const workflowStateExperiment = createWorkflow({
  id: "workflow-state-experiment",

  inputSchema: meetingSchema,
  outputSchema: z.object({
    report: z.string(),
  }),

  // Master state schema.
  stateSchema: workflowStateSchema,
})
  .then(normalizeMeeting)
  .then(processMeeting)
  .then(generateReport)
  .commit();

// ------------------------------------------
// RUN
// ------------------------------------------

const run = await workflowStateExperiment.createRun();

const result = await run.start({
  inputData: {
    title: "  Meeting with John  ",
    durationMinutes: 45,
  },

  // Initial values for this particular run.
  initialState: {
    processedCount: 0,
    processedTitles: [],
    source: "calendar-assistant",
  },
});

console.dir(result, { depth: null });
