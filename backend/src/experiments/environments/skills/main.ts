import { skillsAgent } from "./agent.js";

async function main() {
    // const result = await skillsAgent.generate(`Review this TypeScript function for correctness and maintainability.
    //     async function addNumbers(a: number, b: number): Promise<number> {
    //         return a - b;
    //     }
    //     `,
    // )

    // const result = await skillsAgent.generate(`Explain why a PostgreSQL query might be performing a sequential scan despite having an index.`);

    // const result = await skillsAgent.generate(`Explain the difference between a semaphore and a mutex.`);

    // const result = await skillsAgent.generate(`Review my authentication middleware for vulnerabilities.`);
    const result = await skillsAgent.generate(`Review the changes in my Git working tree`);

    console.log("Result:", result);
}

main().catch((error) => {
    console.error("Error in main:", error);
    process.exit(1);
});