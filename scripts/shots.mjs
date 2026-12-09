import { chromium, devices } from "@playwright/test";
const exe = process.env.PW_CHROMIUM_PATH;
const base = process.env.BASE ?? "http://localhost:3000";
const b = await chromium.launch({ executablePath: exe, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function ctx(mobile, theme) {
  const c = await b.newContext(mobile ? { ...devices["iPhone 13"], colorScheme: theme } : { viewport: { width: 1440, height: 900 }, colorScheme: theme });
  await c.addInitScript((t) => localStorage.setItem("penka:motiv", t), theme);
  return c;
}
const out = process.argv[2] ?? "/tmp/shots";
// zákazník
for (const [mobile, theme] of [[true, "light"], [true, "dark"], [false, "light"], [false, "dark"]]) {
  const c = await ctx(mobile, theme);
  const p = await c.newPage();
  await p.goto(base + "/");
  await p.evaluate(() => localStorage.setItem("penka:rozpracovano", JSON.stringify({ items: [{ id: "a", kind: "sofa", params: { seats: "3", material: "velvet" }, extras: ["pets"], quantity: 1 }, { id: "b", kind: "armchair", params: { type: "wing", material: "velvet" }, extras: [], quantity: 2 }], contact: { name: "Jana Nováková", phone: "777 123 456" }, idempotencyKey: crypto.randomUUID() })));
  await p.goto(base + "/");
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `${out}/1-vyber-${mobile ? "m" : "d"}-${theme}.png` });
  await p.goto(base + "/objednat");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/2-udaje-${mobile ? "m" : "d"}-${theme}.png` });
  await c.close();
}
await b.close();
