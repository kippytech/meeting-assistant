import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const model = "groq/openai/gpt-oss-120b";

// --------------------------------------------------
// 1. Council members
// --------------------------------------------------

const databaseArchitect = new Agent({
  id: "database-architect",
  name: "Database Architect",
  instructions: `
    You are an experienced database architect.

    Evaluate the user's database decision from the perspective of:
    - Data modelling
    - Relationships and constraints
    - Transactions and consistency
    - Query patterns

    Give an independent, evidence-based assessment.
    Identify trade-offs and avoid blindly favouring one technology.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 100 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

const scalabilitySpecialist = new Agent({
  id: "scalability-specialist",
  name: "Scalability Specialist",
  instructions: `
    You are a database scalability specialist.

    Evaluate the user's database decision from the perspective of:
    - Read and write performance
    - Horizontal and vertical scaling
    - Concurrent workloads
    - Operational scaling complexity

    Give an independent assessment.
    Identify trade-offs and avoid blindly favouring one technology.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 100 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

const operationsSpecialist = new Agent({
  id: "operations-specialist",
  name: "Database Operations Specialist",
  instructions: `
    You are a database operations specialist.

    Evaluate the user's database decision from the perspective of:
    - Hosting and infrastructure costs
    - Backups and recovery
    - Monitoring and maintenance
    - Developer experience and operational burden

    Give an independent assessment.
    Identify trade-offs and avoid blindly favouring one technology.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 100 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

// --------------------------------------------------
// 2. Synthesizer
// --------------------------------------------------

const councilJudge = new Agent({
  id: "council-judge",
  name: "Council Judge",
  instructions: `
    You are the final judge of a database architecture council.

    You will receive:
    - The original question
    - Three independent specialist assessments

    Your job is to:
    1. Identify areas of agreement.
    2. Identify disagreements.
    3. Evaluate the reasoning and evidence.
    4. Identify important trade-offs.
    5. Produce one balanced recommendation.

    Do not assume that majority agreement means correctness.
    Challenge unsupported claims.
    Explain uncertainty where the evidence is insufficient.

    Be extremely concise.
  `,
  model,
});

// --------------------------------------------------
// 3. Independent council steps
// --------------------------------------------------

const architectStep = createStep({
  id: "database-architect",
  inputSchema: z.object({
    question: z.string(),
  }),
  outputSchema: z.object({
    analysis: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await databaseArchitect.generate(
      `Evaluate this decision independently:\n\n${inputData.question}`,
    );

    return { analysis: result.text };
  },
});

const scalabilityStep = createStep({
  id: "scalability-specialist",
  inputSchema: z.object({
    question: z.string(),
  }),
  outputSchema: z.object({
    analysis: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await scalabilitySpecialist.generate(
      `Evaluate this decision independently:\n\n${inputData.question}`,
    );

    return { analysis: result.text };
  },
});

const operationsStep = createStep({
  id: "operations-specialist",
  inputSchema: z.object({
    question: z.string(),
  }),
  outputSchema: z.object({
    analysis: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await operationsSpecialist.generate(
      `Evaluate this decision independently:\n\n${inputData.question}`,
    );

    return { analysis: result.text };
  },
});

// --------------------------------------------------
// 4. Judge step
// --------------------------------------------------

const judgeStep = createStep({
  id: "judge-council",
  inputSchema: z.object({
    question: z.string(),
    "database-architect": z.object({
      analysis: z.string(),
    }),
    "scalability-specialist": z.object({
      analysis: z.string(),
    }),
    "operations-specialist": z.object({
      analysis: z.string(),
    }),
  }),
  outputSchema: z.object({
    recommendation: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await councilJudge.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      DATABASE ARCHITECT:
      ${inputData["database-architect"].analysis}

      SCALABILITY SPECIALIST:
      ${inputData["scalability-specialist"].analysis}

      OPERATIONS SPECIALIST:
      ${inputData["operations-specialist"].analysis}

      Evaluate these independent opinions and produce
      your final recommendation.
    `);

    return {
      recommendation: result.text,
    };
  },
});

// --------------------------------------------------
// 5. Council workflow
// --------------------------------------------------

const councilWorkflow = createWorkflow({
  id: "database-council",
  inputSchema: z.object({
    question: z.string(),
  }),
  outputSchema: z.object({
    recommendation: z.string(),
  }),
})
  .parallel([
    architectStep,
    scalabilityStep,
    operationsStep,
  ])
  .map(async ({ inputData, getInitData }) => {
    const initQuestion = getInitData<{question: string}>()
    return {question: initQuestion.question, ...inputData}
  }
//     ({
//     question: getInitData().question,
//     ...inputData,
//   })
)
  .then(judgeStep)
  .commit();

// --------------------------------------------------
// 6. Execute
// --------------------------------------------------

async function main() {
  const run = await councilWorkflow.createRun();

  const result = await run.start({
    inputData: {
      question: `
        We are building a multi-tenant SaaS application.

        Should we use PostgreSQL or MongoDB as our primary
        database?

        Consider transactional requirements, relational data,
        scaling, operational complexity and cost.

        Assume a small engineering team with limited infrastructure
        budget that expects to grow over time.
      `,
    },
  });

  console.log("\n========== COUNCIL RECOMMENDATION ==========\n");

  console.log(result.status);
  if (result.status === "success") {
    console.dir(result.result, { depth: null });
  }
}

main().catch(console.error);
