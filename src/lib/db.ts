import "server-only";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

  const parsed = new URL(url);
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  // SSL is configured below, so drop sslmode from the URL (newer `pg` treats it as strict verify-full).
  parsed.searchParams.delete("sslmode");
  parsed.searchParams.delete("pgbouncer");
  parsed.searchParams.delete("channel_binding");

  const pool = new Pool({
    connectionString: parsed.toString(),
    // Neon/Supabase need SSL. Their certificates are signed by their own CA, so either trust that CA
    // (set DATABASE_CA_CERT to the PEM) or encrypt without verifying.
    ssl: isLocal
      ? false
      : process.env.DATABASE_CA_CERT
        ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n") }
        : { rejectUnauthorized: false },
    // Several connections so the parallel queries of a page don't queue behind each other.
    // DATABASE_URL should be the pooled endpoint (Neon "-pooler" host), which accepts thousands.
    max: Number(process.env.DATABASE_POOL_SIZE ?? 5),
    // Neon closes idle connections when it scales to zero. Drop ours first instead of
    // reusing a dead one (which made requests hang until the TCP timeout).
    idleTimeoutMillis: 5_000,
    // Fail fast with an error instead of hanging when the database can't be reached.
    connectionTimeoutMillis: 10_000,
    query_timeout: 20_000,
    keepAlive: true,
  });
  // A connection dropped by the server while idle must not crash the process.
  pool.on("error", (err) => console.error("[db] idle connection error:", err.message));
  // On Vercel: keep the function alive just long enough to close idle connections cleanly.
  if (process.env.VERCEL) attachDatabasePool(pool);

  const client = new PrismaClient({
    adapter: new PrismaPg(pool),
    log: process.env.DB_LOG ? [{ emit: "event", level: "query" }] : [],
  });
  // DB_LOG=1 prints every query with its time (for finding slow pages); off by default
  if (process.env.DB_LOG) client.$on("query" as never, (e: { duration: number; query: string }) => console.log(`[db] ${e.duration}ms ${e.query.slice(0, 90)}`));
  return client;
}

export const db = globalForPrisma.prisma ?? createClient();

// Reuse one client per server instance (also across hot reloads in dev).
globalForPrisma.prisma = db;
