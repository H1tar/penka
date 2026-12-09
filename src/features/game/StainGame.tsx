"use client";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Vector3 } from "three";
import { formatCZK, formatDate } from "@/lib/format";
import { useDevice } from "@/features/scene/device";
import { Poster } from "@/features/scene/Poster";
import { Button } from "@/ui/Button";
import { play } from "@/ui/sounds";
import { Foam, type FoamHandle } from "./Foam";
import { StainSurface, type SurfaceHandle } from "./StainSurface";

const Stage3D = dynamic(() => import("@/features/scene/Stage3D"), { ssr: false });

interface Props {
  token: string;
  winThreshold: number;
  bonus: { enabled: boolean; amount: number };
}

type Result = { code: string; amount: number; expiresAt: string; alreadyClaimed: boolean } | { error: string } | null;

export function StainGame({ token, winThreshold, bonus }: Props) {
  const device = useDevice();
  const [progress, setProgress] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [round, setRound] = useState(1);
  const surfaces = useRef(new Set<SurfaceHandle>());
  const foam = useRef<FoamHandle>(null);

  const register = useCallback((h: SurfaceHandle) => {
    surfaces.current.add(h);
    return () => surfaces.current.delete(h);
  }, []);

  const onScrub = useCallback(
    (p: Vector3) => {
      setStartedAt((s) => s ?? Date.now());
      foam.current?.puff(p);
      play("pena");
    },
    [],
  );

  // průběžné měření čistoty
  useEffect(() => {
    if (won) return;
    const t = setInterval(() => {
      const list = [...surfaces.current];
      if (!list.length) return;
      const remaining = list.reduce((s, h) => s + h.remaining(), 0) / list.length;
      const p = Math.round((1 - remaining) * 100);
      setProgress(p);
      if (startedAt) setElapsed(Math.floor((Date.now() - startedAt) / 1000));
      if (p >= winThreshold) {
        setWon(true);
        play("cink");
      }
    }, 250);
    return () => clearInterval(t);
  }, [won, startedAt, winThreshold]);

  useEffect(() => {
    if (!won || !bonus.enabled) return;
    fetch("/api/game/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then((r) => r.json().then((j) => (r.ok ? j : { error: j.error ?? "Bonus se nepodařilo vydat." })))
      .then(setResult)
      .catch(() => setResult({ error: "Bonus se nepodařilo vydat. Zkuste stránku obnovit." }));
  }, [won, bonus.enabled, token]);

  const surfaceSlot = useCallback(
    (part: "seat" | "back", s: { w: number; d: number; y: number; z: number }) => (
      <StainSurface
        key={`${part}-${round}`}
        seed={round * 7 + (part === "seat" ? 1 : 2)}
        width={s.w}
        depth={s.d}
        position={[0, s.y, s.z]}
        vertical={part === "back"}
        count={part === "seat" ? 6 : 3}
        brush={0.07}
        register={register}
        onScrub={onScrub}
        enabled={!won}
      />
    ),
    [round, register, onScrub, won],
  );

  const mm = String(Math.floor(elapsed / 60));
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-16 pt-6">
      <div className="flex items-center gap-2">
        <Link href={`/objednavka/${token}`} className="tap flex size-11 items-center justify-center rounded-full bg-surface" aria-label="Zpět na objednávku">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <div>
          <h1 className="text-[24px]">Pěnová výzva</h1>
          <p className="text-[14px] text-muted">Přejeďte prstem nebo myší po skvrnách.</p>
        </div>
      </div>

      <div className="stage-bg relative h-[min(360px,52svh)] touch-none overflow-hidden rounded-[20px] sm:h-[480px]">
        {device?.webgl ? (
          <Stage3D kind="sofa" params={{ seats: "3", material: "fabric" }} device={device} showLabels={false} interactive={false} surfaceSlot={surfaceSlot}>
            <Foam ref={foam} lowPower={device.lowPower} />
          </Stage3D>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-text">
            <Poster kind="sofa" className="h-40 w-full" />
            <p className="text-[15px] text-muted">{device ? "Tohle zařízení neumí 3D grafiku, hra se proto nedá spustit. Objednávka tím nijak neutrpí." : "Načítám…"}</p>
          </div>
        )}
        {won && (
          <motion.div
            className="glass absolute inset-x-4 bottom-4 rounded-[20px] p-4"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
          >
            <p className="text-[20px] font-semibold">Vyčištěno za {mm}:{ss}!</p>
            {!bonus.enabled ? (
              <p className="text-[15px] text-muted">Takhle pečlivě to uděláme i u vás doma.</p>
            ) : !result ? (
              <p className="text-[15px] text-muted">Připravujeme váš bonus…</p>
            ) : "error" in result ? (
              <p className="text-[15px] text-muted">{result.error}</p>
            ) : (
              <div className="mt-2 flex flex-col gap-2">
                <p className="text-[15px]">
                  {result.alreadyClaimed ? "Bonus za tuto objednávku už máte:" : "Váš bonus na příští objednávku:"} <span className="font-semibold">{formatCZK(result.amount)}</span>, platí do {formatDate(result.expiresAt)}.
                </p>
                <div className="flex items-center gap-2">
                  <code className="tabular flex-1 rounded-[12px] bg-surface px-4 py-2 text-center text-[20px] font-semibold tracking-wider">{result.code}</code>
                  <Button variant="secondary" onClick={() => navigator.clipboard.writeText(result.code).then(() => play("cvak"))}>
                    Kopírovat
                  </Button>
                </div>
                <p className="text-[13px] text-muted">Kód zadejte při příští objednávce. Platí pro telefon z této objednávky.</p>
              </div>
            )}
          </motion.div>
        )}
      </div>

      <div className="card flex flex-col gap-2 p-4" aria-live="polite">
        <div className="flex justify-between text-[15px] font-semibold">
          <span>Vyčištěno {Math.min(progress, 100)} %</span>
          <span className="tabular text-muted">{mm}:{ss}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Průběh čištění">
          <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${Math.min(100, (progress / winThreshold) * 100)}%` }} transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }} />
        </div>
        <p className="text-[13px] text-muted">Cíl: {winThreshold} % skvrn.{bonus.enabled ? ` Odměna: sleva ${formatCZK(bonus.amount)} na příští objednávku.` : ""}</p>
      </div>
      {won && (
        <Button variant="secondary" onClick={() => { setWon(false); setProgress(0); setStartedAt(null); setElapsed(0); setRound((r) => r + 1); }}>
          Hrát znovu
        </Button>
      )}
      <p className="px-2 text-[13px] text-muted">Hra je jen pro radost. Vaše poptávka je už odeslaná a hraní ji nijak neovlivní.</p>
    </div>
  );
}
