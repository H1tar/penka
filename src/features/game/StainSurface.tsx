"use client";
/* Plátno se skvrnami a jeho textura se mění přímo při stírání; je to záměr (žádný React stav na každý pohyb prstu). */
/* eslint-disable react-hooks/immutability */
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, SRGBColorSpace, type Vector3 } from "three";

const SIZE = 256;
const STAINS = [
  { c: "92,62,34", a: 0.75 }, // káva
  { c: "110,28,52", a: 0.6 }, // víno
  { c: "70,70,70", a: 0.45 }, // prach
  { c: "120,96,40", a: 0.55 }, // mastnota
];

export interface SurfaceHandle {
  /** podíl zbývající špíny 0–1 */
  remaining: () => number;
}

interface Props {
  seed: number;
  width: number;
  depth: number;
  position: [number, number, number];
  vertical?: boolean;
  count: number;
  brush: number;
  register: (h: SurfaceHandle) => () => void;
  onScrub: (point: Vector3) => void;
  enabled: boolean;
}

function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Skvrny nakreslené do textury, která leží přímo na povrchu sedáku/opěradla.
 * Drhnutí maže pixely textury (UV souřadnice z raycastu) → špína je „přilepená“ k povrchu i při otáčení.
 */
export function StainSurface({ seed, width, depth, position, vertical, count, brush, register, onScrub, enabled }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const { canvas, ctx, texture, initial } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = Math.max(64, Math.round((SIZE * depth) / width));
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
      const s = STAINS[Math.floor(r() * STAINS.length)]!;
      const x = canvas.width * (0.12 + r() * 0.76);
      const y = canvas.height * (0.15 + r() * 0.7);
      const rad = canvas.height * (0.12 + r() * 0.14);
      for (let k = 0; k < 4; k++) {
        const ox = x + (r() - 0.5) * rad * 0.8;
        const oy = y + (r() - 0.5) * rad * 0.8;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad * (0.5 + r() * 0.5));
        g.addColorStop(0, `rgba(${s.c},${s.a})`);
        g.addColorStop(0.7, `rgba(${s.c},${s.a * 0.6})`);
        g.addColorStop(1, `rgba(${s.c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { canvas, ctx, texture, initial: alphaSum(ctx, canvas) };
  }, [seed, width, depth, count]);

  useEffect(() => register({ remaining: () => (initial ? alphaSum(ctx, canvas) / initial : 0) }), [register, ctx, canvas, initial]);
  useEffect(() => () => texture.dispose(), [texture]);

  const last = useRef<{ x: number; y: number } | null>(null);
  function scrub(e: ThreeEvent<PointerEvent>) {
    if (!enabled || !e.uv) return;
    if (e.pointerType === "mouse" && e.buttons !== 1) return;
    e.stopPropagation();
    const x = e.uv.x * canvas.width;
    const y = (1 - e.uv.y) * canvas.height;
    const r = canvas.width * brush;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const from = last.current ?? { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (r / 3)));
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    last.current = { x, y };
    texture.needsUpdate = true;
    onScrub(e.point);
    invalidate();
  }

  return (
    <mesh
      position={position}
      rotation={vertical ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
      onPointerDown={(e) => {
        last.current = null;
        (e.target as Element | null)?.setPointerCapture?.(e.pointerId);
        scrub(e);
      }}
      onPointerMove={scrub}
      onPointerUp={() => (last.current = null)}
      onPointerLeave={() => (last.current = null)}
    >
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} roughness={0.95} />
    </mesh>
  );
}

function alphaSum(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let s = 0;
  for (let i = 3; i < d.length; i += 16) s += d[i]!;
  return s;
}
