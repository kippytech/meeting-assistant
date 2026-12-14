
import type {
  Processor,
  ProcessInputArgs,
} from "@mastra/core/processors";
import type { MastraDBMessage } from "@mastra/core/memory";
import { z } from "zod";
import { ToolCallFilter } from "@mastra/core/processors";
import { mastra } from "../../config/mastra.js";

const userInputSchema = z.string().trim().min(1).max(2_000);

function getMessageText(message: MastraDBMessage): string {
  const parts = message.content.parts ?? [];
  
  const text = parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join(""); //Concatenate the strings without adding a separator

  if (text) return text;

  //This fallback accommodates messages represented using the legacy/plain content field rather than the parts array.
  return typeof message.content.content === "string"
    ? message.content.content
    : "";
}

class ValidateUserInput implements Processor {
  readonly id = "validate-user-input";

  processInput({ messages, abort }: ProcessInputArgs) {
    for (const message of messages) {
      if (message.role !== "user") continue;

      const result = userInputSchema.safeParse(
        getMessageText(message),
      );

      if (!result.success) {
        abort(
          "User input must contain 1–2000 characters.", {metadata: "validation failure", retry: true}
        );
      }
    }

    return messages;
  }
}


class NormalizeUserInput implements Processor {
  readonly id = "normalize-user-input";

  processInput({ messages }: ProcessInputArgs) {
    console.log(
        "[NORMALIZER] Before:",
        messages.map(getMessageText),
    );
    
    //return messages.map((message) => {
    const transformedMessages = messages.map((message) => {
      if (message.role !== "user") return message;

      return {
        ...message,
        content: {
          ...message.content,
          parts: message.content.parts?.map((part) =>
            part.type === "text"
              ? {
                  ...part,
                  text: part.text
                    .normalize("NFC")
                    .replace(/\s+/g, " ")
                    .trim(),
                }
              : part,
          ),
        },
      };
    });

    console.log("[NORMALIZER] Before:", messages.map(getMessageText));
    console.log("[NORMALIZER] After:", transformedMessages.map(getMessageText));

    return transformedMessages;
  }
}


async function main() {
  const supervisor = mastra.getAgent("supervisor");

  //const processors: Processor[]
  const processors = [
    new ValidateUserInput(),
    new NormalizeUserInput(),
    new ToolCallFilter({
      filterAfterToolSteps: 2,
    }),
  ];

  const prompts = [
    "   Schedule   a meeting with Alice   tomorrow at 10 AM.   ",
    "   ",
    "x".repeat(2_001),
  ];

  try {
    for (const prompt of prompts) {
      console.log("\nInput:", prompt.slice(0, 100));

      try {
        const result = await supervisor.generate(prompt, {
          inputProcessors: processors,
        });

        //console.log("Response:", result.text);
        console.dir({
            text: result.text,
            finishReason: result.finishReason,
            tripwire: result.tripwire,
            steps: result.steps?.map((step) => ({
                text: step.text,
                finishReason: step.finishReason,
                toolCalls: step.toolCalls,
                toolResults: step.toolResults,
            })),
        }, { depth: 6 });
      } catch (error) {
        console.error(
          "Execution rejected:",
          error instanceof Error ? error.message : error,
        );
      }
    }
  } finally {
    await mastra.shutdown();
  }
}

main().catch(console.error);
