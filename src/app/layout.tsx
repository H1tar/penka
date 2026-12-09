import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { env } from "@/config/env";
import { getSettings } from "@/server/repositories/settings";
import { themeInitScript } from "@/ui/Preferences";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { company } = await getSettings();
  const title = `${company.brandName}: ${company.tagline.charAt(0).toLowerCase()}${company.tagline.slice(1)}`;
  return {
    metadataBase: new URL(env.PUBLIC_BASE_URL),
    title: { default: title, template: `%s | ${company.brandName}` },
    description: `Vyberte nábytek, hned uvidíte předběžnou cenu a pošlete poptávku. ${company.serviceArea ? `Působíme v oblasti: ${company.serviceArea}.` : ""}`.trim(),
    applicationName: company.brandName,
    appleWebApp: { capable: true, title: company.brandName, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: { type: "website", locale: "cs_CZ", siteName: company.brandName, title },
    robots: env.APP_MODE === "demo" ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  const { company } = await getSettings();
  const brandAccent = company.accentColor.toLowerCase() !== "#2f7fc1" ? `:root{--accent:${company.accentColor}}` : "";
  return (
    <html lang="cs" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {brandAccent ? <style>{brandAccent}</style> : null}
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
