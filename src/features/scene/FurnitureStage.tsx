"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useDevice } from "./device";
import { Poster } from "./Poster";
import type { Stage3DProps } from "./Stage3D";

const Stage3D = dynamic(() => import("./Stage3D"), { ssr: false });

const PREF_KEY = "penka:3d";

interface Props extends Omit<Stage3DProps, "device" | "onReady"> {
  className?: string;
  hint?: string;
  allowToggle?: boolean;
}

/**
 * Obal 3D scény: plakát do načtení, detekce schopností zařízení, přepínač „bez 3D“.
 * Pokud 3D selže nebo je vypnuté, zbytek aplikace funguje beze změny.
 */
export function FurnitureStage({ className, hint = "Otáčejte prstem nebo myší", allowToggle = true, ...stage }: Props) {
  const device = useDevice();
  const [choice, setEnabled] = useState<boolean | null>(null);
  // Volba uživatele má přednost; jinak platí uložené nastavení (čte se až v prohlížeči).
  const enabled = choice ?? (device ? device.webgl && localStorage.getItem(PREF_KEY) !== "vypnuto" : true);
  const [ready, setReady] = useState(false);

  const show3d = device?.webgl && enabled;
  return (
    <div className={cn("stage-bg relative overflow-hidden rounded-[20px]", className)}>
      {(!show3d || !ready) && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-text" aria-hidden={show3d ? true : undefined}>
          <Poster kind={stage.kind} className={cn("h-full max-h-56 w-full transition-opacity duration-300", show3d && "animate-pulse opacity-70")} />
        </div>
      )}
      {show3d && device && (
        <div className={cn("absolute inset-0 transition-opacity duration-500", ready ? "opacity-100" : "opacity-0")}>
          <Stage3D {...stage} device={device} onReady={() => setReady(true)} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
        {show3d && ready ? <span className="glass rounded-full px-2 py-1 text-[12px] font-semibold text-muted">{hint}</span> : <span />}
        {allowToggle && device?.webgl ? (
          <button
            type="button"
            className="glass tap pointer-events-auto min-h-11 rounded-full px-4 text-[13px] font-semibold text-text"
            onClick={() => {
              const next = !enabled;
              setEnabled(next);
              setReady(false);
              localStorage.setItem(PREF_KEY, next ? "zapnuto" : "vypnuto");
            }}
          >
            {enabled ? "Bez 3D" : "Zobrazit 3D"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
