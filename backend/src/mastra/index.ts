export { mastra } from "../config/mastra.js";

import { parseTraceQueryRequest, planTraceQuery } from "@mastra/core/storage";
import { storage } from "../config/mastra.js";

const observability = await storage.getStore("observability");

console.log(
  "[STUDIO STORAGE CHECK]",
  await storage.getStore("observability").then(async store => {
    if (!store) return "NO OBSERVABILITY STORE";

    const request = parseTraceQueryRequest({
        timeRange: {
          from: "2026-11-01T00:00:00.000Z",
          to: "2026-11-30T23:59:59.999Z",
        },
      });

    const plan = planTraceQuery(request);
    
      const result = await observability?.queryTraces(plan);
    
      console.dir(result, { depth: 5 });
  })
);