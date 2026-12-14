
import { meetingBatchWorkflow } from "./meeting-batch.workflow.js";

const run = await meetingBatchWorkflow.createRun();

const result = await run.start({
  inputData: [
    {
      title: "Meeting with John",
      startIso: "2026-11-20T10:00:00+03:00",
      endIso: "2026-11-20T10:20:00+03:00",
    },
    {
      title: "Product review",
      startIso: "2026-11-20T11:00:00+03:00",
      endIso: "2026-11-20T11:45:00+03:00",
    },
    {
      title: "Architecture discussion",
      startIso: "2026-11-20T14:00:00+03:00",
      endIso: "2026-11-20T15:30:00+03:00",
    },
  ],
});

if (result.status === "success") {
  console.log(result.result);
} else {
  console.error(result);
}
