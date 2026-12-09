/**
 * Vytvoří účet do kabinetu z příkazové řádky (první majitel v ostrém provozu).
 *   npm run user:create -- --email jana@firma.cz --name "Jana Nováková" [--role owner|manager]
 * Heslo se vygeneruje náhodně a vypíše jen jednou. Po přihlášení si ho lze změnit v kabinetu (Přístupy).
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "owner" } } });
const role = values.role === "manager" ? "manager" : values.role === "owner" ? "owner" : null;
if (!values.email || !values.name || !role) {
  console.error('Použití: npm run user:create -- --email jana@firma.cz --name "Jana Nováková" [--role owner|manager]');
  process.exit(1);
}

const { createUser } = await import("@/server/services/users");
const { rawSql } = await import("@/server/db/client");
const password = randomBytes(12).toString("base64url");
try {
  const u = await createUser({ email: values.email, name: values.name, role, password });
  console.log(`Účet vytvořen: ${u.email} (${role === "owner" ? "majitel" : "dispečer"})`);
  console.log(`Úvodní heslo: ${password}`);
  console.log("Heslo si poznamenejte, znovu se nezobrazí.");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await rawSql.end();
}
export {};
