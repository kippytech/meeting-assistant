import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const model = "groq/openai/gpt-oss-120b";

// --------------------------------------------------
// 1. Agents
// --------------------------------------------------

const databaseArchitect = new Agent({
  id: "database-architect",
  name: "Database Architect",
  instructions: `
    You are an experienced database architect.

    Focus on:
    - Relational modelling
    - Constraints and relationships
    - Transactions and consistency
    - Query patterns

    Be analytical. Challenge unsupported assumptions.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 10 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

const scalabilitySpecialist = new Agent({
  id: "scalability-specialist",
  name: "Scalability Specialist",
  instructions: `
    You are a database scalability specialist.

    Focus on:
    - Read/write performance
    - Horizontal and vertical scaling
    - Concurrency
    - Scaling complexity

    Be analytical. Challenge unsupported assumptions.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 10 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

const operationsSpecialist = new Agent({
  id: "operations-specialist",
  name: "Database Operations Specialist",
  instructions: `
    You are a database operations specialist.

    Focus on:
    - Infrastructure costs
    - Backups and recovery
    - Monitoring and maintenance
    - Operational complexity

    Be analytical. Challenge unsupported assumptions.

    Be extremely concise. Return only essential findings in bullet points.
    Maximum 10 words. Avoid explanations, repetition, introductions, and conclusions.
  `,
  model,
});

const judge = new Agent({
  id: "deliberation-judge",
  name: "Deliberation Judge",
  instructions: `
    You are the final judge of a multi-agent deliberation.

    Evaluate the original assessments, critiques and revised positions.

    Identify:
    - Strongest arguments
    - Weakest assumptions
    - Areas of agreement
    - Remaining disagreements
    - Trade-offs

    Do not simply count votes.
    Evaluate the reasoning and produce a balanced recommendation.

    Be extremely concise.
  `,
  model,
});

// --------------------------------------------------
// 2. Shared schemas
// --------------------------------------------------

const questionSchema = z.object({
  question: z.string(),
});

const analysisSchema = z.object({
  analysis: z.string(),
});

const critiqueSchema = z.object({
  critique: z.string(),
});

const deliberationContextSchema = z.object({
  question: z.string(),

  "database-architect": analysisSchema,
  "scalability-specialist": analysisSchema,
  "operations-specialist": analysisSchema,
});

const critiqueContextSchema = z.object({
  question: z.string(),

  "database-architect": analysisSchema,
  "scalability-specialist": analysisSchema,
  "operations-specialist": analysisSchema,

  "architect-critique": critiqueSchema,
  "scalability-critique": critiqueSchema,
  "operations-critique": critiqueSchema,
});

const revisedContextSchema = z.object({
  question: z.string(),

  "database-architect": analysisSchema,
  "scalability-specialist": analysisSchema,
  "operations-specialist": analysisSchema,

  "architect-critique": critiqueSchema,
  "scalability-critique": critiqueSchema,
  "operations-critique": critiqueSchema,
});

// --------------------------------------------------
// 3. Round 1: Independent assessments
// --------------------------------------------------

const architectInitial = createStep({
  id: "database-architect",
  inputSchema: questionSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await databaseArchitect.generate(`
      Independently evaluate this database decision:

      ${inputData.question}

      Provide your initial position and reasoning.
    `);

    return { analysis: result.text };
  },
});

const scalabilityInitial = createStep({
  id: "scalability-specialist",
  inputSchema: questionSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await scalabilitySpecialist.generate(`
      Independently evaluate this database decision:

      ${inputData.question}

      Provide your initial position and reasoning.
    `);

    return { analysis: result.text };
  },
});

const operationsInitial = createStep({
  id: "operations-specialist",
  inputSchema: questionSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await operationsSpecialist.generate(`
      Independently evaluate this database decision:

      ${inputData.question}

      Provide your initial position and reasoning.
    `);

    return { analysis: result.text };
  },
});

// --------------------------------------------------
// 4. Round 2: Critique
// --------------------------------------------------

const architectCritique = createStep({
  id: "architect-critique",
  inputSchema: deliberationContextSchema,
  outputSchema: critiqueSchema,
  execute: async ({ inputData }) => {
    const result = await databaseArchitect.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["database-architect"].analysis}

      SCALABILITY SPECIALIST:
      ${inputData["scalability-specialist"].analysis}

      OPERATIONS SPECIALIST:
      ${inputData["operations-specialist"].analysis}

      Critically evaluate the other specialists' arguments.

      Identify:
      - Unsupported assumptions
      - Incorrect claims
      - Overlooked trade-offs
      - Arguments worth accepting

      Do not agree merely to be agreeable.
    `);

    return { critique: result.text };
  },
});

const scalabilityCritique = createStep({
  id: "scalability-critique",
  inputSchema: deliberationContextSchema,
  outputSchema: critiqueSchema,
  execute: async ({ inputData }) => {
    const result = await scalabilitySpecialist.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["scalability-specialist"].analysis}

      DATABASE ARCHITECT:
      ${inputData["database-architect"].analysis}

      OPERATIONS SPECIALIST:
      ${inputData["operations-specialist"].analysis}

      Critically evaluate the other specialists' arguments.

      Identify unsupported assumptions, incorrect claims,
      overlooked trade-offs and arguments worth accepting.
      Do not agree merely to be agreeable.
    `);

    return { critique: result.text };
  },
});

