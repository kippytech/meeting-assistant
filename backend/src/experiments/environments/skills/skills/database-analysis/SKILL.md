---
name: database-analysis
description: >
  Analyzes relational database schemas,
  SQL queries, indexes, and query performance.
---

# Database Analysis

When analyzing databases:

1. Understand the schema.
2. Examine relationships and constraints.
3. Evaluate query correctness.
4. Examine indexing strategies.
5. Identify potential performance bottlenecks.

Explain tradeoffs and justify recommendations.

## Supporting references

- For index selection and query plans, read
  `references/postgres-indexing.md`.
- For concurrency and transaction questions, read
  `references/transactions.md`.

Read the relevant reference before making recommendations.

## Scripts

When the task requires inspecting existing PostgreSQL indexes,
use `scripts/list-indexes.sql` if database access is available.

Execute it only against an authorized database connection.

Prefer read-only database credentials.
Do not expose connection strings or credentials in output.