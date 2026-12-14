import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const counterSchema = z.object({
  count: z.number(),
  target: z.number(),
});

const initializeCounter = createStep({
  id: "initialize-counter",

  inputSchema: counterSchema,
  outputSchema: counterSchema,

  execute: async ({ inputData }) => ({
    ...inputData,
  }),
});

const incrementCounter = createStep({
  id: "increment-counter",

  inputSchema: counterSchema,
  outputSchema: counterSchema,

  execute: async ({ inputData }) => {
    console.log("Current count:", inputData.count);

    return {
      ...inputData,
      count: inputData.count + 1,
    };
  },
});

export const countUntilWorkflow = createWorkflow({
  id: "count-until",

  inputSchema: counterSchema,
  outputSchema: counterSchema,
})
  .then(initializeCounter)
  .dountil(
    incrementCounter,
    async ({ inputData }) => inputData.count >= inputData.target,
  )
  .commit();

export const countWhileWorkflow = createWorkflow({
  id: "count-while",

  inputSchema: counterSchema,
  outputSchema: counterSchema,
})
  .then(initializeCounter)
  .dowhile(
    incrementCounter,
    async ({ inputData, iterationCount }) => inputData.count < inputData.target,
  )
  .commit();


const run = await countUntilWorkflow.createRun();
//const run = await countWhileWorkflow.createRun();

const result = await run.start({
  inputData: {
    count: 5,
    target: 5,
  },
});

if (result.status === "success") {
  console.log(result.result);
} else {
  console.error(result);
}
