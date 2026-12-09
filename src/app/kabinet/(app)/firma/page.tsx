import { requireUser } from "@/server/auth/session";
import { getSettings } from "@/server/repositories/settings";
import { CompanyEditor } from "@/features/cabinet/CompanyEditor";

export default async function CompanyPage() {
  await requireUser("owner");
  const { company } = await getSettings();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-[28px] lg:text-[32px]">Firma</h1>
        <p className="text-[15px] text-muted">Údaje se zobrazují zákazníkům na webu, v patičce, na stránce kontaktů a v e-mailech.</p>
      </div>
      <CompanyEditor company={company} />
    </div>
  );
}
