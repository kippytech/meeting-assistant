import "dotenv/config"
import { mastra } from "../../config/mastra.js";
import { answerRelevancyScorer, contextPrecisionScorer, contextRecallScorer, contextRelevanceScorer, contextRelevanceScorerB, faithfulnessScorer } from "./dataset-based-evaluation.experiment.js";

const ragScorers = [
    contextPrecisionScorer,
    // contextRecallScorer,
    // //contextRelevanceScorer,
    // contextRelevanceScorerB,
    // faithfulnessScorer,
    // answerRelevancyScorer,
]
const datasetId = process.env.RAG_EVAL_DATASET_ID;

if (!datasetId) {
  throw new Error("RAG_EVAL_DATASET_ID is required");
}

const dataset = await mastra.datasets.get({
  id: datasetId,
});

const { version } = await dataset.getDetails();

const result = await dataset.startExperiment({
  name: "rag-baseline-v3",
  targetType: "agent",
  targetId: "rag-evaluation-agent",
  version,
  scorers: ragScorers,
  maxConcurrency: 1,
  // maxRetries: 1,
  // itemTimeout: 60_000,
  // metadata: {
  //   model: 'openai/gpt-oss-120b',
  //   promptVersion: "v2",
  //   gitSha: process.env.GIT_SHA, //'git-sha'
  // }
});

console.log("\n========== EXPERIMENT SUMMARY ==========");
console.log({
  experimentId: result.experimentId,
  datasetVersion: version,
  status: result.status,
  totalItems: result.totalItems,
  succeeded: result.succeededCount,
  failed: result.failedCount,
  skipped: result.skippedCount,
  completedWithErrors: result.completedWithErrors,
});

console.log("\n========== PER-ITEM RESULTS ==========");

type AgentOutput = {
  text?: string;
  error?: {
    message?: string;
  };
}

for (const item of result.results) {
  const output = item.output as AgentOutput | null;

  console.log({
    itemId: item.itemId,
    input: item.input,
    groundTruth: item.groundTruth,
    output: output?.text, // .text ?? item.output,
    error: item.error?.message ?? null,
    retryCount: item.retryCount,

    scores: item.scores.map((score) => ({
      scorer: score.scorerName,
      score: score.score,
      reason: score.reason,
      error: score.error,
    })),
  });
}



// import { Agent } from "@mastra/core/agent";
// import { InMemoryServerCache } from "@mastra/core/cache";
// import { ResponseCache } from "@mastra/core/processors";

// const cache = new InMemoryServerCache();

// const agent = new Agent({
//   id: "search-agent",
//   name: "Search Agent",
//   instructions: "Answer questions concisely.",
//   model: "openai/gpt-oss-120b",

//   inputProcessors: [
//     new ResponseCache({
//       cache,
//       ttl: 600,
//     }),
//   ],
// });

// await agent.stream('hello', {
//   requestContext: ResponseCache.context({ key: 'custom', bust: true }),
// });