import { desc, eq, gte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { analysisMetrics, InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function recordAnalysisMetric(metric: {
  riskLevel: "SAFE" | "SUSPICIOUS" | "LIKELY_SCAM";
  engine: "LLM" | "rule-based";
  model: string | null;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(analysisMetrics).values({
    ...metric,
    latencyMs: Math.max(0, Math.round(metric.latencyMs)),
    inputTokens: Math.max(0, Math.round(metric.inputTokens)),
    outputTokens: Math.max(0, Math.round(metric.outputTokens)),
  });
}

export async function getAnalysisMetrics(range: "24h" | "7d" | "30d" = "24h") {
  const db = await getDb();
  if (!db) throw new Error("Monitoring database is unavailable");
  const days = range === "30d" ? 30 : range === "7d" ? 7 : 1;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const [summary] = await db.select({
    requestCount: sql<number>`count(*)`,
    averageLatencyMs: sql<number>`coalesce(avg(${analysisMetrics.latencyMs}), 0)`,
    inputTokens: sql<number>`coalesce(sum(${analysisMetrics.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${analysisMetrics.outputTokens}), 0)`,
  }).from(analysisMetrics).where(gte(analysisMetrics.createdAt, since));
  const verdicts = await db.select({
    riskLevel: analysisMetrics.riskLevel,
    count: sql<number>`count(*)`,
  }).from(analysisMetrics).where(gte(analysisMetrics.createdAt, since)).groupBy(analysisMetrics.riskLevel);
  const recent = await db.select({
    createdAt: analysisMetrics.createdAt,
    riskLevel: analysisMetrics.riskLevel,
    engine: analysisMetrics.engine,
    model: analysisMetrics.model,
    latencyMs: analysisMetrics.latencyMs,
    inputTokens: analysisMetrics.inputTokens,
    outputTokens: analysisMetrics.outputTokens,
  }).from(analysisMetrics).where(gte(analysisMetrics.createdAt, since)).orderBy(desc(analysisMetrics.createdAt)).limit(50);
  return { summary, verdicts, recent };
}

// TODO: add feature queries here as your schema grows.
