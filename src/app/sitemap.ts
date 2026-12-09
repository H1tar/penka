import type { MetadataRoute } from "next";
import { env } from "@/config/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/sluzby", "/kontakt", "/dokumenty/obchodni-podminky", "/dokumenty/ochrana-osobnich-udaju"].map((p) => ({ url: `${env.PUBLIC_BASE_URL}${p}`, changeFrequency: "monthly" }));
}
