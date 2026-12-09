import type { MetadataRoute } from "next";
import { env, isDemo } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: isDemo ? { userAgent: "*", disallow: "/" } : { userAgent: "*", allow: "/", disallow: ["/kabinet", "/objednavka", "/api", "/objednat"] },
    sitemap: isDemo ? undefined : `${env.PUBLIC_BASE_URL}/sitemap.xml`,
  };
}
