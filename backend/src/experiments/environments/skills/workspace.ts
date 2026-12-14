import {
  LocalFilesystem,
  Workspace,
  WORKSPACE_TOOLS,
} from "@mastra/core/workspace";
import { fastembed } from "@mastra/fastembed";
import { LibSQLVector } from "@mastra/libsql";
import { embed } from "ai";

const memoryVector = new LibSQLVector({
  id: "meeting-assistant-vectors",
  url: `file:./workspace.db`,
});

export const workspace = new Workspace({
  filesystem: new LocalFilesystem({
    basePath: "./src/experiments/environments/skills",
  }),

  skills: ["skills"],

  bm25: true,
//   bm25: {
//     k1: 1.5,
//     b: 0.75,
//     tokenize: { removePunctuation: false, minLength: 1 },
//   },

  vectorStore: memoryVector,

  embedder: async (text: string) => {
    const { embedding } = await embed({
      model: fastembed,
      value: text,
    });

    return embedding;
  },

  tools: {
    // Disable all Workspace tools by default.
    enabled: false,

    // Explicitly enable only the required tools.
    [WORKSPACE_TOOLS.FILESYSTEM.READ_FILE]: {
      enabled: true,
    },

    // [WORKSPACE_TOOLS.FILESYSTEM.LIST_FILES]: {
    //   enabled: true,
    // },

    // [WORKSPACE_TOOLS.FILESYSTEM.FILE_STAT]: {
    //   enabled: true,
    // },
  },

//   tools: {
//     [WORKSPACE_TOOLS.SEARCH.SEARCH]: {
//       enabled: false,
//     },
//   },

//   autoIndexPaths: [ //needs await workspace.init() first
//     "docs/**/*.md",
//     "knowledge/**/*.md",
//   ],
});
