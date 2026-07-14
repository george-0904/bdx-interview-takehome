import "dotenv/config";
import { createPool, initializeDatabase, PostgresPalindromeRepository } from "./db.js";
import { createApp } from "./server.js";

const port = Number(process.env.PORT ?? 3001);
const pool = createPool();

await initializeDatabase(pool);

const app = createApp(new PostgresPalindromeRepository(pool));

await app.listen({ port, host: "0.0.0.0" });
console.log(`Palindrome API listening on http://localhost:${port}`);

process.on("SIGINT", () => {
  void shutdown();
});

process.on("SIGTERM", () => {
  void shutdown();
});

async function shutdown(): Promise<void> {
  await app.close();
  await pool.end();
  process.exit(0);
}
