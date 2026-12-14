import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";

const memory = new Memory({
  storage: memoryStore,
  options: {
    lastMessages: 10,
    workingMemory: {
      enabled: true,
      scope: "resource",
      template: `
        # User Profile

        ## Personal Information
        - Location:
        - Timezone:

        ## Work Schedule
        - Work Days:

        ## Meeting Preferences
        - Preferred Duration:
        - Preferred Time:
        `,
    },
  },
});

const agent = new Agent({
  id: "working-memory-agent",
  name: "Working Memory Agent",
  instructions: `
    You are a personal scheduling assistant.

    Maintain useful information about the user's scheduling preferences
    using working memory.

    When asked about the user's preferences, use the information
    available in memory. Do not invent missing information.

    Working memory rules:

    1. Save relevant user preferences and persistent information.
    2. When the user changes an existing preference, update the existing value.
    3. Preserve all other existing information when making an update.
    4. Never retain contradictory values for the same preference.
    5. Do not invent information that the user hasn't provided.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
});

async function main() {
  const context = {
    resource: "user-123",
    thread: "scheduling-chat",
  };

  const first = await agent.generate(
    "I live in Nairobi. I work Monday to Friday. I prefer 30-minute meetings before noon.",
    { memory: context },
  );

  console.log("First response:", first.text);

  const second = await agent.generate(
    "I now prefer 45-minute meetings and meetings after 2 PM.",
    { memory: context},
  );

  console.log("Second response:", second.text);

  const workingMem = await memory.getWorkingMemory({threadId: "scheduling-chat", resourceId: "user-123"})

  console.log("working mem response:", workingMem);
}

main().catch(console.error);