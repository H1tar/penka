"use client";
import { Html, RoundedBox } from "@react-three/drei";
import type { ReactNode } from "react";
import type { ItemKind } from "@/domain/catalog";
import { FABRICS, MATTRESS, MATTRESS_PIPING, METAL, WOOD } from "./materials";

type V3 = [number, number, number];

function Soft({ args, position, color, roughness = 0.95, sheen = 0.4, radius = 0.06, children }: { args: V3; position: V3; color: string; roughness?: number; sheen?: number; radius?: number; children?: ReactNode }) {
  return (
    <RoundedBox args={args} position={position} radius={Math.min(radius, args[0] / 2 - 0.001, args[1] / 2 - 0.001, args[2] / 2 - 0.001)} smoothness={4} castShadow receiveShadow>
      <meshPhysicalMaterial color={color} roughness={roughness} sheen={sheen} sheenRoughness={0.8} sheenColor="#ffffff" />
      {children}
    </RoundedBox>
  );
}

function Leg({ position, h = 0.1, r = 0.025, color = WOOD }: { position: V3; h?: number; r?: number; color?: string }) {
  return (
    <mesh position={position} castShadow>
      <cylinderGeometry args={[r, r * 0.8, h, 16]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

/** Popisek ukotvený k části modelu – čitelný, se sklem. */
export function Label({ position, children }: { position: V3; children: ReactNode }) {
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className="glass whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-semibold text-text shadow-[var(--shadow)]">{children}</span>
    </Html>
  );
}

export interface FurnitureProps {
  kind: ItemKind;
  params: Record<string, string>;
  showLabels?: boolean;
  /** Pro hru: vrací reference povrchů, na které se kreslí skvrny */
  surfaceSlot?: (part: "seat" | "back", size: { w: number; d: number; y: number; z: number }) => ReactNode;
}

export function Furniture(props: FurnitureProps) {
  switch (props.kind) {
    case "sofa":
      return <Sofa {...props} />;
    case "armchair":
      return <Armchair {...props} />;
    case "mattress":
      return <Mattress {...props} />;
    case "chair":
      return <Chair {...props} />;
    default:
      return <Other {...props} />;
  }
}

function fabricOf(params: Record<string, string>) {
  return FABRICS[params.material ?? "fabric"] ?? FABRICS.fabric!;
}

function Sofa({ params, showLabels, surfaceSlot }: FurnitureProps) {
  const corner = params.seats === "corner";
  const seats = corner ? 3 : Number(params.seats ?? 3);
  const f = fabricOf(params);
  const seatW = 0.62;
  const W = seats * seatW;
  const armW = 0.2;
  const total = W + armW * 2;
  const legs: V3[] = [
    [-total / 2 + 0.08, 0.05, 0.36],
    [total / 2 - 0.08, 0.05, 0.36],
    [-total / 2 + 0.08, 0.05, -0.36],
    [total / 2 - 0.08, 0.05, -0.36],
  ];
  return (
    <group position={[corner ? -0.35 : 0, 0, 0]}>
      <Soft args={[total, 0.24, 0.9]} position={[0, 0.22, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      {Array.from({ length: seats }, (_, i) => (
        <Soft key={i} args={[seatW - 0.02, 0.16, 0.68]} position={[-W / 2 + seatW / 2 + i * seatW, 0.42, 0.08]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.07} />
      ))}
      <Soft args={[total, 0.52, 0.22]} position={[0, 0.58, -0.34]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      {Array.from({ length: seats }, (_, i) => (
        <Soft key={i} args={[seatW - 0.04, 0.36, 0.16]} position={[-W / 2 + seatW / 2 + i * seatW, 0.68, -0.2]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.07} />
      ))}
      <Soft args={[armW, 0.5, 0.9]} position={[-W / 2 - armW / 2, 0.39, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      {!corner && <Soft args={[armW, 0.5, 0.9]} position={[W / 2 + armW / 2, 0.39, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />}
      {corner && (
        <>
          <Soft args={[0.86, 0.24, 1.05]} position={[W / 2 + 0.43 - 0.02, 0.22, 0.52]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
          <Soft args={[0.82, 0.16, 1.0]} position={[W / 2 + 0.43 - 0.02, 0.42, 0.5]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.07} />
          <Soft args={[armW, 0.5, 1.5]} position={[W / 2 + 0.86 + armW / 2 - 0.04, 0.39, 0.3]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
          <Soft args={[0.9, 0.52, 0.22]} position={[W / 2 + 0.43, 0.58, -0.34]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
        </>
      )}
      {legs.map((p, i) => (
        <Leg key={i} position={p} />
      ))}
      {surfaceSlot?.("seat", { w: W - 0.04, d: 0.64, y: 0.505, z: 0.08 })}
      {surfaceSlot?.("back", { w: W - 0.06, d: 0.34, y: 0.68, z: -0.118 })}
      {showLabels && (
        <>
          <Label position={[0, 0.62, 0.3]}>Sedák</Label>
          <Label position={[-W / 4, 0.98, -0.3]}>Opěradlo</Label>
          <Label position={[-W / 2 - armW / 2, 0.76, 0.2]}>Područka</Label>
          {corner && <Label position={[W / 2 + 0.45, 0.62, 0.8]}>Lenoška</Label>}
        </>
      )}
    </group>
  );
}

function Armchair({ params, showLabels, surfaceSlot }: FurnitureProps) {
  const f = fabricOf(params);
  const type = params.type ?? "classic";
  const W = 0.62;
  const backH = type === "wing" ? 0.78 : 0.52;
  return (
    <group>
      <Soft args={[W + 0.36, 0.24, 0.86]} position={[0, 0.24, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      <Soft args={[W - 0.02, 0.16, 0.66]} position={[0, 0.44, 0.08]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.07} />
      <Soft args={[W + 0.36, backH, 0.2]} position={[0, 0.36 + backH / 2, -0.33]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      <Soft args={[0.18, 0.48, 0.86]} position={[-W / 2 - 0.09, 0.4, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      <Soft args={[0.18, 0.48, 0.86]} position={[W / 2 + 0.09, 0.4, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
      {type === "wing" && (
        <>
          <Soft args={[0.14, 0.42, 0.3]} position={[-W / 2 - 0.09, 0.95, -0.22]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
          <Soft args={[0.14, 0.42, 0.3]} position={[W / 2 + 0.09, 0.95, -0.22]} color={f.color} roughness={f.roughness} sheen={f.sheen} />
        </>
      )}
      {type === "recliner" && <Soft args={[W - 0.04, 0.14, 0.42]} position={[0, 0.3, 0.62]} color={f.color} roughness={f.roughness} sheen={f.sheen} />}
      {[[-0.4, 0.36], [0.4, 0.36], [-0.4, -0.36], [0.4, -0.36]].map(([x, z], i) => (
        <Leg key={i} position={[x!, 0.05, z!]} />
      ))}
      {surfaceSlot?.("seat", { w: W - 0.06, d: 0.62, y: 0.525, z: 0.08 })}
      {showLabels && (
        <>
          <Label position={[0, 0.62, 0.32]}>Sedák</Label>
          <Label position={[0, 0.5 + backH, -0.3]}>Opěradlo</Label>
        </>
      )}
    </group>
  );
}

function Mattress({ params, showLabels, surfaceSlot }: FurnitureProps) {
  const w = Number(params.size ?? 90) / 100;
  const both = params.sides === "both";
  return (
    <group rotation={[0, -0.35, 0]}>
      <Soft args={[w, 0.22, 2]} position={[0, 0.13, 0]} color={MATTRESS} roughness={0.9} sheen={0.6} radius={0.08} />
      <mesh position={[0, 0.13, 0]}>
        <boxGeometry args={[w + 0.004, 0.012, 2.004]} />
        <meshStandardMaterial color={MATTRESS_PIPING} roughness={0.7} />
      </mesh>
      {Array.from({ length: Math.round(w * 4) }, (_, i) =>
        Array.from({ length: 8 }, (_, j) => (
          <mesh key={`${i}-${j}`} position={[-w / 2 + (i + 0.5) * (w / Math.round(w * 4)), 0.242, -1 + (j + 0.5) * 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.012, 12]} />
            <meshStandardMaterial color={MATTRESS_PIPING} roughness={0.8} />
          </mesh>
        )),
      )}
      {surfaceSlot?.("seat", { w: w - 0.06, d: 1.92, y: 0.242, z: 0 })}
      {showLabels && (
        <>
          <Label position={[0, 0.4, 0.3]}>{both ? "Horní i spodní strana" : "Horní strana"}</Label>
          <Label position={[w / 2, 0.2, -0.7]}>{`${params.size ?? 90} × 200 cm`}</Label>
        </>
      )}
    </group>
  );
}

function Chair({ params, showLabels, surfaceSlot }: FurnitureProps) {
  const type = params.type ?? "seat";
  const f = FABRICS.microfiber!;
  if (type === "office") {
    return (
      <group>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17]} rotation={[0, -a, 0]} castShadow>
              <boxGeometry args={[0.34, 0.035, 0.05]} />
              <meshStandardMaterial color={METAL} roughness={0.4} />
            </mesh>
          );
        })}
        <Leg position={[0, 0.25, 0]} h={0.38} r={0.03} color={METAL} />
        <Soft args={[0.5, 0.1, 0.48]} position={[0, 0.48, 0]} color="#4a4f57" roughness={0.9} />
        <Soft args={[0.46, 0.55, 0.08]} position={[0, 0.86, -0.24]} color="#4a4f57" roughness={0.9} />
        {surfaceSlot?.("seat", { w: 0.42, d: 0.4, y: 0.531, z: 0 })}
        {showLabels && <Label position={[0, 0.68, 0.2]}>Sedák a opěradlo</Label>}
      </group>
    );
  }
  return (
    <group>
      {[[-0.19, 0.19], [0.19, 0.19], [-0.19, -0.19], [0.19, -0.19]].map(([x, z], i) => (
        <Leg key={i} position={[x!, 0.22, z!]} h={0.44} r={0.02} />
      ))}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.46, 0.03, 0.46]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </mesh>
      <Soft args={[0.44, 0.07, 0.44]} position={[0, 0.5, 0]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.03} />
      {[-0.19, 0.19].map((x, i) => (
        <Leg key={i} position={[x, 0.72, -0.2]} h={0.5} r={0.018} />
      ))}
      {type === "seatBack" ? (
        <Soft args={[0.42, 0.3, 0.05]} position={[0, 0.82, -0.2]} color={f.color} roughness={f.roughness} sheen={f.sheen} radius={0.02} />
      ) : (
        <mesh position={[0, 0.88, -0.2]} castShadow>
          <boxGeometry args={[0.42, 0.12, 0.025]} />
          <meshStandardMaterial color={WOOD} roughness={0.6} />
        </mesh>
      )}
      {surfaceSlot?.("seat", { w: 0.38, d: 0.38, y: 0.536, z: 0 })}
      {showLabels && <Label position={[0, 0.66, 0.2]}>{type === "seatBack" ? "Sedák i opěradlo" : "Sedák"}</Label>}
    </group>
  );
}

function Other({ showLabels }: FurnitureProps) {
  return (
    <group>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.34, 0.42, 48]} />
        <meshPhysicalMaterial color="#b9a58c" roughness={0.9} sheen={0.6} sheenColor="#ffffff" />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.32, 0.04, 48]} />
        <meshPhysicalMaterial color="#a8937a" roughness={0.9} />
      </mesh>
      {showLabels && <Label position={[0, 0.7, 0]}>Popište a pošlete fotku</Label>}
    </group>
  );
}
