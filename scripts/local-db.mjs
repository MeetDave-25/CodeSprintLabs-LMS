// Runs a real PostgreSQL server locally (no install needed) for development.
// Data lives in ./.pgdata. Stop with Ctrl+C.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(".pgdata");
const PORT = 5433;
const DB = "csl_lms";

const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "postgres",
  password: "postgres",
  port: PORT,
  persistent: true,
  onLog: () => {},
});

if (!existsSync(path.join(dir, "PG_VERSION"))) {
  console.log("Initialising local Postgres in .pgdata ...");
  await pg.initialise();
}
await pg.start();

const client = pg.getPgClient();
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB]);
await client.end();
if (!rowCount) {
  await pg.createDatabase(DB);
  console.log(`Created database ${DB}`);
}

console.log(`Postgres ready → postgresql://postgres:postgres@localhost:${PORT}/${DB}`);
console.log("Leave this running. Press Ctrl+C to stop.");

const shutdown = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
setInterval(() => {}, 1 << 30);
