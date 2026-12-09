import { expect, test } from "@playwright/test";
import { demoPhoto } from "../src/demo/png";

/**
 * Celá cesta: výběr nábytku → smíšená objednávka → fotky → odeslání (i dvojklik) → obnovení stránky
 * → kabinet: přihlášení, potvrzení ceny a termínu → zákazník vidí dohodu.
 */
test("zákazník objedná, majitel potvrdí", async ({ page, browser }, info) => {
  const phone = info.project.name === "telefon" ? "700 000 901" : "700 000 902";
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Co vám vyčistíme?" })).toBeVisible();

  // Pohovka, 4 místa, kůže, zvířecí chlupy
  await page.getByRole("radio", { name: "4 místa" }).click();
  await page.getByRole("radio", { name: "Kůže" }).click();
  await page.getByLabel(/Zvířecí chlupy/).check();
  await page.getByRole("button", { name: "Přidat do objednávky" }).click();
  // 990 + 600 + 400 + 190 = 2 180 Kč
  await expect(page.getByText(/2\s180\sKč/).first()).toBeVisible();

  // Židle ×3
  await page.getByRole("tab", { name: "Židle" }).click();
  await page.getByRole("button", { name: "Přidat", exact: true }).click();
  await page.getByRole("button", { name: "Přidat", exact: true }).click();
  await page.getByRole("button", { name: "Přidat do objednávky" }).click();

  // Jiné – bez popisu neprojde
  await page.getByRole("tab", { name: "Jiné" }).click();
  await page.getByRole("button", { name: "Přidat do objednávky" }).click();
  await expect(page.getByText("Napište pár slov, o jaký kus nábytku jde.")).toBeVisible();
  await page.getByLabel("Co to je?").fill("Čalouněný taburet");
  await page.getByRole("button", { name: "Přidat do objednávky" }).click();
  await expect(page.getByText(/od\s2\s630\sKč/).first()).toBeVisible(); // 2180 + 3×150

  // obnovení stránky košík zachová
  await page.reload();
  await expect(page.getByText("Čalouněný taburet")).toBeVisible();

  await page.getByRole("link", { name: "Pokračovat" }).click();
  await expect(page.getByRole("heading", { name: "Kontaktní údaje" })).toBeVisible();

  // odeslání bez údajů → chyby po česku
  await page.getByRole("button", { name: /Odeslat poptávku/ }).click();
  await expect(page.getByText(/přiložte prosím alespoň jednu fotku/)).toBeVisible();

  await page.getByLabel("Jméno a příjmení").fill("Zkušební Zákazník");
  await page.getByLabel("Telefon").fill(phone);
  await page.getByLabel("Ulice a číslo popisné").fill("Vinohradská 10");
  await page.getByLabel("Obec").fill("Praha");
  await page.getByLabel("PSČ").fill("12000");
  await page.locator("[data-field=preferredDays] button").nth(1).click();
  await page.getByRole("button", { name: /Odpoledne/ }).click();
  await page.locator('input[type=file]').setInputFiles({ name: "skvrna.png", mimeType: "image/png", buffer: demoPhoto(42) });
  await expect(page.getByAltText("Přiložená fotka")).toBeVisible();

  await page.getByRole("button", { name: /Odeslat poptávku/ }).click();
  await expect(page.getByText("Bez souhlasu nemůžeme poptávku zpracovat")).toBeVisible();
  await page.getByLabel(/Souhlasím se zpracováním/).check();

  // dvojklik = jedna objednávka
  const submit = page.getByRole("button", { name: /Odeslat poptávku/ });
  await submit.dblclick();
  await page.waitForURL(/\/objednavka\//);
  await expect(page.getByRole("heading", { name: /Děkujeme, Zkušební!/ })).toBeVisible();
  const orderUrl = page.url().split("?")[0]!;
  const number = (await page.getByText(/Objednávka PN-/).textContent())!.replace("Objednávka ", "").trim();

  await page.goto(orderUrl);
  await expect(page.getByText("Čalouněný taburet")).toBeVisible();
  await expect(page.getByAltText("Fotka k objednávce")).toBeVisible();

  // kabinet
  const ctx = await browser.newContext(info.project.use);
  const admin = await ctx.newPage();
  await admin.goto("/kabinet");
  await expect(admin).toHaveURL(/prihlaseni/);
  await admin.getByLabel("E-mail").fill("majitel@penka-demo.cz");
  await admin.getByLabel("Heslo").fill("UkazkoveHeslo1");
  await admin.getByRole("button", { name: "Přihlásit se" }).click();
  await expect(admin.getByRole("heading", { name: "Poptávky" })).toBeVisible();
  await admin.getByPlaceholder("Jméno, telefon nebo číslo").fill(number);
  await admin.getByPlaceholder("Jméno, telefon nebo číslo").press("Enter");
  const rows = admin.getByRole("link", { name: new RegExp(number) });
  await expect(rows).toHaveCount(1); // žádná duplicita po dvojkliku
  await rows.click();
  await expect(admin.getByRole("heading", { name: "Zkušební Zákazník" })).toBeVisible();
  await expect(admin.getByAltText("Fotka od zákazníka")).toHaveCount(1);

  await admin.getByLabel("Stav").selectOption("confirmed");
  await admin.getByRole("button", { name: "Potvrdit dohodu" }).click();
  await expect(admin.getByText("Pro potvrzení vyplňte konečnou cenu i termín.").first()).toBeVisible();
  await admin.getByLabel("Konečná cena (Kč)").fill("3100");
  await admin.getByLabel("Datum").fill("2026-12-17");
  await admin.getByLabel("Čas").fill("14:00");
  await admin.getByLabel("Domluveno (uvidí zákazník)").fill("Přijedeme ve čtvrtek ve 14:00.");
  await admin.getByRole("button", { name: "Potvrdit dohodu" }).click();
  await expect(admin.getByText("Uloženo.")).toBeVisible();
  await ctx.close();

  // zákazník vidí dohodu
  await page.reload();
  await expect(page.getByRole("heading", { name: "Domluveno" })).toBeVisible();
  await expect(page.getByText(/3\s100\sKč/).first()).toBeVisible();
  await expect(page.getByText("Přijedeme ve čtvrtek ve 14:00.")).toBeVisible();
  await expect(page.getByText(/17\. 12\. 2026 14:00/)).toBeVisible();
});

test("stránka s cizím tokenem neexistuje a kabinet je zamčený", async ({ page }) => {
  const r = await page.goto("/objednavka/neexistujici-token-abcdefghijklmnop");
  expect(r?.status()).toBe(404);
  const api = await page.request.get("/api/photos/00000000-0000-0000-0000-000000000000");
  expect(api.status()).toBe(404);
  await page.goto("/kabinet/tarify");
  await expect(page).toHaveURL(/prihlaseni/);
});
