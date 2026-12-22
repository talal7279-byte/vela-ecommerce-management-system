import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";

declare global {
  // eslint-disable-next-line no-var
  var __velaDbPool: Pool | undefined;
}

function createPool(): Pool {
  const uri = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL;
  if (uri) {
    return mysql.createPool({
      uri,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
      queueLimit: 0,
      decimalNumbers: true,
      dateStrings: true,
    });
  }

  return mysql.createPool({
    host: process.env.DB_HOST || process.env.MYSQLHOST || "127.0.0.1",allowPublicKeyRetrieval: true,
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || "root",
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || "vela_ecommerce",
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    decimalNumbers: true,
    dateStrings: true,
  });
}

export function getPool(): Pool {
  if (!global.__velaDbPool) {
    global.__velaDbPool = createPool();
  }
  return global.__velaDbPool;
}

export async function queryRows<T>(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection
): Promise<T[]> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<RowDataPacket[]>(sql, params as never[]);
  return rows as unknown as T[];
}

export async function queryOne<T>(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection
): Promise<T | null> {
  const rows = await queryRows<T>(sql, params, conn);
  return rows[0] ?? null;
}

export async function executeSql(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection
): Promise<ResultSetHeader> {
  const executor = conn ?? getPool();
  const [result] = await executor.execute<ResultSetHeader>(sql, params as never[]);
  return result;
}

export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
