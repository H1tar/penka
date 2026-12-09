import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/config/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __penkaSql?: postgres.Sql };

/** Jedno připojení na proces (v dev režimu přežije hot reload). */
const sql = globalForDb.__penkaSql ?? postgres(env.DATABASE_URL, { max: 10, onnotice: () => {} });
if (process.env.NODE_ENV !== "production") globalForDb.__penkaSql = sql;

export const db = drizzle(sql, { schema });
export type Db = typeof db;
export { sql as rawSql };
