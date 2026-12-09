import { NextResponse } from "next/server";
import { MAX_PHOTOS, orderInputSchema } from "@/domain/order-input";
import { OrderError, createOrder } from "@/server/services/orders";
import { clientIp, rateLimit } from "@/server/rate-limit";

/**
 * Odeslání poptávky (multipart/form-data):
 *  - pole `data` = JSON podle orderInputSchema
 *  - pole `photos` = 0–6 obrázků
 * Odpověď obsahuje token pro osobní odkaz. Opakované odeslání se stejným klíčem vrátí tutéž objednávku.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "Požadavek z cizího webu nepřijímáme." }, { status: 403 });
  }
  const limit = rateLimit(`order:${clientIp(req.headers)}`, 10, 10 * 60_000);
  if (!limit.ok) return NextResponse.json({ error: `Odeslali jste hodně poptávek najednou. Zkuste to znovu za ${Math.ceil(limit.retryAfterSec / 60)} min.` }, { status: 429 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Poptávku se nepodařilo přečíst. Fotky mohou být příliš velké." }, { status: 400 });
  }
  let json: unknown;
  try {
    json = JSON.parse(String(form.get("data") ?? ""));
  } catch {
    return NextResponse.json({ error: "Chybí údaje poptávky." }, { status: 400 });
  }
  const parsed = orderInputSchema.safeParse(json);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[i.path.join(".")] ??= i.message;
    return NextResponse.json({ error: "Zkontrolujte prosím označená pole.", fields }, { status: 422 });
  }
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_PHOTOS) return NextResponse.json({ error: `Nejvýš ${MAX_PHOTOS} fotek.`, fields: { photos: `Nejvýš ${MAX_PHOTOS} fotek.` } }, { status: 422 });

  try {
    const buffers = await Promise.all(files.map(async (f) => Buffer.from(await f.arrayBuffer())));
    const { order, created } = await createOrder(parsed.data, buffers);
    return NextResponse.json({ token: order.publicToken, number: order.number, created }, { status: created ? 201 : 200 });
  } catch (e) {
    if (e instanceof OrderError) {
      return NextResponse.json({ error: e.message, fields: e.field ? { [e.field]: e.message } : undefined }, { status: 422 });
    }
    console.error(e);
    return NextResponse.json({ error: "Něco se pokazilo na naší straně. Poptávka se neuložila, zkuste ji odeslat znovu." }, { status: 500 });
  }
}

export const runtime = "nodejs";
export type OrderResponse = { token: string; number: string; created: boolean };
