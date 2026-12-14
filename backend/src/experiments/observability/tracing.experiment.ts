
import { mastra } from "../../config/mastra.js";
//import { supervisor } from "../agents/multi-agent-hitl.experiment.js";

const supervisor = mastra.getAgent("supervisor")

try {
  const result = await supervisor.generate(`
    Use your meeting planner subagent to interpret this request:

    Plan a 45-minute architecture review with Alice and Bob
    tomorrow at 10:00 AM Africa/Nairobi time.

    Return the proposed meeting details.

    Do not invoke the calendar executor.
    Do not create or book a calendar event.
  `);

  console.log("\nAgent response:");
  console.log(result.text);

  console.log("\nRun ID:", result.runId);
} finally {
  // Ensure buffered traces reach the configured exporter.
  await mastra.observability.flush();

  // Close resources for this standalone experiment.
  await mastra.shutdown();
}
