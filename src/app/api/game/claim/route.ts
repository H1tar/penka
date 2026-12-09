import { NextResponse } from "next/server";
import { z } from "zod";
import { claimGameBonus } from "@/server/services/bonus";
import { clientIp, rateLimit } from "@/server/rate-limit";

export async function POST(req: Request) {
  if (!rateLimit(`game:${clientIp(req.headers)}`, 20, 60_000).ok) return NextResponse.json({ error: "Zkuste to prosím za chvíli." }, { status: 429 });
  const parsed = z.object({ token: z.string().min(20).max(64) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 });
  const r = await claimGameBonus(parsed.data.token);
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 409 });
  return NextResponse.json({ code: r.code, amount: r.amount, expiresAt: r.expiresAt, alreadyClaimed: r.alreadyClaimed });
}
