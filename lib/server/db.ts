/* چاپ آتیه — پایگاه داده MySQL / MariaDB.
   q() و توابع کمکی، درون tx() یا withLock() خودکار از همان اتصال استفاده می‌کنند. */
import "server-only";
import mysql from "mysql2/promise";
import { AsyncLocalStorage } from "node:async_hooks";
import { cfg } from "./config";
import { SCHEMA_SQL, SCHEMA_VERSION } from "./schema";

type Conn = mysql.PoolConnection;
type Row = Record<string, any>;
const als = new AsyncLocalStorage<Conn>();

let pool: mysql.Pool | null = null, poolKey = "", ready: Promise<void> | null = null;

function settings() {
  return {
    host: cfg("db.host", "localhost"), port: Number(cfg("db.port", 3306)) || 3306,
    database: cfg("db.name", ""), user: cfg("db.user", ""), password: String(cfg("db.pass", "")),
  };
}

export async function getPool(): Promise<mysql.Pool> {
  const s = settings(), key = JSON.stringify(s);
  if (!pool || key !== poolKey) {
    if (pool) pool.end().catch(() => {});
    pool = mysql.createPool({
      ...s, charset: "utf8mb4", timezone: "Z", dateStrings: true, supportBigNumbers: true,
      connectionLimit: 5, maxIdle: 2, idleTimeout: 60000, connectTimeout: 10000, enableKeepAlive: true,
    });
    poolKey = key;
    ready = migrate(pool).catch((e) => { ready = null; throw e; });
  }
  await ready;
  return pool;
}

/** ساخت جدول‌ها در اولین اجرا (همان جدول‌های نسخه PHP، تا داده‌ها جابه‌جا شوند) */
async function migrate(p: mysql.Pool) {
  let v: number | null = null;
  try {
    const [rows] = await p.query<mysql.RowDataPacket[]>("SELECT v FROM meta WHERE k = 'schema'");
    v = rows.length ? Number(rows[0].v) : null;
  } catch { v = null; }
  if (v !== null && v >= SCHEMA_VERSION) return;
  for (const stmt of SCHEMA_SQL.split(";").map((s) => s.trim()).filter(Boolean)) await p.query(stmt);
  await p.query("REPLACE INTO meta (k, v) VALUES ('schema', ?)", [String(SCHEMA_VERSION)]);
}

async function runner(): Promise<Conn | mysql.Pool> {
  return als.getStore() ?? (await getPool());
}

export async function q(sql: string, args: unknown[] = []): Promise<any> {
  const r = await runner();
  const [res] = await r.query(sql, args);
  return res;
}
export const rows = async (sql: string, args: unknown[] = []): Promise<Row[]> => (await q(sql, args)) as Row[];
export const row = async (sql: string, args: unknown[] = []): Promise<Row | null> => ((await q(sql, args)) as Row[])[0] ?? null;
/** مقدار اولین ستون اولین ردیف؛ اگر ردیفی نباشد undefined */
export async function val(sql: string, args: unknown[] = []): Promise<any> {
  const r = await row(sql, args);
  return r ? Object.values(r)[0] : undefined;
}
export const exec = async (sql: string, args: unknown[] = []): Promise<mysql.ResultSetHeader> => (await q(sql, args)) as mysql.ResultSetHeader;

/** همه کارهای درون fn در یک تراکنش؛ با خطا همه برمی‌گردد */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  const cur = als.getStore();
  if (cur) return fn();
  const conn = await (await getPool()).getConnection();
  try {
    await conn.beginTransaction();
    const out = await als.run(conn, fn);
    await conn.commit();
    return out;
  } catch (e) {
    try { await conn.rollback(); } catch { /* اتصال قطع شده */ }
    throw e;
  } finally {
    conn.release();
  }
}

/** قفل نام‌دار MySQL روی یک اتصال؛ اگر در زمان داده‌شده گرفته نشود null برمی‌گرداند */
export async function withLock<T>(names: string[], seconds: number, fn: () => Promise<T>): Promise<T | null> {
  const conn = await (await getPool()).getConnection();
  const got: string[] = [];
  try {
    for (const n of names) {
      const [r] = await conn.query<mysql.RowDataPacket[]>("SELECT GET_LOCK(?, ?) AS l", [n, seconds]);
      if (Number(r[0].l) !== 1) return null;
      got.push(n);
    }
    return await als.run(conn, fn);
  } finally {
    for (const n of got) await conn.query("SELECT RELEASE_LOCK(?)", [n]).catch(() => {});
    conn.release();
  }
}
