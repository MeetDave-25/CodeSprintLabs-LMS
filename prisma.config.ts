import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI (migrate, studio, seed) uses DIRECT_URL when set — on Supabase that is the
// *session* pooler (port 5432). The app itself uses DATABASE_URL (transaction pooler, port 6543).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
