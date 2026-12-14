import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { LocalSandbox, Workspace } from "@mastra/core/workspace";
import { BrowserViewer } from "@mastra/browser-viewer";

const browserViewer = new BrowserViewer({
  cli: "agent-browser",
  headless: false,
  scope: "shared",
  viewport: {
    width: 1280,
    height: 800,
  },
});

const workspace = new Workspace({
  sandbox: new LocalSandbox({
    workingDirectory: "./workspace",
    // isolation: "bwrap",
    // nativeSandbox: {
    //   allowNetwork: false,      
    // },
  }),

  browser: browserViewer,
});

const browserAgent = new Agent({
  id: "browser-viewer-experiment",
  name: "BrowserViewer Experiment",

  model: "groq/openai/gpt-oss-120b",

  workspace,

  instructions: `
You are a browser automation agent.

You must use the agent-browser CLI through the workspace command
execution tool.

Use the results to report:
- The page title.
- The current URL.
- The main heading.
- The links visible in the accessibility snapshot.

Do not invent information that the browser did not return.
`,
});

async function runBrowserViewerExperiment() {
  try {
    console.log("[1] Running browser agent...\n");

    const response = await browserAgent.generate(
      "Open example.com using the browser CLI, inspect the page, and report what you find.",
    );

    console.log("\n[2] EXECUTION STEPS");
    console.dir(response.steps, { depth: 8 });

    console.log("\n[3] AGENT RESPONSE");
    console.log(response.text);

  } catch (error) {
    console.error("\nBrowserViewer experiment failed:");
    console.error(error);
  } finally {
    console.log("\n[4] Closing BrowserViewer...");
    await browserViewer.close();
    console.log("BrowserViewer closed.");
  }
}

runBrowserViewerExperiment().catch(console.error);
