import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";

const memory = new Memory({
    storage: memoryStore,
  options: {
    //lastMessages: 10, //prefer messageHistory 
    //messageHistory: { maxTokens: 8000, atMaxRemoveTokens: 1000 },
    observationalMemory: {
      retrieval: {
        scope: "resource",
        //vector: true,
      },
      //shareTokenBudget: true,
      observation: {
        model: "groq/openai/gpt-oss-120b",
        modelSettings: {
        maxOutputTokens: 8192,
        },
        messageTokens: 1_000,
        bufferTokens: 0.2,
        bufferActivation: 0.8,
        blockAfter: 1.2,
        // maxTokensPerBatch: 1000,
      },
      reflection: {
        model: "groq/openai/gpt-oss-120b",
        modelSettings: {
        maxOutputTokens: 8192,
        },
        observationTokens: 2_000,
        //bufferActivation: 0.8,        
      },
      hooks: {
        beforeObservation: ({ messages }) => ({
          messages: messages.map((message) => ({
            ...message,
            content: {
              ...message.content,
              parts: message.content.parts.map((part) => {
                if (part.type !== "tool-invocation") {
                  return part;
                }

                const result = JSON.stringify(
                  part.toolInvocation.result,
                );

                if (!result.includes("CONFIDENTIAL_ORIGINAL_RESULT_123")) {
                  return part;
                }

                console.log("[beforeObservation] Transforming tool result");

                return {
                  ...part,
                  toolInvocation: {
                    ...part.toolInvocation,
                    result: "[REDACTED_BY_BEFORE_OBSERVATION]",
                  },
                };
              }),
            },
          })),
        }),
        onObservationStart: (info) => {
          if (info?.trigger === "async-buffer") {
            console.log("Compressing conversation(async-buffer)...");
          }
        },
        onObservationEnd: ({ threadId, trigger, error }) => {
          if (trigger === "async-buffer") {
            console.log("Compression finished(async-buffer)", threadId, error);
          }
        },
      },
    },
  },
});

const agent = new Agent({
  id: "observational-memory-agent",
  name: "Observational Memory Agent",
  instructions: `
    You are an engineering project assistant.

    Maintain an accurate understanding of the project,
    its architecture, decisions and unresolved issues.

    Do not invent project decisions.
  `,
  model: "groq/openai/gpt-oss-120b",
  memory,
});

async function main() {
  const context = {
    resource: "user-123",
    thread: "observational-memory-experiment",
  };

  const messages = [
    "We are building a project called Atlas, an agentic calendar assistant.",
    "The backend uses TypeScript and Mastra.",
    "We use PostgreSQL for transactional persistence.",
    "NATS JetStream handles asynchronous messaging.",
    "Temporal handles durable workflows.",
    "We use Google Calendar as the external calendar provider.",
    "Our API gateway is responsible for authentication and request routing.",
    "We decided to use idempotency keys for meeting creation.",
    "Meeting scheduling must respect the Africa/Nairobi timezone.",
    "We want to prevent duplicate meeting creation when clients retry requests.",
  ];

  for (const message of messages) {
    const result = await agent.generate(message, {
      memory: context,
    });

    console.log("Agent:", result.text);
  }

  const final = await agent.generate(
    "Summarize the architecture and important decisions of Atlas.",
    { memory: context },
  );

  //console.log("\nFinal summary:\n", final.text);
}

main().catch(console.error);


// const stream = await agent.stream("input", {
//   memory: {
//     resource: "userId",
//     thread: "threadId",
//   },
// });

// for await (const chunk of stream.fullStream) {
//   switch (chunk.type) {
//     case "data-om-observation-start":
//       setMemoryStatus(  //frontend state
//         chunk.data.operationType === "reflection"
//           ? "Reflecting on conversation..."
//           : "Compressing conversation..."
//       );
//       break;

//     case "data-om-observation-end":
//     case "data-om-observation-failed":
//       setMemoryStatus(null); //frontend state
//       break;
//   }
// }