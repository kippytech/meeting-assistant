
import { mapExperimentWorkflow } from "./map-experiment.js";

const run = await mapExperimentWorkflow.createRun();

const result = await run.start({
  inputData: {
    firstName: "John",
    lastName: "Doe",
    timezone: "Africa/Nairobi",
  },
});

console.dir(result, { depth: null });
