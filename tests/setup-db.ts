import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

process.env.APP_MODE = "demo";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://penka:penka@localhost:5432/penka_test";
process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-123";
process.env.UPLOAD_DIR = "./data/test-uploads";
process.env.MAIL_TRANSPORT = "outbox";

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
await sql`drop schema if exists public cascade`;
await sql`drop schema if exists drizzle cascade`;
await sql`create schema public`;
await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
await sql.end();
