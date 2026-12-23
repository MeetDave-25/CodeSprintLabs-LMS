// Checks that DATABASE_URL (app) and DIRECT_URL (migrations) can connect. Usage: npm run db:check
import "dotenv/config";
import pg from "pg";

async function check(name) {
  const raw = process.env[name];
  if (!raw) return console.log(`– ${name}: not set`);
  let url;
  try {
    url = new URL(raw);
  } catch {
    return console.log(`✗ ${name}: not a valid URL. If your password has symbols like @ # / ?, URL-encode them.`);
  }
  if (raw.includes("[YOUR-PASSWORD]") || raw.includes("YOUR_PASSWORD")) {
    return console.log(`✗ ${name}: still contains the password placeholder.`);
  }
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("pgbouncer");
  const client = new pg.Client({
    connectionString: url.toString(),
    ssl: isLocal ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  try {
    await client.connect();
    const { rows } = await client.query("select current_database() db, version() v");
    const tables = await client.query(`select count(*)::int n from information_schema.tables where table_schema='public'`);
    console.log(`✓ ${name}: connected to "${rows[0].db}" on ${url.hostname}:${url.port || 5432} · ${tables.rows[0].n} tables in public`);
  } catch (e) {
    console.log(`✗ ${name}: ${e.message}`);
    if (/password authentication/i.test(e.message)) console.log("  → Wrong password. Reset it in Supabase → Project Settings → Database.");
    if (/ENOTFOUND|getaddrinfo/i.test(e.message)) console.log("  → Host not found. Use the *pooler* host (…pooler.supabase.com), not db.<ref>.supabase.co (IPv6 only).");
    if (/Tenant or user not found/i.test(e.message)) console.log("  → For the pooler the user must be postgres.<project-ref>, and the region in the host must match.");
  } finally {
    await client.end().catch(() => {});
  }
}

await check("DATABASE_URL");
await check("DIRECT_URL");
