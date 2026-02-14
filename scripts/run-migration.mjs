import pg from "pg";
import { readFileSync } from "fs";
import dns from "dns";

// Force IPv6 resolution since Supabase direct DB is IPv6-only
dns.setDefaultResultOrder("ipv4first");

const connStr = "postgresql://postgres:mnCiQlE5Ld51nCZS@db.bwagxemchhtazhmtkzzm.supabase.co:5432/postgres";

// Resolve the IPv6 address manually
const host = "db.bwagxemchhtazhmtkzzm.supabase.co";
const addresses = await dns.promises.resolve6(host);
const ipv6 = addresses[0];
console.log(`Resolved ${host} to IPv6: ${ipv6}`);

const client = new pg.Client({
  host: ipv6,
  port: 5432,
  database: "postgres",
  user: "postgres",
  password: "mnCiQlE5Ld51nCZS",
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

try {
  console.log("Connecting...");
  await client.connect();
  console.log("Connected!\n");
} catch (err) {
  console.error(`Cannot connect: ${err.message}`);
  console.error("\nYour machine lacks IPv6 connectivity to Supabase.");
  console.error("Please run the migration SQL manually in the Supabase SQL Editor:");
  console.error("  Dashboard → SQL Editor → New query → Paste contents of supabase/migration.sql → Run");
  process.exit(1);
}

const sql = readFileSync("supabase/migration.sql", "utf-8");

const statements = [];
let current = "";
let inDollarBlock = false;

for (const line of sql.split("\n")) {
  const trimmed = line.trim();
  if (trimmed.startsWith("--")) {
    current += line + "\n";
    continue;
  }

  const dollarMatches = line.match(/\$\$/g);
  if (dollarMatches && dollarMatches.length % 2 === 1) {
    inDollarBlock = !inDollarBlock;
  }

  current += line + "\n";

  if (!inDollarBlock && trimmed.endsWith(";")) {
    const stmt = current.trim();
    const meaningful = stmt.split("\n").filter(l => !l.trim().startsWith("--")).join("\n").trim();
    if (meaningful && meaningful !== ";") {
      statements.push(stmt);
    }
    current = "";
  }
}

console.log(`Executing ${statements.length} SQL statements...\n`);

for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  const preview = stmt.split("\n").find(l => !l.trim().startsWith("--"))?.trim().substring(0, 80) || "";
  console.log(`[${i + 1}/${statements.length}] ${preview}`);
  try {
    await client.query(stmt);
    console.log("  OK");
  } catch (err) {
    console.error(`  ERROR: ${err.message}`);
  }
}

await client.end();
console.log("\nMigration complete!");
