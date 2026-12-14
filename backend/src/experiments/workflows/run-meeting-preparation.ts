import { meetingPreparationWorkflow } from "./meeting-preparation.workflow.js";

const run = await meetingPreparationWorkflow.createRun();

const result = await run.start({
  inputData: {
    title: "Meeting with John",
    startIso: "2026-11-20T10:00:00+03:00",
    endIso: "2026-11-20T10:45:00+03:00",
  },
});

if (result.status === "success") {
  console.log(result.result);
} else {
  console.error(result);
}
