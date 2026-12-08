import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type {
  JsonValue,
  TimestampString,
} from "@prisma/orm-postgres/target/codec-types";
import { Pool, type PoolConfig } from "pg";
import {
  isPrismaPostgresPooledConnectionString,
  readRuntimeDatabaseUrlFromEnv,
  sanitizePostgresConnectionStringForPg,
} from "src/lib/databaseUrlEnv";
import { bindTransientPgPoolConnectRetry } from "src/lib/pgPoolConnectRetry";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";
import type { CodecTypes, Contract } from "src/prisma/contract.d";
import contractJson from "src/prisma/contract.json" with { type: "json" };

const contract = contractFromJson<Contract>(contractJson);

export type { JsonValue };

export type OrmTimestamp = TimestampString<3>;
export type OrmDate = CodecTypes["pg/date-string@1"]["input"];

export const ormTimestamp = (value: Date): OrmTimestamp =>
  value.toISOString() as OrmTimestamp;

export const ormDate = (value: Date): OrmDate =>
  value.toISOString().slice(0, 10) as OrmDate;

export type DbClient = ReturnType<typeof postgres<Contract>>;
export type DbTransaction = Parameters<
  Parameters<DbClient["transaction"]>[0]
>[0];

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
  db: DbClient | undefined;
};

const getPoolConfig = (connectionString: string): PoolConfig => {
  const isProduction = process.env.NODE_ENV === "production";
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const isPooledHost = isPrismaPostgresPooledConnectionString(connectionString);
  const defaultIdleTimeoutMs = isPooledHost ? 10_000 : 30_000;

  let maxConnections = isProduction
    ? Number.parseInt(process.env.DB_POOL_MAX || "10", 10)
    : Number.parseInt(process.env.DB_POOL_MAX || "5", 10);

  let minConnections = isProduction
    ? Number.parseInt(process.env.DB_POOL_MIN || "2", 10)
    : 1;

  if (isBuildPhase) {
    maxConnections = 1;
    minConnections = 0;
  }

  const poolConfig: PoolConfig = {
    connectionString,
    max: maxConnections,
    min: minConnections,
    idleTimeoutMillis: Number.parseInt(
      process.env.DB_POOL_IDLE_TIMEOUT || String(defaultIdleTimeoutMs),
      10,
    ),
    connectionTimeoutMillis: Number.parseInt(
      process.env.DB_POOL_CONNECTION_TIMEOUT || "10000",
      10,
    ),
    allowExitOnIdle: true,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  };

  if (isPooledHost) {
    poolConfig.maxUses = Number.parseInt(
      process.env.DB_POOL_MAX_USES || "500",
      10,
    );
    poolConfig.maxLifetimeSeconds = Number.parseInt(
      process.env.DB_POOL_MAX_LIFETIME_SEC || "1800",
      10,
    );
  } else {
    poolConfig.statement_timeout = Number.parseInt(
      process.env.DB_STATEMENT_TIMEOUT || "30000",
      10,
    );
  }

  return poolConfig;
};

const createDb = (): DbClient => {
  const rawConnectionString = readRuntimeDatabaseUrlFromEnv();
  if (!rawConnectionString) {
    throw new Error(
      "Runtime database URL is not configured (DATABASE_URL, DATABASE_URL_POOLED, or POSTGRES_URL)",
    );
  }

  const connectionString =
    sanitizePostgresConnectionStringForPg(rawConnectionString);
  const pool = globalForDb.pool ?? new Pool(getPoolConfig(connectionString));

  if (!globalForDb.pool) {
    globalForDb.pool = pool;

    bindTransientPgPoolConnectRetry(pool);

    pool.on("error", (error) => {
      console.error("[DB] Pool error:", error);
      reportInfrastructureFailure("database", error, { source: "pg_pool" });
    });

    if (process.env.NODE_ENV === "development") {
      pool.on("connect", () => {
        console.log("[DB] New connection established");
      });
    }
  }

  return postgres<Contract>({
    contract,
    pg: pool as never,
  });
};

const getDb = (): DbClient => {
  if (!globalForDb.db) {
    globalForDb.db = createDb();
  }

  return globalForDb.db;
};

type PublicOrm = DbClient["orm"]["public"];

const bindClientValue = <TTarget extends object>(
  target: TTarget,
  value: unknown,
): unknown => {
  if (typeof value === "function") {
    return value.bind(target);
  }

  return value;
};

export const db = new Proxy({} as DbClient, {
  get(_target, prop, receiver) {
    const client = getDb();
    return bindClientValue(client, Reflect.get(client, prop, receiver));
  },
  has(_target, prop) {
    return prop in getDb();
  },
});

export const orm = new Proxy({} as PublicOrm, {
  get(_target, prop, receiver) {
    const publicOrm = getDb().orm.public;
    return bindClientValue(publicOrm, Reflect.get(publicOrm, prop, receiver));
  },
  has(_target, prop) {
    return prop in getDb().orm.public;
  },
});

export const getPoolMetrics = () => {
  const pool = globalForDb.pool;
  if (!pool) {
    return null;
  }

  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
};

export const countRows = async (query: unknown): Promise<number> => {
  const { n } = await (
    query as {
      aggregate: (
        fn: (aggregate: { count: () => unknown }) => { n: unknown },
      ) => Promise<{ n: number }>;
    }
  ).aggregate((aggregate) => ({
    n: aggregate.count(),
  }));

  return n;
};

export const queryRawRows = async <TRow>(
  plan: Parameters<ReturnType<DbClient["runtime"]>["query"]>[0],
): Promise<TRow[]> => {
  const rows = await getDb().runtime().query(plan);
  return rows as TRow[];
};

export const sqlTimestamp = (value: Date): string => value.toISOString();
export const sqlDate = (value: Date): string =>
  value.toISOString().slice(0, 10);

export const toOrmDate = (value: unknown): Date =>
  new Date(value as string | Date);

export const toOrmJson = (value: unknown): JsonValue => value as JsonValue;
