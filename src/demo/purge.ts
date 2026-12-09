/** Smaže ukázková data. Lze spustit i v produkci (před ostrým startem). */
const { purgeDemo } = await import("./purge-lib");
const { rawSql } = await import("@/server/db/client");
const r = await purgeDemo();
console.log(`Ukázková data smazána (fotek: ${r.photos}). Nastavení firmy zůstalo – upravte ho v kabinetu.`);
await rawSql.end();
export {};
