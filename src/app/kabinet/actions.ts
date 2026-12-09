"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CATALOG, ITEM_KINDS } from "@/domain/catalog";
import { companySchema } from "@/domain/company";
import { gameSettingsSchema } from "@/domain/game";
import { ORDER_STATUSES } from "@/domain/order-status";
import { normalizePricing, pricingConfigSchema, type PricingConfig } from "@/domain/pricing-config";
import { createSession, destroySession, requireUser } from "@/server/auth/session";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { getSettings, saveSettings } from "@/server/repositories/settings";
import { OrderError, updateOrder } from "@/server/services/orders";
import { UserError, authenticate, createUser, resetPassword, setUserActive, setUserRole } from "@/server/services/users";

export interface ActionState {
  ok?: boolean;
  message?: string;
  fields?: Record<string, string>;
}

function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[i.path.join(".")] ??= i.message;
  return out;
}

/* ---------- Přihlášení ---------- */

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const ip = clientIp(await headers());
  const rl = rateLimit(`login:${ip}:${email.toLowerCase()}`, 5, 15 * 60_000);
  if (!rl.ok) return { message: `Příliš mnoho pokusů. Zkuste to znovu za ${Math.ceil(rl.retryAfterSec / 60)} min.` };
  if (!email || !password) return { message: "Vyplňte e-mail i heslo." };
  const user = await authenticate(email, password);
  if (!user) return { message: "Nesprávný e-mail nebo heslo." };
  await createSession(user.id);
  redirect("/kabinet/poptavky");
}

export async function logoutAction() {
  await destroySession();
  redirect("/kabinet/prihlaseni");
}

/* ---------- Objednávky ---------- */

const orderUpdateSchema = z.object({
  id: z.uuid(),
  status: z.enum(ORDER_STATUSES),
  finalPrice: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v.replace(/\s/g, ""))))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 1_000_000), { message: "Cena musí být celé číslo v Kč" }),
  scheduledDate: z.string().trim(),
  scheduledTime: z.string().trim(),
  agreementNote: z.string().trim().max(1000),
  internalNote: z.string().trim().max(2000),
  notifyCustomer: z.string().optional(),
});

/** Převod místního času v Praze na Date (bere v úvahu letní/zimní čas). */
function pragueToDate(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const guess = new Date(`${date}T${time}:00Z`);
  const local = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Prague" }));
  const offset = local.getTime() - guess.getTime();
  return new Date(guess.getTime() - offset);
}

export async function updateOrderAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = orderUpdateSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Zkontrolujte označená pole.", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const scheduledAt = d.scheduledDate ? pragueToDate(d.scheduledDate, d.scheduledTime || "09:00") : null;
  if (d.scheduledDate && !scheduledAt) return { message: "Neplatný termín.", fields: { scheduledDate: "Neplatné datum nebo čas" } };
  try {
    await updateOrder(
      d.id,
      { status: d.status, finalPrice: d.finalPrice, scheduledAt, agreementNote: d.agreementNote || null, internalNote: d.internalNote || null, notifyCustomer: d.notifyCustomer === "on" },
      user.id,
    );
  } catch (e) {
    if (e instanceof OrderError) return { message: e.message, fields: e.field ? { [e.field]: e.message } : undefined };
    throw e;
  }
  revalidatePath("/kabinet/poptavky");
  return { ok: true, message: "Uloženo." };
}

/* ---------- Tarify ---------- */

