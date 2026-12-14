import "dotenv/config";
import { mastra } from "../../../config/mastra.js";

// --------------------------------------------------
// 4. Execute the durable agent
// --------------------------------------------------

async function main() {
  try {
    const researcher = mastra.getAgent("researcher");

    const stream = await researcher.stream(
      "Research the role of consensus protocols in distributed databases.",
    );

    console.log("\nRun ID:", stream.runId);
    console.log("\n--- Research report ---\n");

    for await (const chunk of stream.fullStream) {
      if (chunk.type === "text-delta") {
        process.stdout.write(chunk.payload.text);
      }
    }

    console.log("\n\nExecution completed.");
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
