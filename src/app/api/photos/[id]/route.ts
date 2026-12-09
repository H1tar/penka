import { NextResponse } from "next/server";
import { getStorage } from "@/server/adapters/storage";
import { getCurrentUser } from "@/server/auth/session";
import { getOrderByToken, getPhoto } from "@/server/services/orders";

/** Fotka k objednávce: vidí ji jen přihlášený tým nebo zákazník s osobním odkazem (?t=token). */
export async function GET(req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  const photo = await getPhoto(id);
  if (!photo) return new NextResponse("Nenalezeno", { status: 404 });
  const user = await getCurrentUser();
  if (!user) {
    const token = new URL(req.url).searchParams.get("t") ?? "";
    const found = token ? await getOrderByToken(token) : null;
    if (!found || found.order.id !== photo.orderId) return new NextResponse("Nenalezeno", { status: 404 });
  }
  const data = await getStorage().get(photo.storageKey);
  return new NextResponse(new Uint8Array(data), {
    headers: { "Content-Type": photo.mimeType, "Cache-Control": "private, max-age=3600", "Content-Disposition": "inline" },
  });
}
