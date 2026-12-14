
import { defineConfig } from "vitest/config";
import { MastraEvalsReporter } from "@mastra/evals/vitest";

export default defineConfig({
  test: {
    include: ["src/experiments/evals/**/*.eval.test.ts"],
    reporters: ["default", new MastraEvalsReporter()],
    setupFiles: ["@mastra/evals/vitest/setup"],
    fileParallelism: false,
    testTimeout: 60_000,
  },
});
