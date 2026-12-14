
type RankedResult = {
  id: string;
};

type FusedResult = {
  id: string;
  score: number;
};

function reciprocalRankFusion(
  resultLists: RankedResult[][],
  k = 60,
): FusedResult[] {
  const scores = new Map<string, number>();

  for (const results of resultLists) {
    // Avoid counting the same ID twice within one list.
    const seen = new Set<string>();

    for (const [index, result] of results.entries()) {
      if (seen.has(result.id)) continue;
      seen.add(result.id);

      const rank = index + 1;
      const contribution = 1 / (k + rank);

      scores.set(
        result.id,
        (scores.get(result.id) ?? 0) + contribution,
      );
    }
  }

  return Array.from(scores, ([id, score]) => ({
    id,
    score,
  })).sort((a, b) => b.score - a.score);
}


//pgvector -> index filtering, hnsw, iterative scan
// BEGIN;

// SET LOCAL hnsw.iterative_scan = strict_order;

// SELECT
//   id,
//   content,
//   embedding <=> $1 AS distance
// FROM document_chunks
// WHERE tenant_id = $2
//   AND status = 'approved'
// ORDER BY embedding <=> $1
// LIMIT 10;

// COMMIT;


//classify query intent -> filters -> retrieval strategy -> answer generation
// type QueryIntent =
//   | "factual"
//   | "exact_lookup"
//   | "table_comparison"
//   | "document_overview"
//   | "relationship"
//   | "structured_analytics";

// type RetrievalStrategy =
//   | "hybrid"
//   | "lexical"
//   | "table"
//   | "hierarchical"
//   | "graph"
//   | "sql";

// type RetrievalPlan = {
//   intent: QueryIntent;
//   strategies: RetrievalStrategy[];
//   filters: {
//     documentTypes?: string[];
//     population?: "adult" | "paediatric" | "all";
//     status?: "approved" | "draft";
//   };
// };

// type AuthContext = {
//   tenantId: string;
//   allowedDepartmentIds: string[];
// };

// async function answerQuery(
//   query: string,
//   auth: AuthContext,
// ) {
//   // 1. Understand the query.
//   const plan = await classifyQuery(query);

//   // 2. Construct filters.
//   // Authorization comes from the authenticated session,
//   // not the LLM-generated plan.
//   const filters = {
//     tenantId: auth.tenantId,
//     allowedDepartmentIds: auth.allowedDepartmentIds,
//     ...validateRelevanceFilters(plan.filters),
//   };

//   // 3. Run selected retrieval strategies.
//   const results = await executeRetrieval({
//     query,
//     strategies: plan.strategies,
//     filters,
//   });

//   // 4. Assemble evidence and generate an answer.
//   return generateGroundedAnswer({
//     query,
//     results,
//   });
// }