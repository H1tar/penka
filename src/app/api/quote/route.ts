import { NextResponse } from "next/server";
import { quoteInputSchema, quoteItemSchema } from "@/domain/order-input";
import { calculateQuote } from "@/domain/pricing";
import { getSettings } from "@/server/repositories/settings";
import { quoteItems } from "@/server/services/quote";
import { clientIp, rateLimit } from "@/server/rate-limit";

/** Náhled ceny: košík + právě nastavovaná položka. Všechny částky počítá server. */
export async function POST(req: Request) {
  if (!rateLimit(`quote:${clientIp(req.headers)}`, 120, 60_000).ok) {
    return NextResponse.json({ error: "Příliš mnoho požadavků, zkuste to za chvíli." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const parsed = quoteInputSchema.extend({ draft: quoteItemSchema.optional() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Neplatná data pro výpočet ceny." }, { status: 400 });
  const { items, bonusCode, draft } = parsed.data;
  const result = await quoteItems(items, bonusCode || undefined);
  let draftLine = null;
  if (draft) {
    const { pricing } = await getSettings();
    draftLine = calculateQuote([draft], pricing).lines[0] ?? null;
  }
  return NextResponse.json({ ...result, draftLine });
}
