"use client";
import { useState } from "react";
import { Button } from "@/ui/Button";

/** Uložení osobního odkazu – zákazník se k objednávce kdykoli vrátí. */
export function ShareLink() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[14px] text-muted">Tahle stránka je jen vaše. Uložte si odkaz a kdykoli se sem vraťte.</p>
      <Button
        variant="secondary"
        onClick={async () => {
          const url = window.location.href.split("?")[0]!;
          if (navigator.share) {
            await navigator.share({ title: "Moje objednávka", url }).catch(() => {});
          } else {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }
        }}
      >
        {copied ? "Odkaz zkopírován" : "Uložit odkaz"}
      </Button>
    </div>
  );
}
