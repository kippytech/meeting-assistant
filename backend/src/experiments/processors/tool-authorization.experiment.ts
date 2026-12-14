
import { RequestContext } from "@mastra/core/request-context";
import { mastra } from "../../config/mastra.js";
import { getMeeting } from "./tool-authorization.agent.js";

async function main() {
  const agent = mastra.getAgent("toolAuthorizationAgent");

  // Change these arguments to test different scenarios.
  const decision = process.argv[2] ?? "approve";
  const userId = process.argv[3] ?? "user-123";

  if (!["approve", "decline"].includes(decision)) {
    throw new Error("Decision must be approve or decline");
  }

  const meetingId = "meeting-001";

  const requestContext = new RequestContext();
  requestContext.set("userId", userId);

  try {
    console.log("Meeting before:", getMeeting(meetingId));
    console.log("Authenticated user:", userId);

    const pending = await agent.generate(
      `Delete meeting ${meetingId}.`,
      { requestContext },
    );

    if (pending.finishReason !== "suspended") {
      console.log("Execution did not suspend.");
      console.dir(pending, { depth: 5 });
      return;
    }

    const { toolCallId, toolName, args } =
      pending.suspendPayload;

    console.log("\nApproval required:");
    console.dir(
      { toolCallId, toolName, args },
      { depth: 5 },
    );

    if (!pending.runId || !toolCallId) {
      throw new Error("Missing suspended execution identifiers");
    }

    let result;

    if (decision === "approve") {
      console.log("\nApproving tool call...");

      result = await agent.approveToolCallGenerate({
        runId: pending.runId,
        toolCallId,
      });
    } else {
      console.log("\nDeclining tool call...");

      result = await agent.declineToolCallGenerate({
        runId: pending.runId,
        toolCallId,
        reason: "The user declined this deletion.",
      });
    }

    console.log("\nAgent response:", result.text);
    console.log("Finish reason:", result.finishReason);
    console.log("Meeting after:", getMeeting(meetingId));
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
