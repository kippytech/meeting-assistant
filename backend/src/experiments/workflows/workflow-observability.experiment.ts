
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const inputSchema = z.object({
  meetingTitle: z.string(),
});

const outputSchema = z.object({
  confirmation: z.string(),
});

// ------------------------------------------
// STEP 1
// ------------------------------------------

const validateMeeting = createStep({
  id: "validate-meeting",
  inputSchema,
  outputSchema: z.object({
    meetingTitle: z.string(),
  }),

  execute: async ({ inputData, writer }) => {
    console.log("Validating meeting...");

    await writer.write({
      type: "custom-event",
      data: {
        stage: "validation",
        status: "started",
      },
    });

    if (!inputData.meetingTitle.trim()) {
      throw new Error("Meeting title is required");
    }

    return {
      meetingTitle: inputData.meetingTitle.trim(),
    };
  },
});

// ------------------------------------------
// STEP 2
// ------------------------------------------

const prepareMeeting = createStep({
  id: "prepare-meeting",
  inputSchema: z.object({
    meetingTitle: z.string(),
  }),
  outputSchema: z.object({
    confirmation: z.string(),
  }),

  execute: async ({ inputData, writer }) => {
    console.log("Preparing meeting...");

    await writer.write({
      type: "custom-event",
      data: {
        stage: "preparation",
        status: "started",
      },
    });

    // Simulate some work.
    await new Promise((resolve) => setTimeout(resolve, 2_000));

    await writer.write({
      type: "custom-event",
      data: {
        stage: "preparation",
        status: "completed",
      },
    });

    return {
      confirmation: `Meeting "${inputData.meetingTitle}" is ready.`,
    };
  },
});

// ------------------------------------------
// WORKFLOW
// ------------------------------------------

const workflow = createWorkflow({
  id: "workflow-observability-experiment",
  inputSchema,
  outputSchema,
})
  .then(validateMeeting)
  .then(prepareMeeting)
  .commit();

// ------------------------------------------
// EXECUTE AND OBSERVE
// ------------------------------------------

const run = await workflow.createRun();

console.log("Starting workflow...");

const stream = run.stream({
  inputData: {
    meetingTitle: "Meeting with John",
  },
});

for await (const event of stream.fullStream) {
  console.dir(event, { depth: null });
}

const result = await stream.result;

console.log("\nFinal workflow status:", result.status);

if (result.status === "success") {
  console.log("Final output:", result.result);
} else if (result.status === "failed") {
  console.error("Workflow error:", result.error);
}
