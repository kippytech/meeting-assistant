import type {
  ComputeStateSignalArgs,
  Processor,
} from "@mastra/core/processors";

type BrowserState = {
  url: string;
  title: string;
  tabCount: number;
};

type BrowserDelta = Partial<BrowserState>;

// Application-specific: obtain the live browser state.
declare function readCurrentBrowserState(): BrowserState;

// Application-specific: extract the latest complete state.
declare function readMostRecentBrowserState(
  signals: ComputeStateSignalArgs["activeStateSignals"],
): BrowserState | undefined;

// Application-specific: compare two states.
function diffBrowserState(
  previous: BrowserState,
  current: BrowserState,
): BrowserDelta {
  return {
    ...(previous.url !== current.url && { url: current.url }),
    ...(previous.title !== current.title && { title: current.title }),
    ...(previous.tabCount !== current.tabCount && {
      tabCount: current.tabCount,
    }),
  };
}

// Application-specific: reconstruct state from a snapshot and deltas.
// Adapt the extraction of `delta` to the actual state-history shape
// exposed by your installed Mastra version.
function rebuildState(
  snapshot: BrowserState,
  deltas: BrowserDelta[],
): BrowserState {
  return deltas.reduce<BrowserState>(
    (state, delta) => ({ ...state, ...delta }),
    snapshot,
  );
}

export const browserStateProcessor: Processor = {
  id: "browser-state",
  stateId: "browser",

  computeStateSignal(args: ComputeStateSignalArgs) {
    const current = readCurrentBrowserState();

    const previous = readMostRecentBrowserState(
      args.activeStateSignals,
    );

    const snapshot = args.lastSnapshot as
      | { value?: BrowserState }
      | undefined;

    // Reconstruct the last known state when needed.
    const reconstructed =
      previous ??
      (snapshot?.value
        ? rebuildState(
            snapshot.value,
            args.deltasSinceSnapshot as BrowserDelta[],
          )
        : undefined);

    // The snapshot was trimmed from the active model context.
    const refreshSnapshot = Boolean(
      args.lastSnapshot && !args.contextWindow.hasSnapshot,
    );

    const delta = reconstructed
      ? diffBrowserState(reconstructed, current)
      : current;

    // Avoid sending unchanged state.
    if (
      reconstructed &&
      Object.keys(delta).length === 0 &&
      !refreshSnapshot
    ) {
      return undefined;
    }

    // Periodically compact many accumulated deltas into a snapshot.
    const compact =
      args.deltasSinceSnapshot.length >= 8;

    const useSnapshot =
      !reconstructed || refreshSnapshot || compact;

    return {
      mode: useSnapshot ? "snapshot" : "delta",
      cacheKey: JSON.stringify(current),
      contents: useSnapshot
        ? `Browser state: ${JSON.stringify(current)}`
        : `Browser changed: ${JSON.stringify(delta)}`,
      value: current,
      ...(!useSnapshot && { delta }),
    };
  },
};

// const agent = new Agent({
//   id: "browser-agent",
//   name: "Browser Agent",
//   instructions: "Assist with browser tasks.",
//   model: process.env.MASTRA_MODEL!,
//   memory,
//   inputProcessors: [browserStateProcessor],
// });