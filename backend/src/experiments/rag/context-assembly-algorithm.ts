
type RetrievedChild = {
  id: string;
  parentId: string;
  documentId: string;
  score: number;
};

type EvidenceCandidate = {
  id: string;
  sourceChildIds: string[];
  text: string;
  tokenCount: number;
  relevance: number;
  pageStart: number;
  pageEnd: number;
};

type ContextBudget = {
  availableTokens: number;
  usedTokens: number;
};

// These operations are backed by your canonical document store.
// Expansion returns structural candidates at different granularities.
interface DocumentStore {
  getExpansionCandidates(
    child: RetrievedChild,
  ): Promise<EvidenceCandidate[]>;
}

function selectEvidence(
  candidates: EvidenceCandidate[],
  budget: ContextBudget,
): EvidenceCandidate[] {
  const selected: EvidenceCandidate[] = [];
  const seen = new Set<string>();

  // Candidates should already have been deduplicated/merged
  // by their underlying source spans before this stage.
  const ranked = [...candidates].sort(
    (a, b) =>
      (b.relevance / Math.max(b.tokenCount, 1)) -
      (a.relevance / Math.max(a.tokenCount, 1)),
  );

  let remaining = budget.availableTokens - budget.usedTokens;

  for (const candidate of ranked) {
    if (seen.has(candidate.id)) continue;

    if (candidate.tokenCount > remaining) continue;

    selected.push(candidate);
    seen.add(candidate.id);
    remaining -= candidate.tokenCount;
  }

  return selected;
}

async function assembleEvidence(
  children: RetrievedChild[],
  store: DocumentStore,
  budget: ContextBudget,
) {
  const expanded = await Promise.all(
    children.map(child => store.getExpansionCandidates(child)),
  );

  const candidates = mergeOverlappingEvidence(expanded.flat());

  return selectEvidence(candidates, budget);
}

// Application-specific: merge candidates whose source spans overlap,
// retaining provenance and the best available relevance signal.
declare function mergeOverlappingEvidence(
  candidates: EvidenceCandidate[],
): EvidenceCandidate[];
