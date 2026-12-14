import "dotenv/config";
import { Agent } from "@mastra/core/agent";


const model = "groq/openai/gpt-oss-120b";

const calendarAgent = new Agent({
  id: "calendar-agent",
  name: "Calendar Agent",
  instructions: `
    You are a calendar specialist.

    Your responsibility is to understand meeting requirements,
    scheduling details, participants, dates and durations.

    Do not prepare meeting agendas.
    If asked about agendas, explain that this belongs to
    the meeting preparation specialist.
  `,
  model,
});

const meetingPreparationAgent = new Agent({
  id: "meeting-preparation-agent",
  name: "Meeting Preparation Agent",
  instructions: `
    You are a meeting preparation specialist.

    You help users prepare structured, practical meeting agendas.

    You may receive conversation history from another specialist.
    Use that history to understand the meeting context.

    You now own the interaction. Respond directly to the user.
    Do not send the user back to the calendar specialist.
  `,
  model,
});

// Application-level ownership state.
type AgentOwner = "calendar" | "meeting-preparation";

let activeAgent: AgentOwner = "calendar";

// Shared conversation history.
// We explicitly transfer this context to the receiving agent.
type ConversationMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string };

const conversation: ConversationMessage[] = [];

async function sendMessage(message: string) {
  conversation.push({
    role: "user",
    content: message,
  });

  const agent =
    activeAgent === "calendar"
      ? calendarAgent
      : meetingPreparationAgent;

  console.log(`\n[Active agent: ${activeAgent}]`);
  console.log(`User: ${message}\n`);

  const result = await agent.generate(conversation);

  console.log(`${agent.name}: ${result.text}`);

  conversation.push({
    role: "assistant",
    content: result.text,
  });
}

async function main() {
  // Turn 1: Calendar agent owns the interaction.
  await sendMessage(
    "I have a 45-minute meeting with John tomorrow. Help me understand the meeting requirements and prepare for it.",
  );

  // Application explicitly transfers ownership.
  console.log("\n========== HANDOFF ==========");
  console.log("Transferring: calendar -> meeting-preparation");

  activeAgent = "meeting-preparation";

  // Turn 2: The agenda specialist now owns the interaction.
  await sendMessage(
    "Prepare an agenda for this meeting.",
  );

  // Turn 3: Still goes to the agenda specialist.
  await sendMessage(
    "Make the agenda shorter. Keep only the essential items.",
  );
}

main().catch(console.error);
