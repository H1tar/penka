"use client";
import { useSyncExternalStore } from "react";

export interface DeviceProfile {
  webgl: boolean;
  lowPower: boolean;
  coarsePointer: boolean;
  reducedMotion: boolean;
}

let cached: DeviceProfile | null = null;

/** Zjistí, co zařízení zvládne. Slabší telefon dostane jednodušší efekty, bez WebGL se 3D nevykreslí vůbec. */
export function detectDevice(): DeviceProfile {
  if (cached) return cached;
  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const lowPower = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 3 || Boolean(nav.connection?.saveData);
  cached = {
    webgl,
    lowPower,
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  return cached;
}

const noSubscribe = () => () => {};

/** Profil zařízení bez setState v efektu: na serveru a při hydrataci je null, v prohlížeči hned skutečná hodnota. */
export function useDevice(): DeviceProfile | null {
  return useSyncExternalStore(noSubscribe, detectDevice, () => null);
}

/** true až v prohlížeči (po hydrataci), na serveru false. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}