export async function savePricingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("owner");
  const { pricing: current } = await getSettings();
  const num = (k: string) => {
    const raw = String(fd.get(k) ?? "").replace(/\s/g, "");
    return raw === "" ? NaN : Number(raw);
  };
  const next: PricingConfig = structuredClone(current);
  const errors: Record<string, string> = {};
  const check = (k: string, v: number) => {
    if (!Number.isInteger(v) || v < 0) errors[k] = "Zadejte celé číslo (Kč)";
    return v;
  };
  for (const kind of ITEM_KINDS) {
    const t = next.items[kind];
    t.enabled = fd.get(`${kind}.enabled`) === "on";
    if (kind !== "other") t.basePrice = check(`${kind}.basePrice`, num(`${kind}.basePrice`));
    for (const p of CATALOG[kind].params) {
      for (const o of p.options) {
        const key = `${kind}.options.${p.key}.${o.value}`;
        const photo = fd.get(`${key}.photo`) === "on";
        t.options[p.key]![o.value] = photo ? null : check(key, num(key));
      }
    }
    for (const e of CATALOG[kind].extras) {
      const key = `${kind}.extras.${e.key}`;
      t.extras[e.key] = check(key, num(key));
    }
  }
  next.minimumOrder = check("minimumOrder", num("minimumOrder"));
  next.travelFee = check("travelFee", num("travelFee"));
  const free = String(fd.get("freeTravelFrom") ?? "").trim();
  next.freeTravelFrom = free === "" ? null : check("freeTravelFrom", num("freeTravelFrom"));
  next.vatPayer = fd.get("vatPayer") === "on";
  if (Object.keys(errors).length) return { message: "Zkontrolujte označené ceny.", fields: errors };
  const parsed = pricingConfigSchema.safeParse(next);
  if (!parsed.success) return { message: "Ceník obsahuje neplatné hodnoty.", fields: fieldErrors(parsed.error) };
  await saveSettings({ pricing: normalizePricing(parsed.data) });
  revalidatePath("/", "layout");
  return { ok: true, message: "Ceník uložen. Nové ceny platí pro další poptávky." };
}

/* ---------- Firma ---------- */

export async function saveCompanyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("owner");
  const parsed = companySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Zkontrolujte označená pole.", fields: fieldErrors(parsed.error) };
  await saveSettings({ company: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Údaje o firmě uloženy." };
}

/* ---------- Hra ---------- */

export async function saveGameAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("owner");
  const n = (k: string) => Number(String(fd.get(k) ?? "").replace(/\s/g, ""));
  const parsed = gameSettingsSchema.safeParse({
    enabled: fd.get("enabled") === "on",
    bonusEnabled: fd.get("bonusEnabled") === "on",
    bonusAmount: n("bonusAmount"),
    validityDays: n("validityDays"),
    minOrderForRedeem: n("minOrderForRedeem"),
    maxPerPhonePerYear: n("maxPerPhonePerYear"),
    winThreshold: n("winThreshold"),
  });
  if (!parsed.success) return { message: "Zkontrolujte označená pole.", fields: fieldErrors(parsed.error) };
  await saveSettings({ game: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Nastavení hry uloženo." };
}

/* ---------- Přístupy ---------- */

const newUserSchema = z.object({
  name: z.string().trim().min(2, { error: "Vyplňte jméno" }).max(80),
  email: z.email({ error: "Zkontrolujte e-mail" }),
  role: z.enum(["owner", "manager"]),
  password: z.string().min(10, { error: "Heslo musí mít alespoň 10 znaků" }).max(200),
});

export async function createUserAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("owner");
  const parsed = newUserSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { message: "Zkontrolujte označená pole.", fields: fieldErrors(parsed.error) };
  try {
    await createUser(parsed.data);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  revalidatePath("/kabinet/pristupy");
  return { ok: true, message: `Účet pro ${parsed.data.name} je připravený. Předejte mu heslo osobně.` };
}

export async function userAdminAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser("owner");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { message: "Neplatný uživatel." };
  const op = String(fd.get("op"));
  try {
    if (op === "deactivate") await setUserActive(id.data, false, me.id);
    else if (op === "activate") await setUserActive(id.data, true, me.id);
    else if (op === "role") await setUserRole(id.data, fd.get("role") === "owner" ? "owner" : "manager");
    else if (op === "password") await resetPassword(id.data, String(fd.get("password") ?? ""));
    else return { message: "Neznámá akce." };
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  revalidatePath("/kabinet/pristupy");
  return { ok: true, message: op === "password" ? "Heslo změněno, uživatel byl odhlášen ze všech zařízení." : "Uloženo." };
}
