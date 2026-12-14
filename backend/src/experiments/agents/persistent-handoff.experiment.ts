import "dotenv/config";
import express from "express";
import { Pool } from "pg";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const model = "groq/openai/gpt-oss-120b";

const app = express();
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Demo identity only. In production, derive this from authenticated
// server-side identity, never from a user-supplied request body.
const DEMO_USER_ID = "local-user";

type AgentOwner = "calendar" | "meeting-preparation";

type ConversationMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string };

type ConversationRow = {
  active_agent: AgentOwner;
  messages: ConversationMessage[];
};

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agent_handoff_experiments (
      conversation_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      active_agent TEXT NOT NULL DEFAULT 'calendar'
        CHECK (
          active_agent IN ('calendar', 'meeting-preparation')
        ),
      messages JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

// The calendar agent gets this tool.
// Its execution persists the ownership change.
function createHandoffTool(conversationId: string) {
  return createTool({
    id: "handoff-to-meeting-preparation",

    description: `
      Transfer this conversation to the meeting preparation specialist.

      Use this when the user requests an agenda, meeting objectives,
      discussion topics, preparation notes, or other meeting preparation.

      Do not use this for ordinary scheduling questions.
    `,

    inputSchema: z.object({
      reason: z.string().describe(
        "Why the meeting preparation specialist should take over.",
      ),
    }),

    execute: async ({ reason }) => {
      const result = await pool.query(
        `
          UPDATE agent_handoff_experiments
          SET
            active_agent = 'meeting-preparation',
            updated_at = NOW()
          WHERE
            conversation_id = $1
            AND user_id = $2
          RETURNING conversation_id, active_agent
        `,
        [conversationId, DEMO_USER_ID],
      );

      if (result.rowCount !== 1) {
        throw new Error("Could not persist the agent handoff.");
      }

      return {
        transferred: true,
        destination: "meeting-preparation",
        reason,
      };
    },
  });
}

const meetingPreparationAgent = new Agent({
  id: "meeting-preparation-agent",
  name: "Meeting Preparation Agent",

  instructions: `
    You are a meeting preparation specialist.

    You prepare concise, useful meeting agendas, objectives,
    discussion points and preparation notes.

    Use the conversation history to understand the meeting.
    You are now responsible for this conversation.

    Do not ask the user to repeat information already provided.
  `,

  model,
});

const calendarAgentInstructions = `
  You are a calendar specialist.

  You handle meeting scheduling, dates, durations and participants.

  When a user asks you to prepare an agenda, define objectives,
  or prepare discussion topics, call the
  handoff-to-meeting-preparation tool.

  Do not prepare the agenda yourself.

  After the tool confirms the transfer, tell the user that the
  meeting preparation specialist will continue the conversation.

  For ordinary scheduling questions, handle them yourself.
`;

app.post(
  "/conversations/:conversationId/messages",
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { message } = req.body as { message?: string };

      if (!message?.trim()) {
        res.status(400).json({ error: "message is required" });
        return;
      }

      // Create a conversation if it doesn't exist.
      await pool.query(
        `
          INSERT INTO agent_handoff_experiments (conversation_id, user_id)
          VALUES ($1, $2)
          ON CONFLICT (conversation_id) DO NOTHING
        `,
        [conversationId, DEMO_USER_ID],
      );

      // Load the persisted owner and conversation history.
      const stateResult = await pool.query<ConversationRow>(
        `
          SELECT active_agent, messages
          FROM agent_handoff_experiments
          WHERE conversation_id = $1 AND user_id = $2
        `,
        [conversationId, DEMO_USER_ID],
      );

      if (stateResult.rowCount !== 1) {
        res.status(404).json({ error: "Conversation not found" });
        return;
      }

      const state = stateResult.rows[0];
      const messages = [
        ...state.messages,
        { role: "user" as const, content: message },
      ];

      // Save the user's message before invoking the model.
      await pool.query(
        `
          UPDATE agent_handoff_experiments
          SET messages = $1::jsonb, updated_at = NOW()
          WHERE conversation_id = $2 AND user_id = $3
        `,
        [JSON.stringify(messages), conversationId, DEMO_USER_ID],
      );

      // Select the agent using the persisted owner.
      let result: { text: string };

      if (state.active_agent === "calendar") {
        const calendarAgent = new Agent({
          id: "calendar-agent",
          name: "Calendar Agent",
          instructions: calendarAgentInstructions,
          model,
          tools: {
            handoffToMeetingPreparation:
              createHandoffTool(conversationId),
          },
        });

        result = await calendarAgent.generate(messages);
      } else {
        result = await meetingPreparationAgent.generate(messages);
      }

      // Save the assistant's response.
      const updatedMessages = [
        ...messages,
        { role: "assistant" as const, content: result.text },
      ];

      await pool.query(
        `
          UPDATE agent_handoff_experiments
          SET messages = $1::jsonb, updated_at = NOW()
          WHERE conversation_id = $2 AND user_id = $3
        `,
        [
          JSON.stringify(updatedMessages),
          conversationId,
          DEMO_USER_ID,
        ],
      );

      // Read the owner again because the tool may have changed it.
      const updatedState = await pool.query<{ active_agent: AgentOwner }>(
        `
          SELECT active_agent
          FROM agent_handoff_experiments
          WHERE conversation_id = $1 AND user_id = $2
        `,
        [conversationId, DEMO_USER_ID],
      );

      res.json({
        conversationId,
        activeAgent: updatedState.rows[0].active_agent,
        reply: result.text,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Failed to process conversation",
      });
    }
  },
);

const PORT = Number(3035);

async function main() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log(`Persistent handoff experiment listening on ${PORT}`);
  });
}

main().catch(console.error);

//1
// curl -X POST http://localhost:3035/conversations/demo-001/messages \
//   -H "Content-Type: application/json" \
//   -d '{"message":"I have a 45-minute meeting with John tomorrow. Please prepare an agenda for it."}'

//2
// curl -X POST http://localhost:3035/conversations/demo-001/messages \
//   -H "Content-Type: application/json" \
//   -d '{"message":"Make the agenda shorter. Keep only three essential items."}'