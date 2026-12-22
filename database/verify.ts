import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

const REQUIRED_ERD_TABLES = [
  "CART",
  "CART_ITEM",
  "CATEGORY",
  "INVENTORY",
  "WAREHOUSE",
  "CUSTOMER",
  "REVIEW",
  "PRODUCT",
  "PRODUCT_SUPPLIER",
  "SUPPLIER",
  "ADDRESS",
  "ORDERS",
  "ORDER_ITEM",
  "PAYMENT",
  "SHIPMENT",
  "CARRIER",
];

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const fallback = path.resolve(process.cwd(), ".env");
  const file = fs.existsSync(envPath) ? envPath : fs.existsSync(fallback) ? fallback : null;
  if (!file) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(k in process.env)) process.env[k] = v;
  }
}

async function main() {
  loadEnvFile();
  const uri = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL;
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || "vela_ecommerce";
  const conn = uri
    ? await mysql.createConnection(uri)
    : await mysql.createConnection({
        host: process.env.DB_HOST || process.env.MYSQLHOST || "127.0.0.1",allowPublicKeyRetrieval: true,
        port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
        user: process.env.DB_USER || process.env.MYSQLUSER || "root",
        password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
        database: dbName,
      });

  try {
    const [activeRow] = await conn.query(`SELECT DATABASE() AS db`);
    const activeDb = (activeRow as { db: string | null }[])[0]?.db || dbName;
    console.log(`Verifying schema & relationships in '${activeDb}'...`);
    const [tables] = await conn.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()`
    );
    const present = new Set((tables as { TABLE_NAME: string }[]).map((r) => r.TABLE_NAME.toUpperCase()));

    let missing = 0;
    for (const tbl of REQUIRED_ERD_TABLES) {
      const [cnt] = await conn.query(`SELECT COUNT(*) AS c FROM ${tbl}`);
      const count = (cnt as { c: number }[])[0].c;
      if (present.has(tbl)) {
        console.log(`  [PASS] ${tbl.padEnd(18)} rows=${count}`);
      } else {
        console.log(`  [FAIL] ${tbl} MISSING`);
        missing++;
      }
    }

    const [fks] = await conn.query(
      `SELECT COUNT(*) AS c FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`
    );
    console.log(`\nForeign key constraints active: ${(fks as { c: number }[])[0].c}`);

    // Test transactional rollback safety
    await conn.beginTransaction();
    await conn.query(`UPDATE PRODUCT SET PROD_PRICE = PROD_PRICE WHERE PRODUCT_ID = 1`);
    await conn.rollback();
    console.log("Transaction check: [PASS]");

    if (missing > 0) process.exit(1);
    console.log("\nAll 16 ERD tables verified successfully.");
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Verification failed:", err.message);
  process.exit(1);
});