const operationsCritique = createStep({
  id: "operations-critique",
  inputSchema: deliberationContextSchema,
  outputSchema: critiqueSchema,
  execute: async ({ inputData }) => {
    const result = await operationsSpecialist.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["operations-specialist"].analysis}

      DATABASE ARCHITECT:
      ${inputData["database-architect"].analysis}

      SCALABILITY SPECIALIST:
      ${inputData["scalability-specialist"].analysis}

      Critically evaluate the other specialists' arguments.

      Identify unsupported assumptions, incorrect claims,
      overlooked trade-offs and arguments worth accepting.
      Do not agree merely to be agreeable.
    `);

    return { critique: result.text };
  },
});

// --------------------------------------------------
// 5. Round 3: Revision
// --------------------------------------------------

const architectRevision = createStep({
  id: "architect-revision",
  inputSchema: critiqueContextSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await databaseArchitect.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["database-architect"].analysis}

      CRITIQUES:
      ${inputData["architect-critique"].critique}
      ${inputData["scalability-critique"].critique}
      ${inputData["operations-critique"].critique}

      Reconsider your initial position.

      Explain which criticisms you accept or reject,
      what you changed, and your final position.
    `);

    return { analysis: result.text };
  },
});

const scalabilityRevision = createStep({
  id: "scalability-revision",
  inputSchema: critiqueContextSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await scalabilitySpecialist.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["scalability-specialist"].analysis}

      CRITIQUES:
      ${inputData["architect-critique"].critique}
      ${inputData["scalability-critique"].critique}
      ${inputData["operations-critique"].critique}

      Reconsider your initial position.

      Explain which criticisms you accept or reject,
      what you changed, and your final position.
    `);

    return { analysis: result.text };
  },
});

const operationsRevision = createStep({
  id: "operations-revision",
  inputSchema: critiqueContextSchema,
  outputSchema: analysisSchema,
  execute: async ({ inputData }) => {
    const result = await operationsSpecialist.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      YOUR INITIAL ASSESSMENT:
      ${inputData["operations-specialist"].analysis}

      CRITIQUES:
      ${inputData["architect-critique"].critique}
      ${inputData["scalability-critique"].critique}
      ${inputData["operations-critique"].critique}

      Reconsider your initial position.

      Explain which criticisms you accept or reject,
      what you changed, and your final position.
    `);

    return { analysis: result.text };
  },
});

// --------------------------------------------------
// 6. Final judge
// --------------------------------------------------

const finalJudge = createStep({
  id: "final-judge",
  inputSchema: revisedContextSchema,
  outputSchema: z.object({
    recommendation: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await judge.generate(`
      ORIGINAL QUESTION:
      ${inputData.question}

      INITIAL ASSESSMENTS:
      Architect: ${inputData["database-architect"].analysis}

      Scalability: ${inputData["scalability-specialist"].analysis}

      Operations: ${inputData["operations-specialist"].analysis}

      CRITIQUES:
      Architect: ${inputData["architect-critique"].critique}

      Scalability: ${inputData["scalability-critique"].critique}

      Operations: ${inputData["operations-critique"].critique}

      REVISED POSITIONS:
      Architect: ${inputData["database-architect"].analysis}

      Scalability: ${inputData["scalability-specialist"].analysis}

      Operations: ${inputData["operations-specialist"].analysis}

      Produce the final recommendation.
    `);

    return { recommendation: result.text };
  },
});

// --------------------------------------------------
// 7. Compose the deliberation workflow
// --------------------------------------------------

const deliberationWorkflow = createWorkflow({
  id: "database-deliberation",
  inputSchema: questionSchema,
  outputSchema: z.object({
    recommendation: z.string(),
  }),
})
  // Round 1
  .parallel([
    architectInitial,
    scalabilityInitial,
    operationsInitial,
  ])

  // Combine initial assessments.
  .map(async ({ inputData, getInitData }) => {
    const initQuestion = getInitData<{question: string}>()
    return {question: initQuestion.question, ...inputData}
  })

  // Round 2
  .parallel([
    architectCritique,
    scalabilityCritique,
    operationsCritique,
  ])

  // Combine initial assessments and critiques.
  .map(async ({ inputData, getInitData, getStepResult }) => ({
    question: getInitData<{question: string}>().question,

    "database-architect":
      getStepResult("database-architect"),

    "scalability-specialist":
      getStepResult("scalability-specialist"),

    "operations-specialist":
      getStepResult("operations-specialist"),

    ...inputData,
  }))

  // Round 3
  .parallel([
    architectRevision,
    scalabilityRevision,
    operationsRevision,
  ])

  // Combine revised positions with earlier deliberation.
  .map(async ({ inputData, getInitData, getStepResult }) => ({
    question: getInitData<{question: string}>().question,

    "database-architect":
      getStepResult("architect-revision"),

    "scalability-specialist":
      getStepResult("scalability-revision"),

    "operations-specialist":
      getStepResult("operations-revision"),

    "architect-critique":
      getStepResult("architect-critique"),

    "scalability-critique":
      getStepResult("scalability-critique"),

    "operations-critique":
      getStepResult("operations-critique"),
  }))

  .then(finalJudge)
  .commit();

// --------------------------------------------------
// 8. Run
// --------------------------------------------------

async function main() {
  const run = await deliberationWorkflow.createRun();

  const result = await run.start({
    inputData: {
      question: `
        We are building a multi-tenant SaaS application.

        Should PostgreSQL or MongoDB be our primary database?

        Consider transactional requirements, relational data,
        scaling, operational complexity and cost.

        Assume a small engineering team with limited infrastructure
        budget that expects to grow over time.
      `,
    },
  });

  console.log("\n========== DELIBERATION RESULT ==========\n");
  console.log("Status:", result.status);
  if (result.status === "success") {
    console.dir(result.result, { depth: null });
  }
}

main().catch(console.error);
