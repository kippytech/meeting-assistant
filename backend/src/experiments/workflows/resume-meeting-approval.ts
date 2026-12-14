
import { createWorkflowStateReader } from "@mastra/core/workflows";
import { mastra } from "./run-meeting-approval.js"; 

const runId = process.env.RUN_ID;

if (!runId) {
  throw new Error("RUN_ID environment variable is required");
}

const workflow = mastra.getWorkflow("meetingApprovalWorkflow");

// 1. Retrieve the persisted workflow state.
const state = await workflow.getWorkflowRunById(runId);

if (!state) {
  throw new Error(`Workflow run ${runId} was not found`);
}

// 2. Inspect the persisted state to identify the suspended step.
const reader = createWorkflowStateReader(state);
const suspended = reader.getSuspendedStep();

if (!suspended) {
  throw new Error("No suspended step found");
}

console.log("Suspended step:", suspended.stepId);

// 3. Recreate a run object using the ORIGINAL runId.
const run = await workflow.createRun({ runId });

// 4. Resume using the human decision.
const result = await run.resume({
  step: suspended.stepId,
  resumeData: {
    approved: true,
  },
});

console.log("Final result:", result);
