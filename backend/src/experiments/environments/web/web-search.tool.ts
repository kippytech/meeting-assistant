import { createTool } from "@mastra/core/tools";
import { tavily } from "@tavily/core";
import { z } from "zod";

const tavilyClient = tavily();

export const tavilySearchTool = createTool({
  id: "tavily-web-search",

  description: `
    Search the public web for relevant pages.
    Use this when you need to discover URLs and find information
    that may not already be known.
    Returns ranked search results with titles, URLs and content snippets.
    `,

  inputSchema: z.object({
    query: z.string()
      .min(3)
      .max(400)
      .describe("The search query."),
  }),

  outputSchema: z.object({
    results: z.array(
      z.object({
        title: z.string(),
        url: z.string(),
        content: z.string(),
      }),
    ),
  }),

  execute: async ({ query }) => {
    //Tavily's official SDK supports search, extraction, crawling, mapping and research
    const response = await tavilyClient.search(query, {
      searchDepth: "basic",
      maxResults: 5,
    });

    // const response = await tavilyClient.search(query, {
    //   searchDepth: "advanced",
    //   maxResults: 5,
    //   includeRawContent: "markdown",
    //   includeAnswer: true,
    // });

    // const mapped = await tavilyClient.map(
    //   "https://example.com",
    //   {
    //     instructions: "Find careers and engineering pages",
    //     limit: 20,
    //   },
    // );

    // const task = await tavilyClient.research(
    //   "Investigate the company's remote hiring policies",
    //   {
    //     model: "mini",
    //   }
    // )

    // const crawled = await tavilyClient.crawl(
    //   "https://example.com",
    //   {
    //     instructions: "Find engineering job listings",
    //     maxDepth: 2,
    //     limit: 10,
    //   },
    // );

    return {
      results: response.results.map((result) => ({
        title: result.title,
        url: result.url,
        content: result.content,
      })),
    };
  },
});
