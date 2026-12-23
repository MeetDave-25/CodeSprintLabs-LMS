import "server-only";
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

  const adapter = new PrismaPg({
    connectionString: parsed.toString(),
    // Supabase/Neon need SSL. Their certificates are signed by their own CA, so either trust that CA
    // (set DATABASE_CA_CERT to the PEM from the Supabase dashboard) or encrypt without verifying.
    ssl: isLocal
      ? false
      : process.env.DATABASE_CA_CERT
        ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n") }
        : { rejectUnauthorized: false },
    max: Number(process.env.DATABASE_POOL_SIZE ?? (process.env.VERCEL ? 1 : 5)),
  });
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
