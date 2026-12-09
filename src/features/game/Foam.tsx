"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { Color, InstancedMesh, Object3D, type Vector3 } from "three";

export interface FoamHandle {
  puff: (p: Vector3) => void;
}

const N = 60;
/** Bublinky pěny pod prstem – instancované, malá zátěž i na slabém telefonu. */
export const Foam = forwardRef<FoamHandle, { lowPower: boolean }>(function Foam({ lowPower }, ref) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const parts = useMemo(() => Array.from({ length: N }, () => ({ x: 0, y: -10, z: 0, life: 0, size: 0, vy: 0 })), []);
  const tmp = useMemo(() => new Object3D(), []);
  const cursor = useRef(0);

  useImperativeHandle(ref, () => ({
    puff(p) {
      const n = lowPower ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const q = parts[cursor.current++ % N]!;
        q.x = p.x + (Math.random() - 0.5) * 0.08;
        q.y = p.y + 0.01;
        q.z = p.z + (Math.random() - 0.5) * 0.08;
        q.life = 1;
        q.size = 0.012 + Math.random() * 0.02;
        q.vy = 0.05 + Math.random() * 0.08;
      }
      invalidate();
    },
  }));

  useFrame((_, dt) => {
    if (!mesh.current) return;
    let alive = false;
    parts.forEach((q, i) => {
      if (q.life > 0) {
        q.life = Math.max(0, q.life - dt * 1.4);
        q.y += q.vy * dt;
        alive = true;
      }
      const s = q.life > 0 ? q.size * (0.6 + (1 - q.life) * 0.8) : 0;
      tmp.position.set(q.x, q.y, q.z);
      tmp.scale.setScalar(s);
      tmp.updateMatrix();
      mesh.current!.setMatrixAt(i, tmp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (alive) invalidate();
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshPhysicalMaterial color={new Color("#ffffff")} transparent opacity={0.85} roughness={0.1} transmission={lowPower ? 0 : 0.3} />
    </instancedMesh>
  );
});
