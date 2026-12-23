// Prints 1-hour session cookies for local browser tests (no passwords needed). Never use against production.
import "dotenv/config";
import pg from "pg";
import { SignJWT } from "jose";
const u = new URL(process.env.DIRECT_URL || process.env.DATABASE_URL); u.searchParams.delete("sslmode");
const c = new pg.Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
await c.connect();
const { rows } = await c.query(`select id, role, name, email from "User" where email in ('admin@codesprintlabs.com','student@example.com')`);
await c.end();
const key = new TextEncoder().encode(process.env.SESSION_SECRET);
const out = {};
for (const r of rows) out[r.role === "ADMIN" ? "admin" : "student"] = await new SignJWT({ userId: r.id, role: r.role, name: r.name }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(key);
console.log(JSON.stringify(out));
