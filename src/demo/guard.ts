export function assertDemoMode() {
  if (process.env.APP_MODE !== "demo") {
    console.error("Tento příkaz je jen pro DEMO režim (APP_MODE=demo). V produkci se ukázková data nevkládají.");
    process.exit(1);
  }
}
