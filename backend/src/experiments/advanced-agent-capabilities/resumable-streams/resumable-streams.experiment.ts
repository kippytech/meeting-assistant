import "dotenv/config";
import { Agent } from "@mastra/core/agent";

const model = "groq/openai/gpt-oss-120b";

const agent = new Agent({
  id: "resumable-stream-experiment",
  name: "Resumable Stream Experiment",

  model,

  instructions: `
    You are a distributed systems instructor.

    Explain distributed database consistency in detail.

    Cover:
    1. Replication.
    2. Consensus.
    3. Leader election.
    4. Quorums.
    5. Failure recovery.
    6. Consistency and availability trade-offs.

    Provide detailed explanations and examples.
    Aim for a substantial response.
  `,

  durable: {
    cleanupTimeoutMs: 120_000,
  },
});

async function main() {
  // 1. Start execution
  const initial = await agent.stream(
    "Explain distributed database consistency in detail.",
  );

  const runId = initial.runId;

  console.log("Run ID:", runId);

  // 2. Attach first observer
  const first = await agent.observe(runId);

  let partialText = "";
  let lastIndex: number | undefined;
  let received = 0;

  console.log("\n--- First connection ---\n");

  try {
    for await (const chunk of first.output.fullStream) {
      if (chunk.index !== undefined) {
        lastIndex = chunk.index;
      }

      if (chunk.type === "text-delta") {
        partialText += chunk.payload.text;
        process.stdout.write(chunk.payload.text);

        received++;

        if (received >= 8) {
          break;
        }
      }
    }
  } finally {
    // Stop observing, NOT the agent execution.
    first.detach();
  }

  console.log("\n\n--- Disconnected ---");
  console.log("Chunks received:", received);
  console.log("Last event index:", lastIndex);

  if (lastIndex === undefined) {
    throw new Error("No indexed events received");
  }

  // 3. Reconnect after the last received event
  console.log("\n--- Reconnecting ---\n");

  const second = await agent.observe(runId, {
    offset: lastIndex + 1,
  });

  let recoveredText = "";

  for await (const chunk of second.output.fullStream) {
    if (chunk.type === "text-delta") {
      recoveredText += chunk.payload.text;
      process.stdout.write(chunk.payload.text);
    }
  }

  // 4. Reconstruct complete output
  const completeText = partialText + recoveredText;

  console.log("\n\n--- Recovery summary ---");
  console.log("Run ID:", runId);
  console.log("Initial characters:", partialText.length);
  console.log("Recovered characters:", recoveredText.length);
  console.log("Complete characters:", completeText.length);

  console.log("\nComplete response:\n");
  console.log(completeText);
}

main().catch(console.error);
