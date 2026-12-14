import { Mastra } from "@mastra/core";
import { meetingApprovalWorkflow } from "./meeting-approval.workflow.js";
import { memoryStore } from "../../config/memory.js";
import { mastra } from "../../config/mastra.js";

const workflow = mastra.getWorkflow("meetingApprovalWorkflow");

//const run = await meetingApprovalWorkflow.createRun();
const run = await workflow.createRun();

console.log("RUN_ID:", run.runId);

const result = await run.start({
  inputData: {
    title: "Meeting with John",
    startIso: "2026-11-20T10:00:00+03:00",
    endIso: "2026-11-20T10:45:00+03:00",
  },
});

console.log("Initial result:", result.status);

if (result.status === "suspended") {
  const suspendedPayload =
    result.steps["request-approval"].suspendPayload;

  console.log("Approval requested:", suspendedPayload);
  // Approval requested: {
  //   message: 'Please approve this meeting before it is created.',
  //   meeting: {
  //     title: 'Meeting with John',
  //     startIso: '2026-11-20T10:00:00+03:00',
  //     endIso: '2026-11-20T10:45:00+03:00'
  //   }
  // }

  // Simulate the user approving.
  const resumedResult = await run.resume({
    step: "request-approval",
    resumeData: {
      approved: true,
    },
  });

  console.log("Resumed result:", resumedResult);
//   // Resumed result: {
//   //   status: 'success',
//   //   steps: {
//   //     input: {
//   //       title: 'Meeting with John',
//   //       startIso: '2026-11-20T10:00:00+03:00',
//   //       endIso: '2026-11-20T10:45:00+03:00'
//   //     },
//   //     'request-approval': {
//   //       startedAt: 1795076476630,
//   //       status: 'success',
//   //       suspendPayload: [Object],
//   //       suspendedAt: 1795076476636,
//   //       resumePayload: [Object],
//   //       resumedAt: 1795076476646,
//   //       output: [Object],
//   //       endedAt: 1795076476646
//   //     },
//   //     'create-meeting': {
//   //       startedAt: 1795076476647,
//   //       status: 'success',
//   //       output: [Object],
//   //       endedAt: 1795076476647
//   //     }
//   //   },
//   //   input: {
//   //     title: 'Meeting with John',
//   //     startIso: '2026-11-20T10:00:00+03:00',
//   //     endIso: '2026-11-20T10:45:00+03:00'
//   //   },
//   //   stepExecutionPath: [ 'request-approval', 'create-meeting' ],
//   //   result: {
//   //     eventId: '883babdf-b9d1-4929-85ac-5543a703996c',
//   //     message: 'Meeting with John was created successfully.'
//   //   },
//   //   runId: '61e52449-b1a3-4466-9488-21690e25e773',
//   //   traceId: undefined,
//   //   spanId: undefined
//   // }
}

//frontend could receive sth like:
// {
//   type: "approval-required",
//   runId: "...",
//   step: "request-approval",
//   meeting: {
//     title: "Meeting with John",
//     startIso: "...",
//     endIso: "..."
//   },
//   message: "Please approve this meeting before it is created."
// }

// then frontend wouldsend the runId, step ID and decision to an authenticated backend endpoint. The backend would validate ownership and call run.resume()