import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { AgentController } from "@mastra/core/agent-controller";
import { LibSQLStore } from "@mastra/libsql";
import { z } from "zod";

const agent = new Agent({
  id: "project-assistant",
  name: "Project Assistant",
  instructions: "Help users plan and implement software projects.",
  model: "groq/openai/gpt-oss-120b",
});

const controller = new AgentController({
  id: "project-controller",
  agent,

  storage: new LibSQLStore({
    id: "controller-storage",
    url: "file:./agent-controller.db",
  }),

  modes: [
    {
      id: "plan",
      name: "Plan",
      metadata: { default: true },
      instructions:
        "Analyze requests and propose implementation plans. Do not implement anything.",
    },
    {
      id: "build",
      name: "Build",
      instructions:
        "Implement the approved plan. Explain your implementation decisions.",
    },
  ],

  stateSchema: z.object({
    activeProject: z.string().nullable(),
    yolo: z.boolean(),
  }),

  initialState: {
    activeProject: null,
    yolo: false,
  },
});

async function main() {
  await controller.init();

  const session = await controller.createSession({
    id: "developer-session-plan-test2",
    resourceId: "developer-123",
    //threadId: "c50a0ba5-cafb-4d46-8f03-500321626353"
    threadId: crypto.randomUUID(),
  });

  await session.permissions.setForTool({
    toolName: "ask_user",
    policy: "allow",
  });

  console.dir({
    rules: session.permissions.getRules(),
    effectivePolicy: session.resolveToolApproval("ask_user"),
    yolo: session.state.get().yolo,
    grants: session.getGrants(),
  }, { depth: null });

  const unsubscribe = session.subscribe((event) => {
    console.log("[SESSION EVENT]", event.type);

    if (event.type === "display_state_changed") {
      console.log("Display state updated");
    }

    if (event.type === "tool_approval_required") {
        console.dir(event, { depth: null });

        void session.respondToToolApproval({
            toolCallId: event.toolCallId,
            decision: "approve",
        });

        // session.respondToToolSuspension({
        //     toolCallId: event.toolCallId,
        //     resumeData: ["Fastify", "PostgreSQL"],
        // });
    }

    if (
            event.type === "tool_suspended" &&
            event.toolName === "ask_user"
        ) {
            console.dir(event.suspendPayload, { depth: null });

            // Later, after collecting the user's answer:
            // await session.respondToToolSuspension({
            //   toolCallId: event.toolCallId,
            //   resumeData: "Fastify",
            // });
        }
  });

  console.log("Session:", session.identity.getId());
  console.log("Thread:", session.thread.getId());
  console.log("Mode:", session.mode.get());

  await session.state.set({
    activeProject: "drscribe",
  });

  console.log("State:", session.state.get());

  console.log("\n--- PLAN MODE ---");

  await session.sendMessage({
    content: "Plan a TypeScript REST API for managing projects.",
  });

  console.log("\n--- SWITCH TO BUILD ---");

  await session.mode.switch({
    modeId: "build",
  });

  console.log("Current mode:", session.mode.get());

  await session.sendMessage({
    content: "Implement the first part of the plan.",
  });

  unsubscribe();
}

main().catch(console.error);
