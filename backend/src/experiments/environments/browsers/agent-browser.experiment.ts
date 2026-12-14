import "dotenv/config";
import { Agent } from "@mastra/core/agent";
import { AgentBrowser } from "@mastra/agent-browser";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import type {
  Processor,
  ProcessInputStepArgs,
  ProcessInputStepResult,
} from "@mastra/core/processors";

class InspectToolsProcessor implements Processor {
  readonly id = "inspect-tools";

  processInputStep({
    stepNumber,
    tools,
  }: ProcessInputStepArgs): ProcessInputStepResult {
    console.log(`\n========== MODEL REQUEST: STEP ${stepNumber} ==========`);

    console.log("Tool names:", Object.keys(tools ?? {}));

    console.log("\nResolved tool definitions:");
    console.dir(tools, {
      depth: 8,
      colors: true,
    });

    return {};
  }
}

const browser = new AgentBrowser({
  headless: false,
  viewport: {
    width: 1280,
    height: 720,
  },
});

export const browserAgent = new Agent({
  id: "browser-agent",
  name: "Browser Agent",
  instructions: `
    You are a browser automation assistant.
    Use the browser tools available to you when interacting with websites.
    Do not use browser_evaluate.
  `,
  model: "groq/openai/gpt-oss-120b", //"groq/qwen/qwen3.8-27b"
  browser,
  //inputProcessors: [new InspectToolsProcessor()],
});

// async function main() {
//   const tools = browser.getTools();

//   const goto = tools.browser_goto.execute;
//   const snapshotTool = tools.browser_snapshot.execute;
//   const close = tools.browser_close.execute;
//   const screenshotTool = tools.browser_screenshot.execute;

//   if (!goto || !snapshotTool || !close || !screenshotTool) {
//     throw new Error("One or more browser tools have no execute function");
//   }

//   await goto({ url: "https://example.com" }, {} as any);

//   //const snapshot = await snapshotTool({}, {} as any);
//   const snapshot = await snapshotTool(
//     {
//       interactiveOnly: false,
//       maxDepth: 10,
//     },
//     {} as any,
//   );

//   console.dir(snapshot, { depth: 10 });

//   const screenshot = await screenshotTool(
//     {
//       //path: "screenshot.png",
//     },
//     {} as any,
//   );

//   console.dir(screenshot, { depth: 3 });

//   // Adapt to the returned result's actual shape.
//   if ("base64" in screenshot && typeof screenshot.base64 === "string") {
//     const outputPath = path.resolve(process.cwd(), "screenshot.png");

//     await writeFile(outputPath, Buffer.from(screenshot.base64, "base64"));

//     console.log("Screenshot saved:", outputPath);
//   }

//   //await close({}, {} as any);
// }

async function main() {
  // const response = await browserAgent.generate(
  //   "Open example.com then scroll down and click the available link to the next page. Take a screenshot of that page. Then go back to the original example.com page",
  // );
  // const response = await browserAgent.generate(
  //   "Navigate to https://the-internet.herokuapp.com/login. Then describe the form fields, their accessible names, the buttons and links. Do not interact with the page.",
  // );
  const response = await browserAgent.generate(
    `Navigate to https://the-internet.herokuapp.com/login.
    
    Your task is to log in  using the credentials explicitly provided on the page itself.

    First, inspect the page and identify all relevant information, including headings, explanatory text, form fields, labels, buttons, and links.

    Read the instructions on the page to identify the required username and password.

    Fill in both form fields using the credentials found on the page.

    Click the Login button.

    Inspect the resulting page and report whether login succeeded. Include the message displayed and the resulting page title`,
  );

  console.log("\n========== TOOL CALLS ==========");
  console.dir(response.toolCalls, { depth: 10, colors: true });

  console.log("\n========== TOOL RESULTS ==========");
  console.dir(response.toolResults, { depth: 10, colors: true });

  // console.log("\n========== EXECUTION STEPS ==========");
  // console.dir(response.steps, { depth: 10, colors: true });

  console.log("\n========== FINAL RESPONSE ==========");
  console.log(response.text);
}

main().catch(console.error);

//rm -rf ~/.cache/ms-playwright/chromium-1259



// "AgentBrowser tools generate invalid model-facing JSON Schemas for optional parameters when used with Groq (openai/gpt-oss-120b). Multiple tools, including browser_evaluate, browser_scroll and browser_click, fail with provider-side tool call validation failed errors because optional properties are treated as required (e.g. missing arg or ref). The schemas exposed by browser.getTools() appear contradictory: required includes optional properties while x-optional marks them optional. Groq rejects the generated calls before Mastra's local tool execution occurs. Please investigate schema generation/conversion across AgentBrowser, Mastra's provider compatibility layer and the Groq AI SDK adapter. This makes several browser tools unreliable or unusable." Include the relevant error logs and a minimal reproduction using your AgentBrowser configuration.