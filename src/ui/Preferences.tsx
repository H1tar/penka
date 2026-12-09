"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { setSoundsEnabled, soundsEnabled, play } from "./sounds";
import { cn } from "@/lib/cn";

type Theme = "light" | "dark";
const THEME_KEY = "penka:motiv";

/** Skript do <head>: nastaví motiv dřív, než se stránka vykreslí (bez probliknutí). */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(!t){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;

function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribeTheme,
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem(THEME_KEY, next);
        play("cvak");
      }}
      aria-label={next === "dark" ? "Zapnout tmavý režim" : "Zapnout světlý režim"}
      title={next === "dark" ? "Tmavý režim" : "Světlý režim"}
      className={cn("tap flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-2", className)}
    >
      {theme === "dark" ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      )}
    </button>
  );
}

export function SoundToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const sync = () => setOn(soundsEnabled());
    sync();
    window.addEventListener("penka:zvuky", sync);
    return () => window.removeEventListener("penka:zvuky", sync);
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        setSoundsEnabled(!on);
        if (!on) play("bublinka");
      }}
      aria-pressed={on}
      aria-label={on ? "Vypnout zvuky" : "Zapnout zvuky"}
      title={on ? "Zvuky zapnuté" : "Zvuky vypnuté"}
      className={cn("tap flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-2", className)}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9 5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}
