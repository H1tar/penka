import { requireUser } from "@/server/auth/session";
import { getSettings } from "@/server/repositories/settings";
import { PricingEditor } from "@/features/cabinet/PricingEditor";

export default async function PricingPage() {
  await requireUser("owner");
  const { pricing } = await getSettings();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-[28px] lg:text-[32px]">Ceník</h1>
        <p className="text-[15px] text-muted">Ceny v celých korunách. Zákazník vidí předběžnou cenu spočítanou z tohoto ceníku, konečnou cenu potvrzujete vy.</p>
      </div>
      <PricingEditor pricing={pricing} />
    </div>
  );
}
