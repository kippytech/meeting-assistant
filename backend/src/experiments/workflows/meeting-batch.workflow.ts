
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";

const processMeeting = createStep({
  id: "process-meeting",

  inputSchema: z.object({
    title: z.string(),
    startIso: z.iso.datetime({ offset: true }),
    endIso: z.iso.datetime({ offset: true }),
  }),

  outputSchema: z.object({
    title: z.string(),
    durationMinutes: z.number(),
    category: z.enum(["short", "standard", "long"]),
  }),

  execute: async ({ inputData }) => {
    const start = new Date(inputData.startIso);
    const end = new Date(inputData.endIso);

    const durationMinutes =
      (end.getTime() - start.getTime()) / 60_000;

    const category: "short" | "standard" | "long" =
      durationMinutes <= 30
        ? "short"
        : durationMinutes <= 60
          ? "standard"
          : "long";

    return {
      title: inputData.title,
      durationMinutes,
      category,
    };
  },
});



export const meetingBatchWorkflow = createWorkflow({
  id: "meeting-batch",

  inputSchema: z.array(
    z.object({
      title: z.string(),
      startIso: z.iso.datetime({ offset: true }),
      endIso: z.iso.datetime({ offset: true }),
    }),
  ),

  outputSchema: z.array(
    z.object({
      title: z.string(),
      durationMinutes: z.number(),
      category: z.enum(["short", "standard", "long"]),
    }),
  ),
})
  .foreach(processMeeting, { concurrency: 2 })
  .commit();
