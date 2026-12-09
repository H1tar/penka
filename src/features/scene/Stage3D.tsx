"use client";
import { Bounds, OrbitControls, useBounds } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Box3, CanvasTexture, SRGBColorSpace, Vector3, type Group } from "three";
import type { ItemKind } from "@/domain/catalog";
import { useTheme } from "@/ui/Preferences";
import type { DeviceProfile } from "./device";
import { Furniture, type FurnitureProps } from "./Furniture";

/** Menší kusy nábytku nechceme „nafouknout“ přes celou scénu. */
const MARGIN: Record<ItemKind, number> = { sofa: 1.15, mattress: 1.2, armchair: 1.5, chair: 2, other: 2.4 };

export interface Stage3DProps {
  kind: ItemKind;
  params: Record<string, string>;
  device: DeviceProfile;
  showLabels?: boolean;
  interactive?: boolean;
  surfaceSlot?: FurnitureProps["surfaceSlot"];
  onReady?: () => void;
  children?: ReactNode;
}

/** Po změně modelu znovu zaměří kameru tak, aby byl celý vidět. */
function Refit({ deps }: { deps: string }) {
  const bounds = useBounds();
  useEffect(() => {
    bounds.refresh().clip().fit();
  }, [deps, bounds]);
  return null;
}

/** Jediný „orchestrovaný“ pohyb: model při změně měkce naskočí (pružina). */
function Appear({ deps, children, reduced }: { deps: string; children: ReactNode; reduced: boolean }) {
  const ref = useRef<Group>(null);
  const t = useRef(1);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    t.current = reduced ? 1 : 0;
    invalidate();
  }, [deps, reduced, invalidate]);
  useFrame((_, dt) => {
    if (!ref.current || t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 2.6);
    const x = t.current;
    // tlumená pružina: překmit ~4 %
    const s = 1 - Math.exp(-6 * x) * Math.cos(8 * x) * 0.12 - (1 - x) * 0.04;
    ref.current.scale.setScalar(0.92 + 0.08 * Math.min(1.04, s));
    ref.current.position.y = (1 - Math.min(1, s)) * 0.08;
    invalidate();
  });
  return <group ref={ref}>{children}</group>;
}

/** Měkký stín pod půdorysem modelu: jedna textura, žádné přepočty za běhu, funguje i na slabých telefonech. */
function FootShadow({ target, deps, opacity }: { target: RefObject<Group | null>; deps: string; opacity: number }) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.45, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  const [size, setSize] = useState<[number, number, number, number]>([1, 1, 0, 0]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!target.current) return;
      const box = new Box3().setFromObject(target.current);
      const dim = box.getSize(new Vector3());
      const mid = box.getCenter(new Vector3());
      setSize([dim.x * 1.35, dim.z * 1.6, mid.x, mid.z]);
      invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [deps, target, invalidate]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[size[2], 0.002, size[3]]} scale={[size[0], size[1], 1]} renderOrder={-1}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function Stage3D({ kind, params, device, showLabels = true, interactive = true, surfaceSlot, onReady, children }: Stage3DProps) {
  const theme = useTheme();
  const deps = `${kind}:${JSON.stringify(params)}`;
  const model = useRef<Group>(null);
  return (
    <Canvas
      frameloop="demand"
      dpr={device.lowPower ? [1, 1.25] : [1, 2]}
      gl={{ antialias: !device.lowPower, alpha: true, powerPreference: device.lowPower ? "low-power" : "default" }}
      camera={{ position: [2.4, 1.7, 3.2], fov: 32, near: 0.1, far: 50 }}
      onCreated={() => onReady?.()}
      aria-label="Trojrozměrný náhled nábytku"
      role="img"
    >
      <ambientLight intensity={theme === "dark" ? 0.35 : 0.45} />
      <hemisphereLight args={["#ffffff", theme === "dark" ? "#1a2430" : "#d9d0c2", 0.5]} />
      <directionalLight position={[3, 5, 4]} intensity={theme === "dark" ? 1.6 : 1.9} />
      <directionalLight position={[-4, 3, -2]} intensity={0.4} color="#cfe3f5" />
      <Bounds key={kind} fit clip observe margin={MARGIN[kind]} maxDuration={0.6}>
        <Refit deps={deps} />
        <Appear deps={deps} reduced={device.reducedMotion}>
          <group ref={model}>
            <Furniture kind={kind} params={params} showLabels={showLabels} surfaceSlot={surfaceSlot} />
          </group>
        </Appear>
      </Bounds>
      <FootShadow target={model} deps={deps} opacity={theme === "dark" ? 0.75 : 0.32} />
      {children}
      <OrbitControls
        makeDefault
        enabled={interactive}
        enablePan={false}
        enableZoom={device.coarsePointer}
        enableDamping={!device.lowPower}
        minPolarAngle={0.5}
        maxPolarAngle={1.45}
        minDistance={1.2}
        maxDistance={8}
        rotateSpeed={0.8}
      />
    </Canvas>
  );
}
