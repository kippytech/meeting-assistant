
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const meetings = new Map([
  [
    "meeting-001",
    {
      id: "meeting-001",
      title: "Architecture Review",
      ownerId: "user-123",
    },
  ],
]);

export function getMeeting(id: string) {
  return meetings.get(id) ?? null;
}

export const deleteMeeting = createTool({
  id: "delete-meeting",
  description: "Permanently deletes a meeting by its ID.",

  inputSchema: z.object({
    meetingId: z.string().describe("The meeting ID to delete"),
  }),

  requestContextSchema: z.object({
    userId: z.string(),
  }),

  // Pause before execute() runs.
  requireApproval: true,

  execute: async ({ meetingId }, { requestContext }) => {
    const userId = requestContext.get("userId");

    const meeting = meetings.get(meetingId);

    if (!meeting) {
      throw new Error("Meeting not found");
    }

    // Authorization is independent of human approval.
    if (meeting.ownerId !== userId) {
      throw new Error("Not authorized to delete this meeting");
    }

    meetings.delete(meetingId);

    return {
      success: true,
      deletedMeetingId: meetingId,
      title: meeting.title,
    };
  },
});

export const toolAuthorizationAgent = new Agent({
  id: "tool-authorization-agent",
  name: "Tool Authorization Experiment",

  instructions: `
    You are a calendar assistant.

    When the user asks you to delete a meeting,
    invoke the deleteMeeting tool using the supplied meeting ID.

    Never claim that a meeting was deleted unless the tool
    confirms successful deletion.

    If deletion is denied, explain that clearly.
  `,

  model: "groq/openai/gpt-oss-120b",

  tools: {
    deleteMeeting,
  },
});
