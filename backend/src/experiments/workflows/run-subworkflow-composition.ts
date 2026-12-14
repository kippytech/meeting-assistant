
import {
  calendarDraftWorkflow,
  reminderDraftWorkflow,
} from "./subworkflow-composition.experiment.js";

const meeting = {
  title: "  Meeting with John  ",
  startIso: "2026-11-20T10:00:00+03:00",
  endIso: "2026-11-20T10:45:00+03:00",
};

// ------------------------------------------
// Execute parent A
// ------------------------------------------

console.log("\n=== CALENDAR DRAFT WORKFLOW ===");

const calendarRun = await calendarDraftWorkflow.createRun();

const calendarResult = await calendarRun.start({
  inputData: meeting,
});

console.log("Calendar workflow result:");
console.dir(calendarResult, { depth: null });

// ------------------------------------------
// Execute parent B
// ------------------------------------------

console.log("\n=== REMINDER DRAFT WORKFLOW ===");

const reminderRun = await reminderDraftWorkflow.createRun();

const reminderResult = await reminderRun.start({
  inputData: meeting,
});

console.log("Reminder workflow result:");
console.dir(reminderResult, { depth: null });
