import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import {
  Knowledge,
  knowledgeMemoryScopes,
} from "@mastra/core/knowledge";
import { LibSQLStore } from "@mastra/libsql";
import { kn } from "zod/locales";

const storage = new LibSQLStore({
  id: "knowledge-storage",
  url: "file:./knowledge.db",
});

const knowledge = new Knowledge({
  id: "company-knowledge",
  storage,

  scopes: {
    ...knowledgeMemoryScopes(),
  },
  // scopes: {
  //   ...knowledgeMemoryScopes(),
  //   "org:$orgId": {
  //     description: "Organization knowledge",
  //     access: [
  //       { principal: "self", role: "viewer" },
  //     ],
  //     pinnedContext: [
  //       "company/policies/refund-policy" ,
  //     ],
  //   },
  // },

  //tools: true,
});

// Separate tool groups
const writeTools = knowledge.createTools({
  read: false,
  write: true,
});

const readTools = knowledge.createTools({
  read: true,
  write: false,
});

// Only expose the tools needed by each stage
const writer = new Agent({
  id: "knowledge-writer",
  name: "Knowledge Writer",
  instructions: knowledge.getInstructions({
    read: false,
    write: true,
  }),
  model: "groq/qwen/qwen3.8-27b",
  tools: {
    knowledge_page: writeTools.knowledge_page,
  },
});

const reader = new Agent({
  id: "knowledge-reader",
  name: "Knowledge Reader",
  instructions: knowledge.getInstructions({
    read: true,
    write: false,
  }),
  model: "groq/qwen/qwen3.8-27b",
  tools: {
    knowledge_search: readTools.knowledge_search,
    knowledge_read: readTools.knowledge_read,
  },
});

// const tools = knowledge.createTools();

// for (const [name, tool] of Object.entries(tools)) {
//   const schema = await (tool.inputSchema as any)
//     ["~standard"]
//     .jsonSchema.input({ target: "draft-07" });

//   console.log(`\n--- ${name} ---`);
//   console.log("Strict:", tool.strict);
//   console.log(JSON.stringify(schema, null, 2));
// }

const page = await knowledge.upsertPage({
  scope: "org:acme",
  name: "Refund Policy",
  description: "Company refund policy",
  path: "company/policies/refund-policy",
  body: `
# Refund Policy

- Refunds are available within 30 days.
- Exceptional circumstances require manager approval.
`,
});

// console.dir(page, { depth: 4 });

const agent = new Agent({
  id: "knowledge-assistant",
  name: "Knowledge Assistant",
  instructions: `
    You are a company knowledge assistant.

    You can search, read and update the company's knowledge.

    When calling knowledge_search, ALWAYS provide:
    scope: ["org:acme"]

    Search existing knowledge before creating a new page.
    Prefer adding facts to existing pages where appropriate.

    Never invent company policies.
  `,
  //model: "groq/openai/gpt-oss-120b",
  model: "groq/qwen/qwen3.8-27b",
  knowledge,
});

async function main() {
  const scopes = ["org:acme"];

  console.log("\n--- Writing knowledge ---");

//   const writeResult = await agent.generate(
//     `Save this company policy:

//     Refund policy:
//     Customers can request refunds within 30 days.
//     Refunds involving exceptional circumstances require
//     manager approval.

//     Organize it as a reusable company knowledge page.`,
//     { scopes },
//   );

    // const writeResult = await writer.generate(
    // `Create a company policy page containing:
    // Refunds are available within 30 days.
    // Exceptional circumstances require manager approval.`,
    // { scopes },
    // );

    // console.log("Write Result:", writeResult.text);
    //console.dir(writeResult, { depth: 6 });

    //editing  knowledge page
    const store = await knowledge.getStorage();

    const [scope] = await store.getScopesByAddress(["org:acme"]);

    if (!scope) {
      throw new Error("Scope org:acme not found");
    }

    const page = await store.getPageByPath({
      scopeId: scope.id,
      path: ["company", "policies", "refund-policy"],
      read: "all",
    });

    if (!page) {
      throw new Error("Refund Policy page not found");
    }
    

    // // Preserve the existing body and append the experimental clarification.
    // const result = await knowledge.upsertPage({
    //   scope: "org:acme",
    //   path: "company/policies/refund-policy",
    //   name: page.name,
    //   description: page.description,
    //   body: `${page.body}\n\n## Experimental clarification\n\nDamaged-item refund requests are being reviewed for a possible extended window.`,
    //   author: "experiment:knowledge-evolution",
    // });

    // console.log("Page update:", result.status);
    // console.log("New version:", result.page.version);

    // const supportNote = await knowledge.addNote({
    //   scope: "org:acme",
    //   path: "company/policies/refund-policy",
    //   text: "Support team observation: customers with damaged items have occasionally requested refunds after the standard 30-day window. This is an observation, not an approved policy exception.",
    //   when: new Date("2026-12-07"),
    //   author: "support-team",
    // });

    // console.log("Support note:", supportNote);

    // const financeNote = await knowledge.addNote({
    //   scope: "org:acme",
    //   path: "company/policies/refund-policy",
    //   text: "Finance team position: the refund window is 45 days, not 30 days.",
    //   when: new Date("2026-12-07"),
    //   author: "finance-team",
    // });

    // console.log("Finance note:", financeNote);

    console.log("\n--- Reading knowledge ---");

    // const readResult = await reader.generate(
    //     "What is our refund window, and which cases require manager approval?",
    //     { scopes },
    // );

    const readResult = await reader.generate(
      `Read the Refund Policy page and all its notes.

      Explain:
      1. What the curated page says.
      2. What each note says, including author and date.
      3. Where the information conflicts.
      4. Whether Knowledge establishes which position is authoritative.

      Do not resolve contradictions by guessing.`,
      {
        scopes  //: ["org:acme"],
      },
    );

  console.log("Read Result:", readResult.text);
  //console.dir(readResult, { depth: 6 });
}

main().catch(console.error);


// import "dotenv/config";
// import { Agent } from "@mastra/core/agent";
// import { createTool } from "@mastra/core/tools";
// import { z } from "zod";

// const optionalProbe = createTool({
//   id: "optional_probe",
//   description: "A diagnostic tool for testing optional arguments.",
//   inputSchema: z.object({
//     required: z.string(),
//     optional: z.string().optional(),
//   }),
//   execute: async ({ required, optional }) => {
//     console.log("Received arguments:", { required, optional });
//     return { success: true };
//   },
// });

// const agent = new Agent({
//   id: "optional-probe-agent",
//   name: "Optional Probe",
//   instructions: "Use the optional_probe tool when requested.",
//   //model: "groq/openai/gpt-oss-120b",
//   model: "groq/qwen/qwen3.8-27b",
//   tools: { optional_probe: optionalProbe },
// });

// async function main() {
//   const result = await agent.generate(
//     "Call optional_probe with required set to 'hello'. Do not provide optional."
//   );

//   console.log(result.text);
// }

// main().catch(console.error);