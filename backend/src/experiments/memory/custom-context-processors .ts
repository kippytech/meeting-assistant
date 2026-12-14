import { Memory } from "@mastra/memory";
import { memoryStore } from "../../config/memory.js";
import { Agent } from "@mastra/core/agent";
import type {
    ProcessInputArgs,
  ProcessLLMRequestArgs,
  Processor,
} from "@mastra/core/processors";

const memory = new Memory({
    storage: memoryStore,
})

const agent = new Agent({
  id: "memory-processors-agent",
  name: "Memory Processors Agent",
  model: "groq/openai/gpt-oss-120b",
  instructions: '',
  memory: memory,
})

export class OrganizationContextProcessor implements Processor {
  readonly id = "organization-context";

  async processInput({
    messages,
    systemMessages,
    requestContext,
  }: ProcessInputArgs) {
    const organizationId = requestContext?.get("organizationId");

    if (typeof organizationId !== "string") {
      return { messages, systemMessages };
    }

    // Application-specific database lookup.
    //const policies = await loadOrganizationPolicies(organizationId);
    const policies = organizationId;

    if (!policies) {
      return { messages, systemMessages };
    }

    return {
      messages,
      systemMessages: [
        ...systemMessages,
        {
          role: "system" as const,
          content: `
            Organization scheduling policies:

            ${policies}
          `,
        },
      ],
    };
  }
}

class CustomPromptProcessor implements Processor {
  readonly id = "custom-prompt";

  async processLLMRequest({ prompt, model }: ProcessLLMRequestArgs) {
    // Inspect or transform the provider-facing prompt.

    return {
      prompt,
    };
  }
}

agent.generate('',
    {
        context: [ //inject information for one request
            {
                role: "user",
                content: "The selected calendar is work-calendar.",
            },
            {
                role: "user",
                content: "The selected meeting ID is meeting-123.",
            },
        ],

        //customize the assembled memory context
        inputProcessors: [
        new OrganizationContextProcessor(),
    ],
    }
)
