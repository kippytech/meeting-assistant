import { Extractor, Memory } from "@mastra/memory";
import { z } from "zod";

const memory = new Memory({
  options: {
    observationalMemory: {
      observation: {
        extract: [
          new Extractor({
            name: "Meeting preferences",
            instructions:
              "Extract the user's current meeting-time preference. " +
              "When the user explicitly changes a preference, " +
              "extract the new preference rather than retaining the old one.",
            schema: z.object({
              preferredMeetingTime: z.string().optional(),
              preferenceDirection: z
                .enum(["before", "after", "any"])
                .optional(),
            }),
            onExtracted: ({ previous, current, sendSignal, }) => {
                if (
                previous?.preferredMeetingTime !==
                current?.preferredMeetingTime
                ) {
                //sendSignal("Meeting-time preference changed");
                }

                return current;
            },
          }),
        ],
      },
    },
  },
});