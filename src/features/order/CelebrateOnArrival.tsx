"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Po odeslání odstraní z adresy příznak „odesláno“, aby obnovení stránky nevypadalo jako nové odeslání. */
export function CelebrateOnArrival() {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => router.replace(window.location.pathname, { scroll: false }), 8000);
    return () => clearTimeout(t);
  }, [router]);
  return null;
}
