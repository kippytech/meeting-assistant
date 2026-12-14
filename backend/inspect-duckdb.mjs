
import { DuckDBInstance } from "@duckdb/node-api";
import { resolve } from "node:path";

const databases = [
  "src/config/mastra.duckdb",
  "src/mastra/public/mastra.duckdb",
  "mastra.duckdb",
  ".mastra/output/mastra.duckdb",
];

for (const file of databases) {
  console.log(`\n========== ${file} ==========`);

  let instance;
  let connection;

  try {
    instance = await DuckDBInstance.create(resolve(file));
    connection = await instance.connect();

    const tables = await connection.runAndReadAll(`
      SELECT table_schema, table_name
      FROM information_schema.tables
      WHERE table_schema NOT IN ('information_schema', 'pg_catalog')
      ORDER BY table_schema, table_name
    `);

    const rows = tables.getRowObjectsJson();

    console.table(rows);

    for (const { table_schema, table_name } of rows) {
      const schema = table_schema.replaceAll('"', '""');
      const table = table_name.replaceAll('"', '""');

      const result = await connection.runAndReadAll(
        `SELECT COUNT(*) AS total FROM "${schema}"."${table}"`
      );

      console.log(
        `${table_schema}.${table_name}:`,
        result.getRowObjectsJson()
      );
    }
  } catch (error) {
    console.error("Could not inspect:", error.message);
  } finally {
    connection?.closeSync();
    instance?.closeSync();
  }
}
