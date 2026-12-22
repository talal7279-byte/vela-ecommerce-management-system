import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const fallback = path.resolve(process.cwd(), ".env");
  const file = fs.existsSync(envPath) ? envPath : fs.existsSync(fallback) ? fallback : null;
  if (!file) return;
  const content = fs.readFileSync(file, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

function getConnectionUri(): string | null {
  return process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL || null;
}

async function runSqlStatements(conn: mysql.Connection, sql: string, label: string) {
  const rawChunks = sql.split(/;\s*(?:\r?\n|$)/);
  let executedCount = 0;

  for (const raw of rawChunks) {
    // Strip comment lines FIRST so statements preceded by "-- comment" are never skipped!
    const clean = raw
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      .trim();
    if (!clean) continue;

    // Compatibility shim for MySQL 8.0 (does not support `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`)
    if (/^ALTER\s+TABLE\s+(\w+)\s+ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS/i.test(clean)) {
      const tableMatch = clean.match(/^ALTER\s+TABLE\s+(\w+)/i);
      const tableName = tableMatch?.[1];
      const addLines = clean
        .replace(/^ALTER\s+TABLE\s+\w+\s+/i, "")
        .split(/,\s*(?=ADD\s+COLUMN)/i);

      for (const addClause of addLines) {
        const colMatch = addClause.match(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+(\w+)\s+(.+)$/i);
        if (!colMatch || !tableName) continue;
        const [, colName, colDef] = colMatch;
        const [rows] = await conn.query(
          `SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [tableName, colName]
        );
        if ((rows as unknown[]).length === 0) {
          await conn.query(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
          executedCount++;
        }
      }
      continue;
    }

    await conn.query(clean);
    executedCount++;
  }
  console.log(`  [OK] ${label} (${executedCount} statement${executedCount === 1 ? "" : "s"})`);
}

async function main() {
  loadEnvFile();
  const uri = getConnectionUri();
  const explicitDbName = process.env.DB_NAME || process.env.MYSQLDATABASE;
  const fallbackDbName = explicitDbName || "vela_ecommerce";

  const conn = uri
    ? await mysql.createConnection({ uri, multipleStatements: true, allowPublicKeyRetrieval: true })
    : await mysql.createConnection({
        host: process.env.DB_HOST || process.env.MYSQLHOST || "127.0.0.1",allowPublicKeyRetrieval: true,
        port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
        user: process.env.DB_USER || process.env.MYSQLUSER || "root",
        password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
        multipleStatements: true,
      });

  try {
    if (uri) {
      // Railway / managed MySQL URI already selects the target database (e.g. `railway`)
      const [row] = await conn.query(`SELECT DATABASE() AS db`);
      const activeDb = (row as { db: string | null }[])[0]?.db;
      if (!activeDb) {
        console.log(`Ensuring database '${fallbackDbName}' exists...`);
        await conn.query(
          `CREATE DATABASE IF NOT EXISTS \`${fallbackDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        await conn.query(`USE \`${fallbackDbName}\``);
      } else {
        console.log(`Using database '${activeDb}' from connection URL...`);
      }
    } else {
      console.log(`Ensuring database '${fallbackDbName}' exists...`);
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${fallbackDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await conn.query(`USE \`${fallbackDbName}\``);
    }

    const migDir = path.resolve(process.cwd(), "migrations");
    const files = fs
      .readdirSync(migDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    console.log(`Running ${files.length} migration(s)...`);
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migDir, file), "utf8");
      await runSqlStatements(conn, sql, file);
    }
    console.log("All migrations completed successfully.");
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
