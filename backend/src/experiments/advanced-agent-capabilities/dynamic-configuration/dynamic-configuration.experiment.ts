import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { RequestContext } from "@mastra/core/request-context";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

// --------------------------------------------------
// 1. Define tools
// --------------------------------------------------

const searchRecords = createTool({
  id: "search-records",
  description: "Search general organizational records.",
  inputSchema: z.object({
    query: z.string(),
  }),
  execute: async ({ query }) => {
    return {
      query,
      records: ["Record A", "Record B"],
    };
  },
});

const generateReports = createTool({
  id: "generate-reports",
  description: "Generate an enterprise usage report.",
  inputSchema: z.object({
    reportType: z.string(),
  }),
  execute: async ({ reportType }) => {
    return {
      reportType,
      totalRequests: 12500,
      activeUsers: 340,
    };
  },
});

// --------------------------------------------------
// 2. Resolve model identifiers from environment
// --------------------------------------------------

function getModel(tier: string): string {
  const variable =
    tier === "enterprise"
      ? "MASTRA_PREMIUM_MODEL"
      : "MASTRA_STANDARD_MODEL";

  const model = process.env[variable];

  if (!model) {
    throw new Error(`Missing environment variable: ${variable}`);
  }

  return model;
}

// --------------------------------------------------
// 3. Define a dynamically configured agent
// --------------------------------------------------

const agent = new Agent({
  id: "dynamic-configuration-agent",
  name: "Dynamic Configuration Agent",

  requestContextSchema: z.object({
    "user-tier": z.enum([
      "free",
      "pro",
      "enterprise",
    ]),
    "tenant-name": z.string(),
    "can-view-usage": z.boolean(),
  }),

  model: ({ requestContext }) => {
    const tier = requestContext.get("user-tier");

    return getModel(tier);
  },

  instructions: ({ requestContext }) => {
    const tier = requestContext.get("user-tier");
    const tenant = requestContext.get("tenant-name");

    return `
      You are an assistant for ${tenant}.

      Subscription tier: ${tier}.

      Use available tools when appropriate.
      Never claim access to information you cannot retrieve.
      Explain when a requested capability is unavailable.
    `;
  },

  tools: ({ requestContext }) => {
    const canViewUsage =
      requestContext.get("can-view-usage");

    const availableTools = {
      searchRecords,
    };

    if (canViewUsage) {
      return {
        ...availableTools,
        generateReports,
      };
    }

    return availableTools;
  },
});

// --------------------------------------------------
// 4. Execute with different request contexts
// --------------------------------------------------

async function runForUser(
  tier: "free" | "pro" | "enterprise",
  canViewUsage: boolean,
) {
  const requestContext = new RequestContext();

  // In production, these values must come from
  // authenticated server-side application logic.
  requestContext.set("user-tier", tier);
  requestContext.set("tenant-name", "Acme Healthcare");
  requestContext.set("can-view-usage", canViewUsage);

  console.log(`\nExecuting for ${tier} user`);

  const response = await agent.generate(
    "Search the organizational records and if possible, generate an enterprise usage report. The enterprise report is not necessarily related to the retrieved records. dont invent any information.",
    {
      requestContext,
    },
  );

  console.log(response.text);
  console.log("Tools called:", response.toolCalls);
}

// --------------------------------------------------
// 5. Compare executions
// --------------------------------------------------

async function main() {
  await runForUser("free", false);

  await runForUser("enterprise", true);
}

main().catch(console.error);
