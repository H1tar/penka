import type { Metadata } from "next";
import { OrderForm } from "@/features/order/OrderForm";
import { getSettings } from "@/server/repositories/settings";

export const metadata: Metadata = { title: "Kontaktní údaje", robots: { index: false } };

export default async function OrderPage() {
  const { company } = await getSettings();
  return <OrderForm responsePromise={company.responsePromise} />;
}
