
import { Agent } from "@mastra/core/agent";
import { BatchPartsProcessor, PIIDetector } from "@mastra/core/processors";
import { mastra } from "../../config/mastra.js";

const guardrailModel = "groq/openai/gpt-oss-120b";

const piiDetector = new PIIDetector({
  model: guardrailModel,  // OR Presidio + GLiNER -> gliner_multi_pii-v1 / NER model
  threshold: 0.6,

  detectionTypes: [
    "email",
    "phone",
    "credit-card",
  ],

  strategy: "redact",
  redactionMethod: "placeholder",

  lastMessageOnly: true,
  includeDetections: true,
  errorStrategy: "strict",

  onDetection: ({ flagged, strategyApplied,detectionResult,input }) => {
    console.log("[PII DETECTION]", {
      flagged,
      strategyApplied,
      //detectionResult: detectionResult.redacted_content,
      //input
    });
  },
});

const outputProcessors = [
  new BatchPartsProcessor({
    batchSize: 10,
  }),

  new PIIDetector({
    model: guardrailModel,
    strategy: "redact",
    redactionMethod: "placeholder",
    detectionTypes: ["email", "phone", "credit-card"],
  }),
];

const experimentAgent = new Agent({
  id: "pii-experiment-agent",
  name: "PII Experiment Agent",
  instructions: `
    You are a helpful assistant.
    Respond briefly.
    Do not invent contact details.
  `,
  model: guardrailModel,
});

async function main() {
  const prompt = `
    Alice Morgan's email is alice.morgan@example.test.
    Her phone number is +1 202-555-0147.

    Explain what contact information was provided.
  `;

  try {
    const result = await experimentAgent.generate(prompt, {
      inputProcessors: [piiDetector], 
      //outputProcessors: outputProcessors
    });

    console.dir({
      text: result.text,
      finishReason: result.finishReason,
      tripwire: result.tripwire,
    }, { depth: 5 });
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);



// import type {
//   Processor,
//   ProcessInputArgs,
// } from "@mastra/core/processors";

// import type { MastraDBMessage } from "@mastra/core/memory";

// type Entity = {
//   start: number;
//   end: number;
//   label: string;
// };

// export class LocalPIIProcessor implements Processor {
//   readonly id = "local-pii-processor";

//   async processInput({
//     messages,
//     abort,
//   }: ProcessInputArgs): Promise<MastraDBMessage[]> {
//     return Promise.all(
//       messages.map(async (message) => {
//         if (!message.content.parts) return message;

//         const parts = await Promise.all(
//           message.content.parts.map(async (part) => {
//             if (part.type !== "text") return part;

//             const response = await fetch(
//               "http://localhost:8000/analyze",
//               {
//                 method: "POST",
//                 headers: {
//                   "Content-Type": "application/json",
//                 },
//                 body: JSON.stringify({
//                   text: part.text,
//                   entities: [
//                     "PERSON",
//                     "EMAIL_ADDRESS",
//                     "PHONE_NUMBER",
//                   ],
//                 }),
//                 signal: AbortSignal.timeout(5_000),
//               },
//             );

//             if (!response.ok) {
//               abort("Local PII detection service unavailable.");
//             }

//             const { entities } = await response.json() as {
//               entities: Entity[];
//             };

//             const sorted = [...entities].sort(
//               (a, b) => b.start - a.start,
//             );

//             let sanitized = part.text;

//             for (const entity of sorted) {
//               sanitized =
//                 sanitized.slice(0, entity.start) +
//                 `[REDACTED_${entity.label}]` +
//                 sanitized.slice(entity.end);
//             }

//             return {
//               ...part,
//               text: sanitized,
//             };
//           }),
//         );

//         return {
//           ...message,
//           content: {
//             ...message.content,
//             parts,
//           },
//         };
//       }),
//     );
//   }
// }
