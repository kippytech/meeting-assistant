
import { execFileSync } from "node:child_process";

const output = execFileSync(
  "git",
  ["diff", "--name-only", "HEAD"],
  {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  },
);

const files = output
  .split(/\r?\n/)
  .filter(Boolean);

if (files.length === 0) {
  console.log("No changed tracked files found.");
  process.exit(0);
}

console.log("Files to review:");

for (const file of files) {
  console.log(`- ${file}`);
}
