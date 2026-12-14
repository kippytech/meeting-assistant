import { z } from "zod";
import { mastra } from "../../config/mastra.js";

const dataset = await mastra.datasets.create({
  name: "rag-policy-evaluation",
  description: "Regression dataset for policy RAG evaluation",
  inputSchema: z.string(),
  groundTruthSchema: z.string(),
});

await dataset.addItems({
  items: [
    {
      input: "How long do I have to return an item?",
      groundTruth: "Items can be returned within 30 days.",
    },
    {
      input: "How long does a refund take to process?",
      groundTruth:
        "Refunds are processed within 5–7 business days after the returned item is received and inspected.",
    },
    {
      input: "Can I return an item after 45 days?",
      groundTruth:
        "The stated return window is 30 days. A return after 45 days falls outside this window.",
    },
  ],
});

const details = await dataset.getDetails();

console.log("Dataset created:", dataset.id);
console.log("Dataset version:", details.version);
console.log("Dataset name:", details.name);