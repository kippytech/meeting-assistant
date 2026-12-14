import { Mastra } from "@mastra/core";
//import { supervisor } from "../experiments/agents/multi-agent-hitl.experiment.js";
import { meetingApprovalWorkflow } from "../experiments/workflows/meeting-approval.workflow.js";
import { memoryStore } from "./memory.js";
import { MastraStorageExporter, Observability } from "@mastra/observability";
import { MastraCompositeStore } from "@mastra/core/storage";
import { DuckDBStore } from "@mastra/duckdb";
import { durableResearcher, supervisor } from "../experiments/agents/agents.js";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { toolAuthorizationAgent } from "../experiments/processors/tool-authorization.agent.js";
import { ragAgent } from "../experiments/evals/dataset-based-evaluation.experiment.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const observabilityDbPath = resolve(__dirname, "mastra.duckdb");

export const storage = new MastraCompositeStore({
  id: "calendar-assistant-storage",

  default: memoryStore,

  domains: {
    observability: await new DuckDBStore({
      path: observabilityDbPath,
    }).getStore("observability"),
  },
});

export const mastra = new Mastra({
  agents: {
    supervisor: supervisor,
    toolAuthorizationAgent,
    ragAgent,
    researcher: durableResearcher
  },

  workflows: {
    meetingApprovalWorkflow
  },

  //storage: memoryStore,
  storage: storage,

  backgroundTasks: {
    enabled: true,
    globalConcurrency: 10,
    perAgentConcurrency: 5,
    backpressure: "queue", 
    defaultTimeoutMs: 300_000, 
    waitTimeoutMs: 60000
  },

  observability: new Observability({
    configs: {
        default: {
        serviceName: "calendar-assistant",
        exporters: [new MastraStorageExporter()],
        },
    },
  }),

  recovery: {
    workflows: 'auto', 
    workflowConcurrency: 5, 
    workflowGraceMs: 2000, 
    workflowScanIntervalMs: 60000, 
    durableAgents: 'auto',
  }

  // server: {
  //   apiRoutes: [
  //     chatRoute({  //for ai sdk in frontend
  //       path: "/chat",
  //       agent: "calendarSupervisor",
  //       resumable: true,
  //     }),
  //   ],
  // }

//   logger: new PinoLogger({ name: 'MyApp' }),
});
