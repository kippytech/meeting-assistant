
# PostgreSQL Indexing Reference

Use this reference when investigating index selection,
query performance, or inefficient access paths.

## Index types

- B-tree: general-purpose indexing, including equality and range queries.
- Hash: equality comparisons.
- GIN: inverted indexes, commonly used for arrays, JSONB and full-text search.
- GiST: extensible indexing for geometric, range and other specialized operators.
- BRIN: block-range summaries, useful for large physically correlated tables.

## Query planning

Use EXPLAIN to inspect the execution plan.

Use EXPLAIN ANALYZE when actual execution measurements are needed.

Inspect:

- Sequential scans versus index scans.
- Estimated versus actual row counts.
- Join strategies.
- Sort operations.
- Buffer reads and cache hits.

## Important considerations

An available index does not guarantee the planner will use it.

The planner considers estimated costs, selectivity, table size,
statistics, available operators and other factors.

Do not recommend creating an index without considering
the query workload and write overhead.
