import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSettings } from "@/server/repositories/settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  await connection();
  const { company } = await getSettings();
  return {
    name: `${company.brandName}: čištění nábytku`,
    short_name: company.brandName,
    description: company.tagline,
    lang: "cs",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f2f7",
    theme_color: "#f2f2f7",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
