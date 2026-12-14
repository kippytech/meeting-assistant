import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { createCodeMode, createTool } from "@mastra/core/tools";
import { QuickJsCodeModeTransport } from "@mastra/quickjs";
import { z } from "zod";

// --------------------------------------------------
// 1. Mock application data
// --------------------------------------------------

const orders = [
  { id: "O1", customerId: "C1", total: 500 },
  { id: "O2", customerId: "C2", total: 1200 },
  { id: "O3", customerId: "C1", total: 800 },
  { id: "O4", customerId: "C3", total: 300 },
  { id: "O5", customerId: "C2", total: 400 },
  { id: "O6", customerId: "C3", total: 700 },
  { id: "O7", customerId: "C1", total: 200 },
];

const customers = [
  { id: "C1", name: "Alice", region: "Nairobi" },
  { id: "C2", name: "Brian", region: "Mombasa" },
  { id: "C3", name: "Carol", region: "Kisumu" },
];

// --------------------------------------------------
// 2. Define focused tools
// --------------------------------------------------

const getOrders = createTool({
  id: "getOrders",
  description: "Retrieve all customer orders.",
  inputSchema: z.object({}),
  execute: async () => ({
    orders,
  }),
});

const getCustomer = createTool({
  id: "getCustomer",
  description: "Retrieve a customer profile by ID.",
  inputSchema: z.object({
    customerId: z.string(),
  }),
  execute: async ({ customerId }) => {
    const customer = customers.find(
      (item) => item.id === customerId,
    );

    if (!customer) {
      throw new Error("Customer not found");
    }

    return customer;
  },
});

// --------------------------------------------------
// 3. Create Code Mode
// --------------------------------------------------

const codeMode = createCodeMode(
  {
    tools: {
      getOrders,
      getCustomer,
    },

    timeout: 30_000,
    // maxCalls: 20,
    // maxConcurrentCalls: 5,
    // maxResultBytes: 256_000,
    // maxLogLines: 100,
    // maxLogBytes: 32_000,
  },

  new QuickJsCodeModeTransport({
    memoryLimitMb: 128,
  }),
);

// --------------------------------------------------
// 4. Register the agent
// --------------------------------------------------

const model = "groq/openai/gpt-oss-120b";

const agent = new Agent({
  id: "code-mode-analytics-agent",
  name: "Code Mode Analytics Agent",

  instructions: [
    `
    You are an e-commerce analytics assistant.

    Analyze customer orders using the provided tools.

    Use generated code to orchestrate multiple tool calls,
    perform calculations and aggregate results.

    Never invent customer information.
    Explain your findings clearly.
    `,

    codeMode.instructions,
  ],

  model,

  tools: {
    execute_typescript: codeMode.tool,
  },
});

// --------------------------------------------------
// 5. Execute
// --------------------------------------------------

async function main() {
  const response = await agent.generate(`
    Identify the top two customers by total spending.

    For each customer:
    - Calculate their total spending.
    - Retrieve their customer profile.
    - Include their name and region.

    Sort the results by spending, highest first.

    Show the total spending across all customers.
  `);

  console.log("\nCode Mode Instructions:", codeMode.instructions);

  console.log("\nAgent response:\n");
  console.log(response.text);

  console.log("\nFinish reason:");
    console.log(response.finishReason);

    // console.log("\nToken usage:");
    // console.dir(response.usage, { depth: null });

    console.log("\nTool results:");
    console.dir(response.toolResults, { depth: null });

    // console.log("\nExecution steps:");
    // console.dir(response.steps, { depth: null });
}

main().catch(console.error);
