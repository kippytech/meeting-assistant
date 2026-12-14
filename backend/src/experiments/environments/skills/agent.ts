import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { workspace } from "./workspace.js";
import { SkillSearchProcessor, SkillsProcessor } from "@mastra/core/processors";

export const skillsAgent = new Agent({
  id: "skills-experiment",
  name: "Skills Experiment",

  instructions: `
    You are a technical engineering assistant.

    Use available skills when their specialized
    instructions are relevant to the task.

    Do not load unrelated skills.

    VERY IMPORTANT: Do not skip searching relevant skills merely because you believe
    you already know how to solve the task.
  `,

  model: "groq/qwen/qwen3.8-27b", //"groq/openai/gpt-oss-120b",
  workspace,

//   inputProcessors: [
//     // new SkillsProcessor({
//     //   injectCatalog: false,
//     // }),
//     new SkillSearchProcessor({
//       workspace,
//       search: {
//         topK: 5,
//         minScore: 0,
//       },
//       ttl: 3_600_000,
//     })
//   ],
});




// const results = await workspace.search(
//   "Why is PostgreSQL choosing a sequential scan?",
//   {
//     mode: "hybrid",
//     topK: 5,
//     vectorWeight: 0.5,
//   },
// );