import type { Metadata } from "next";
import type { ReactNode } from "react";
import { isDemo } from "@/config/env";
import { requireUser } from "@/server/auth/session";
import { getSettings } from "@/server/repositories/settings";
import { CabinetNav } from "@/features/cabinet/CabinetNav";

export const metadata: Metadata = { title: "Kabinet", robots: { index: false, follow: false } };

export default async function CabinetLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { company } = await getSettings();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      <CabinetNav brand={company.brandName} user={{ name: user.name, role: user.role }} demo={isDemo} />
      <main className="min-w-0 px-4 pb-32 pt-6 lg:px-8 lg:pb-8 lg:pt-8">{children}</main>
    </div>
  );
}
