import { NextResponse, type NextRequest } from "next/server";

/**
 * Rychlá kontrola před vstupem do kabinetu: bez session cookie rovnou na přihlášení.
 * Skutečné ověření (platnost session, role) dělá server v každé stránce a akci.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/kabinet") && !pathname.startsWith("/kabinet/prihlaseni") && !req.cookies.has("penka_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/kabinet/prihlaseni";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/kabinet/:path*"] };
