
import { DuckDBInstance } from "@duckdb/node-api";
import { resolve } from "node:path";

const databases = [
  "src/config/mastra.duckdb",
  "mastra.duckdb",
];

for (const file of databases) {
  console.log(`\n========== ${file} ==========`);

  const instance = await DuckDBInstance.create(resolve(file));
  const connection = await instance.connect();

  try {
    const schema = await connection.runAndReadAll(
      `DESCRIBE main.span_events`
    );

    console.table(schema.getRowObjectsJson());

    const result = await connection.runAndReadAll(
      `SELECT * FROM main.span_events LIMIT 2`
    );

    const rows = result.getRowObjectsJson();

    for (const row of rows) {
      console.log(
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key,
            typeof value === "string"
              ? value.slice(0, 250)
              : value,
          ])
        )
      );
    }
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}
