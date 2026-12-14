import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { StagehandBrowser } from "@mastra/stagehand";

const browser = new StagehandBrowser({
  headless: false,
  scope: "shared",
  cdpUrl: "http://127.0.0.1:9223",
  model: "groq/openai/gpt-oss-120b", //"openai/gpt-5.4",
});

// const browser2 = new FirecrawlBrowser({
//   firecrawlApiKey: process.env.FIRECRAWL_API_KEY!,
//   scope: "thread",
// });

// const browser3 = new StagehandBrowser({
//   env: "BROWSERBASE",
//   apiKey: process.env.BROWSERBASE_API_KEY!,
//   projectId: process.env.BROWSERBASE_PROJECT_ID!,
//   scope: "thread",
// });

const agent = new Agent({
  id: "stagehand-experiment",
  name: "Stagehand Experiment",
  instructions: `
    You are a browser automation assistant.

    Use Stagehand browser tools to interact with websites.

    The default tool to use is stagehand_observe tool.

    When calling stagehand_tabs, ALWAYS include all three arguments:
    - action
    - index
    - url

    For arguments that are not applicable, pass null.
    Examples:
    - List tabs: { action: "list", index: null, url: null }
    - Open tab: { action: "new", index: null, url: "https://example.com" }
    - Switch tab: { action: "switch", index: 0, url: null }

    Do not use screenshots unless explicitly necessary.
    Do not use browser JavaScript evaluation.
  `,
  model: "groq/openai/gpt-oss-120b",
  browser,
});

async function main() {
    console.log("Browser status:", browser.status);

    await browser.ensureReady();

    console.log("Browser ready:", browser.status);
    console.log("Browser running:", browser.isBrowserRunning());

//   const response = await agent.generate(`
//     Navigate to https://the-internet.herokuapp.com/login.

//     Using stagehand_observe tool, find out the actionable elements
//     available on the page.

//     Do not interact with any of these elements yet.

//     Report the discovered elements and their identifying information.
//   `);
//   const response = await agent.generate(`
//     Navigate to https://the-internet.herokuapp.com/login.

//     Use stagehand_extract to retrieve the following information from the page:
//     1. The page heading.
//     2. The explanatory paragraph beneath the heading.
//     3. The username required for login.
//     4. The password required for login.
//     5. The labels of the two form fields.
//     Return the results as structured JSON.
//     Do not interact with the form, navigate away, or use screenshots.
//   `);

  const response = await agent.generate(`
    Navigate to https://the-internet.herokuapp.com/login.

    Use Stagehand to:
    1. Read and/or extract the istructions on the page in order to use in next steps.
    2. Fill the Username field.
    3. Fill the Password field.
    4. Click the Login button.
    5. Describe the resulting page a few moments after clicking.

    Do not navigate to another URL or use screenshots.
  `);

  console.log("\n========== TOOL CALLS ==========");
  console.dir(response.toolCalls, { depth: 10 });

  console.log("\n========== TOOL RESULTS ==========");
  console.dir(response.toolResults, { depth: 10 });

  console.log("\n========== FINAL RESPONSE ==========");
  console.log(response.text);
}

main().catch(console.error);


// ~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome    --no-sandbox   --disable-gpu   --remote-debugging-port=9223   --user-data-dir=/tmp/stagehand-chrome-9223   about:blank   > /tmp/stagehand-chrome.log 2>&1 &

// curl http://127.0.0.1:9223/json/version



// Mastra has a MastraBrowser abstraction and shared ThreadManager infrastructure. The existing AgentBrowser and Stagehand providers reuse those base classes. 
// UNPKG+1

// A Browserbase-specific AgentBrowser provider would roughly need to:
// 1. Extend AgentBrowser or reuse its existing browser interaction implementation.
// 2. Override browser creation to call Browserbase's session API.
// 3. Connect through CDP using the returned session endpoint.
// 4. Integrate with thread lifecycle so Mastra's thread manager reuses the correct session.
// 5. Implement cleanup to terminate the Browserbase session when its thread-scoped browser closes.
// 6. Handle failed provisioning, reconnection and cleanup retries.