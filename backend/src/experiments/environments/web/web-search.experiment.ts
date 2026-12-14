import "dotenv/config"
import { Agent } from "@mastra/core/agent";
import { webFetchTool } from "@mastra/core/tools";
import { tavilySearchTool } from "./web-search.tool.js";

const MODEL = "groq/openai/gpt-oss-120b"

const jobResearchAgent = new Agent({
  id: "job-research-experiment",
  name: "Job Research Experiment",

  model: MODEL,

  instructions: `
    You are a job research assistant.

    You have two tools:

    1. tavilySearchTool:
    Searches the web and discovers relevant URLs.
    Returns titles, URLs and content snippets.

    2. webFetchTool:
    Retrieves the actual content of a specific URL.

    For job discovery:

    1. Search for jobs matching the user's requirements.
    2. Inspect the search results.
    3. Select at most TWO promising job listings.
    4. Fetch those URLs using webFetchTool.
    5. Evaluate the actual retrieved content.

    For each job, report:
    - Job title
    - Company
    - Location or remote eligibility
    - Required technical skills
    - Application URL
    - Whether the retrieved content confirms eligibility for the applicant's location

    Important:
    - Search results are leads, not verified job descriptions.
    - Prefer the fetched page content over search snippets.
    - Do not invent missing information.
    - Clearly distinguish confirmed information from unknown information.
    - Do not apply for jobs or submit forms.
    `,

  tools: {
    tavilySearchTool,
    webFetchTool,
  },
});

async function run() {
  const prompt = `
    Find current remote Go backend engineering jobs.

    Requirements:
    - Applicants based in Kenya should be eligible.
    - Remote positions, preferably worldwide or Africa-friendly.
    - Go should be a primary or important backend language.
    - Prefer positions with an actual application page.

    Search the web, then fetch up to two promising job listings
    and evaluate them using their actual page content.
    `;

  console.log("\n========== WEB SEARCH + FETCH ==========\n");
  console.log(prompt);

  const response = await jobResearchAgent.generate(prompt);

  console.log("\n========== AGENT RESPONSE ==========\n");
  console.log(response.text);

  console.log("\n========== EXECUTION STEPS ==========\n");
  console.dir(response.steps, { depth: 8 });
}

run().catch(console.error);
