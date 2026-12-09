import { chromium, devices } from "@playwright/test";
const exe = process.env.PW_CHROMIUM_PATH;
const base = process.env.BASE ?? "http://localhost:3000";
const [token, orderId] = [process.env.TOKEN, process.env.ORDER_ID];
const b = await chromium.launch({ executablePath: exe, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const out = process.argv[2] ?? "/tmp/shots";
for (const [mobile, theme] of [[true, "light"], [true, "dark"], [false, "light"], [false, "dark"]]) {
  const c = await b.newContext(mobile ? { ...devices["iPhone 13"], colorScheme: theme, locale: "cs-CZ" } : { viewport: { width: 1440, height: 900 }, colorScheme: theme, locale: "cs-CZ" });
  await c.addInitScript((t) => localStorage.setItem("penka:motiv", t), theme);
  const p = await c.newPage();
  const tag = `${mobile ? "m" : "d"}-${theme}`;
  const shot = async (n, full = false) => p.screenshot({ path: `${out}/${n}-${tag}.png`, fullPage: full });
  await p.goto(`${base}/objednavka/${token}`); await p.waitForTimeout(1500); await shot("3-objednavka", true);
  await p.goto(`${base}/objednavka/${token}/hra`); await p.waitForTimeout(4500); await shot("4-hra");
  await p.goto(`${base}/sluzby`); await p.waitForTimeout(800); await shot("5-sluzby", true);
  await p.goto(`${base}/kontakt`); await p.waitForTimeout(800); await shot("6-kontakt");
  await p.goto(`${base}/kabinet/prihlaseni`); await p.waitForTimeout(800); await shot("7-login");
  await p.fill('input[name=email]', "majitel@penka-demo.cz"); await p.fill('input[name=password]', "UkazkoveHeslo1");
  await p.click('button[type=submit]'); await p.waitForURL(/poptavky/); await p.waitForTimeout(800); await shot("8-poptavky", true);
  await p.goto(`${base}/kabinet/poptavky/${orderId}`); await p.waitForTimeout(1000); await shot("9-detail", true);
  for (const s of ["tarify", "firma", "hra", "pristupy", "system"]) { await p.goto(`${base}/kabinet/${s}`); await p.waitForTimeout(700); await shot(`10-${s}`, true); }
  await c.close();
}
await b.close();
