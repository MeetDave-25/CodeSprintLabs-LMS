// Times pages and counts DB queries per page. Usage: node scripts/perf.mjs <server-log-file>
// Needs the server started with DB_LOG=1. Signs session cookies locally, so no login is needed.
import "dotenv/config";
import fs from "node:fs";
import pg from "pg";
import { SignJWT } from "jose";

const LOG = process.argv[2];
const B = process.env.PERF_URL ?? "http://127.0.0.1:3005";
const u = new URL(process.env.DIRECT_URL || process.env.DATABASE_URL); u.searchParams.delete("sslmode");
const c = new pg.Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
await c.connect();
const { rows } = await c.query(`select id, role, name, email from "User" where email in ('admin@codesprintlabs.com','student@example.com')`);
await c.end();
const key = new TextEncoder().encode(process.env.SESSION_SECRET);
const cookie = async (r) => "csl_session=" + await new SignJWT({ userId: r.id, role: r.role, name: r.name }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(key);
const who = Object.fromEntries(await Promise.all(rows.map(async (r) => [r.role === "ADMIN" ? "admin" : "student", await cookie(r)])));

const lines = () => fs.readFileSync(LOG, "utf8").split("\n").filter((l) => l.startsWith("[db]"));
async function time(path, as) {
  const before = lines().length;
  const t = performance.now();
  const res = await fetch(B + path, { headers: as ? { cookie: who[as] } : {}, redirect: "manual" });
  await res.text();
  const ms = Math.round(performance.now() - t);
  await new Promise((r) => setTimeout(r, 300));
  const q = lines().slice(before);
  const dbms = q.reduce((s, l) => s + Number(l.match(/\[db\] (\d+)ms/)?.[1] ?? 0), 0);
  return { path, as: as ?? "anon", status: res.status, ms, queries: q.length, dbSum: dbms };
}
const plan = [["/", null], ["/programs", null], ["/dashboard", "student"], ["/courses", "student"], ["/leaderboard", "student"], ["/certificates", "student"], ["/learn/web-dev-bootcamp-workshop", "student"], ["/admin", "admin"], ["/admin/programs", "admin"]];
await time("/", null); // warm up
const out = [];
for (const [p, as] of plan) out.push(await time(p, as));
console.table(out);
