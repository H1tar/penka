import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isDemo } from "@/config/env";
import { DEMO_USERS } from "@/demo/data";
import { getCurrentUser } from "@/server/auth/session";
import { getSettings } from "@/server/repositories/settings";
import { Logo } from "@/ui/Logo";
import { LoginForm } from "@/features/cabinet/LoginForm";

export const metadata: Metadata = { title: "Přihlášení do kabinetu", robots: { index: false } };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/kabinet/poptavky");
  const { company } = await getSettings();
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Logo name={company.brandName} suffix="Kabinet" />
        <div className="card flex flex-col gap-4 p-6">
          <h1 className="text-[24px]">Přihlášení</h1>
          <LoginForm />
        </div>
        {isDemo && (
          <div className="rounded-[20px] bg-warning-soft p-4 text-[14px] text-warning">
            <p className="font-semibold">Ukázkový režim</p>
            <p className="mt-1">Přihlaste se ukázkovým účtem:</p>
            <ul className="mt-2 flex flex-col gap-1">
              {DEMO_USERS.map((u) => (
                <li key={u.email} className="tabular">
                  {u.email} / {u.password} ({u.role === "owner" ? "majitel" : "dispečer"})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
