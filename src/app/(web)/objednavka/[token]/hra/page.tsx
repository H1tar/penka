import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSettings } from "@/server/repositories/settings";
import { getOrderByToken } from "@/server/services/orders";
import { StainGame } from "@/features/game/StainGame";

export const metadata: Metadata = { title: "Pěnová výzva", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function GamePage(props: PageProps<"/objednavka/[token]/hra">) {
  const { token } = await props.params;
  const found = await getOrderByToken(token);
  if (!found) notFound();
  const { game } = await getSettings();
  if (!game.enabled || found.order.status === "cancelled") redirect(`/objednavka/${token}`);
  return <StainGame token={token} winThreshold={game.winThreshold} bonus={{ enabled: game.bonusEnabled && game.bonusAmount > 0, amount: game.bonusAmount }} />;
}
