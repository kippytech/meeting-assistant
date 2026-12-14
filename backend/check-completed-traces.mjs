
import { DuckDBInstance } from "@duckdb/node-api";
import { resolve } from "node:path";

const instance = await DuckDBInstance.create(
  resolve("src/config/mastra.duckdb")
);

const connection = await instance.connect();

try {
  // Check which event types were actually persisted.
  const events = await connection.runAndReadAll(`
    SELECT
      eventType,
      COUNT(*) AS total,
      MIN(timestamp) AS first_event,
      MAX(timestamp) AS last_event
    FROM span_events
    GROUP BY eventType
    ORDER BY eventType
  `);

  console.log("\nEVENT COUNTS");
  console.table(events.getRowObjectsJson());

  // Check whether root spans have corresponding end events.
  const traces = await connection.runAndReadAll(`
    SELECT
      traceId,
      runId,
      entityName,
      COUNT(*) FILTER (WHERE eventType = 'start') AS starts,
      COUNT(*) FILTER (WHERE eventType = 'end') AS ends,
      MAX(timestamp) AS last_event
    FROM span_events
    GROUP BY traceId, runId, entityName
    ORDER BY last_event DESC
    LIMIT 10
  `);

  console.log("\nLATEST TRACES");
  console.table(traces.getRowObjectsJson());

} finally {
  connection.closeSync();
  instance.closeSync();
}
