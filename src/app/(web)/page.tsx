import { ITEM_KINDS } from "@/domain/catalog";
import { Configurator } from "@/features/order/Configurator";
import { getSettings } from "@/server/repositories/settings";

export default async function HomePage() {
  const { pricing } = await getSettings();
  const enabled = ITEM_KINDS.filter((k) => pricing.items[k].enabled);
  return <Configurator enabledKinds={enabled} />;
}
