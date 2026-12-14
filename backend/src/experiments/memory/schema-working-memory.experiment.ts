import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { z } from "zod";
import { memoryStore } from "../../config/memory.js";

const userProfileSchema = z.object({
  location: z.string().nullable().optional(),
  timezone: z.string().nullable().optional(),

  workSchedule: z.object({
    workDays: z.array(z.string()).optional(),
  }).optional(),

  preferences: z.object({
    meetingDuration: z.number().nullable().optional(),
    preferredTime: z.string().nullable().optional(),
  }).optional(),
});

const memory = new Memory({
    storage: memoryStore,
  options: {
    lastMessages: 10,
    workingMemory: {
      enabled: true,
      scope: "resource",
      schema: userProfileSchema,
    },
  },
});

const agent = new Agent({
  id: "schema-working-memory-agent",
  name: "Schema Working Memory Agent",
  instructions: `
    You are a personal scheduling assistant.

    Maintain the user's profile using working memory.

    
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
});

// When the user provides new information:
//     - Save relevant information.
//     - Update existing values when preferences change.
//     - Preserve unrelated existing information.
//     - Never invent missing information.
//     - Use null when the user explicitly asks to remove a value.

async function main() {
  const context = {
    resource: "user-123",
    thread: "schema-memory-chat",
  };

  // Initial profile
  await agent.generate(
    `I live in Nairobi, my timezone is Africa/Nairobi.
     I work Monday to Friday.
     I prefer 30-minute meetings before noon.`,
    { memory: context },
  );

  // // Update only meeting preferences
  // await agent.generate(
  //   "Change of mind, I now prefer meeting duration of 45 minutes.",
  //   { memory: context },
  // );

  // Inspect the complete profile from another thread
  const result = await agent.generate(
    "Summarize everything you know about my profile.",
    {
      memory: {
        resource: "user-123",
        thread: "another-thread",
      },
    },
  );

  console.log(result.text);

  await memory.updateWorkingMemory({
    threadId: "schema-memory-chat",
    resourceId: "user-123",
    workingMemory: JSON.stringify({
      location: "Nairobi",
      timezone: "Africa/Nairobi",
      workSchedule: {
        workDays: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
        ],
      },
      preferences: {
        meetingDuration: 60,
        preferredTime: "after 2 PM",
      },
    }),
  });

  // const supportsAtomicMerge =
  //   await memory.supportsAtomicWorkingMemoryMerge();

  // console.log("Atomic merge supported:", supportsAtomicMerge);

  // if (supportsAtomicMerge) {
  //   await memory.mergeWorkingMemory({
  //     threadId: "schema-memory-chat",
  //     resourceId: "user-123",
  //     workingMemory: {
  //       preferences: {
  //         meetingDuration: 45,
  //       },
  //     },
  //   });
  // } else {
  //   console.log(
  //     "This storage adapter does not support atomic working-memory merges.",
  //   );
  // }

  const workingMem = await memory.getWorkingMemory({threadId: "scheduling-chat", resourceId: "user-123"})

  console.log("working mem response:", workingMem);
}

main().catch(console.error);