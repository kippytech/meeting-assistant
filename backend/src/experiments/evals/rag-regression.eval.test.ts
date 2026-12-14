import { test, expect } from "vitest";
import { expectEvals } from "@mastra/evals/vitest";
import { runEvals } from "@mastra/core/evals";
import { createTrajectoryScorerCode } from "@mastra/evals/scorers/prebuilt";

import {
  ragAgent,
  contextPrecisionScorer,
} from "./dataset-based-evaluation.experiment.js";
import { ragSmokeDataset } from "./datasets/rag-smoke.dataset.js";
import { ragFullDataset } from "./datasets/rag-full.dataset.js";
import { mastra } from "../../config/mastra.js";

const MAX_EVAL_COST_USD = 0.05; // Set this after measuring a normal run.

const testCases = [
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
];

test(
  "RAG agent maintains retrieval precision",
  { timeout: 360_000 },
  async () => {
    const startedAt = new Date();

    await expectEvals({
      target: ragAgent,
      data: testCases.filter(input => input.input), //ragFullDataset,
      scorers: [
        {
          scorer: contextPrecisionScorer,
          threshold: 0.4,
        },
      ],
    }).toPass();

    // Ensure buffered observability events have been exported.
    await mastra.observability.flush();

    const observability = await mastra
      .getStorage()
      ?.getStore("observability");

    if (!observability) {
      throw new Error("Observability storage is not configured");
    }

    const { estimatedCost, costUnit, value: totalTokens } =
      await observability.getMetricAggregate({
        name: [
          "mastra_model_total_input_tokens",
          "mastra_model_total_output_tokens",
        ],
        aggregation: "sum",
        filters: {
          timestamp: {
            start: startedAt,
            end: new Date(),
          },
          serviceName: "calendar-assistant",
        },
      });

    // Don't silently pass when Mastra cannot calculate the cost.
    if (estimatedCost == null || costUnit !== "USD") {
      throw new Error(
        `Cannot enforce USD cost budget: estimatedCost=${estimatedCost}, costUnit=${costUnit}`,
      );
    }

    console.log({
      totalTokens,
      estimatedCost,
      costUnit,
      budget: MAX_EVAL_COST_USD,
    });

    expect(estimatedCost).toBeLessThanOrEqual(MAX_EVAL_COST_USD);
  },
);


// const trajectoryBudgetScorer = createTrajectoryScorerCode({
//   defaults: {
//     maxTotalTokens: 5_000,
// //     steps: [
// //       { stepType: 'tool_call', name: 'search' },
// //       { stepType: 'tool_call', name: 'summarize' },
// //     ],
// //     ordering: 'relaxed',
// //     maxSteps: 5,
// //     noRedundantCalls: true,
// //     blacklistedTools: ['deleteAll'],
// //   },
// //   weights: { accuracy: 0.5, efficiency: 0.3, toolFailures: 0.1, blacklist: 0.1 },
//   },
// }
// );

// test(
//   "RAG evaluation passes quality and token budgets",
//   { timeout: 120_000 },
//   async () => {
//     const result = await runEvals({
//       target: ragAgent,
//       data: testCases,

//       scorers: [
//         {
//           scorer: contextPrecisionScorer,
//           threshold: 0.4,
//         },
//       ],

//       gates: [trajectoryBudgetScorer],

//       concurrency: 1,
//     });

//     expect(result.verdict).toBe("passed");
//   },
// );