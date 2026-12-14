
import { storage, mastra } from "../../config/mastra.js";
import {
  parseTraceQueryRequest,
  planTraceQuery,
} from "@mastra/core/storage";

try {
  const observability = await storage.getStore("observability");

  if (!observability) {
    throw new Error("Observability storage not found");
  }

  const request = parseTraceQueryRequest({
    timeRange: {
      from: "2026-11-01T00:00:00.000Z",
      to: "2026-11-30T23:59:59.999Z",
    },
  });

  const plan = planTraceQuery(request);

  const result = await observability.queryTraces(plan);

  console.dir(result, { depth: 5 });
} finally {
  await mastra.shutdown();
}
