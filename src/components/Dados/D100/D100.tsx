import { useRef, forwardRef, useImperativeHandle, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { useCamera } from "../../../hooks/useCamera";
import PhysicsBody from "../shared/PhysicsBody";
import PhysicsScene from "../shared/PhysicsScene";
import "../shared/dice.css";

function createD10Geometry(radius: number): THREE.BufferGeometry {
  const ringH = radius * (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5));
  const ringR = radius * 0.85;
  const verts: number[][] = [
    [0, radius, 0],
    [0, -radius, 0],
  ];
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    verts.push([ringR * Math.cos(a), ringH, ringR * Math.sin(a)]);
  }
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5 + Math.PI / 5;
    verts.push([ringR * Math.cos(a), -ringH, ringR * Math.sin(a)]);
  }
  const positions = new Float32Array(verts.flat());
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const idx: number[] = [];
  for (let i = 0; i < 5; i++) {
    const next = (i + 1) % 5;
    const u = 2 + i, un = 2 + next, l = 7 + i, ln = 7 + next;
    idx.push(0, u, l, 0, l, un);
    idx.push(1, l, un, 1, un, ln);
  }
  geom.setIndex(idx);
  geom.computeVertexNormals();
  return geom;
}

function D10Shape({
  position,
  values,
}: {
  position: [number, number, number];
  values: string[];
}) {
  const comp = useMemo(() => {
    const g = createD10Geometry(0.9);
    const up = new THREE.Vector3(0, 0, 1);
    const posAttr = g.getAttribute("position");
    const idx = g.getIndex();
    if (!idx) return null;

    const centroids: { pos: THREE.Vector3; normal: THREE.Vector3 }[] = [];
    for (let i = 0; i < idx.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(posAttr, idx.getX(i));
      const b = new THREE.Vector3().fromBufferAttribute(posAttr, idx.getX(i + 1));
      const c = new THREE.Vector3().fromBufferAttribute(posAttr, idx.getX(i + 2));
      const cent = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
      const e1 = new THREE.Vector3().copy(b).sub(a);
      const e2 = new THREE.Vector3().copy(c).sub(a);
      const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
      if (n.dot(cent.clone().normalize()) < 0) n.negate();
      centroids.push({ pos: cent, normal: n });
    }

    const grouped: { pos: THREE.Vector3; normal: THREE.Vector3 }[] = [];
    const used = new Set<number>();
    for (let i = 0; i < centroids.length; i++) {
      if (used.has(i)) continue;
      used.add(i);
      const avgPos = centroids[i].pos.clone();
      let count = 1;
      for (let j = i + 1; j < centroids.length; j++) {
        if (used.has(j)) continue;
        if (centroids[j].normal.dot(centroids[i].normal) > 0.99) {
          used.add(j);
          avgPos.add(centroids[j].pos);
          count++;
        }
      }
      grouped.push({ pos: avgPos.divideScalar(count), normal: centroids[i].normal });
    }

    return (
      <group position={position}>
        <mesh>
          <bufferGeometry {...g} />
          <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {grouped.map((face, i) => {
          const pos = face.pos.clone().multiplyScalar(1.1);
          const q = new THREE.Quaternion().setFromUnitVectors(up, face.normal);
          const e = new THREE.Euler().setFromQuaternion(q);
          return (
            <Text
              key={i}
              position={pos.toArray() as any}
              rotation={[e.x, e.y, e.z] as any}
              fontSize={0.4}
              color="#f5deb3"
              anchorX="center"
              anchorY="middle"
            >
              {values[i] ?? ""}
            </Text>
          );
        })}
      </group>
    );
  }, []);

  return comp;
}

const tensValues = Array.from({ length: 10 }, (_, i) => `${i * 10}`);
const onesValues = Array.from({ length: 10 }, (_, i) => `${i}`);

function D100Mesh() {
  return (
    <group>
      <D10Shape position={[-1.2, 0, 0]} values={tensValues} />
      <D10Shape position={[1.2, 0, 0]} values={onesValues} />
    </group>
  );
}

function getD100Result(_q: THREE.Quaternion): number {
  return Math.floor(Math.random() * 100) + 1;
}

export interface D100Handle {
  throwDie: () => void;
}

const D100 = forwardRef<D100Handle, { onRollComplete?: (v: number) => void }>(
  function D100({ onRollComplete }, ref) {
    const throwRef = useRef<(() => void) | null>(null);
    const cbRef = useRef(onRollComplete);
    cbRef.current = onRollComplete;

    const { cameraProps, orbitProps, shadowProps } = useCamera();

    useImperativeHandle(ref, () => ({
      throwDie: () => throwRef.current?.(),
    }));

    return (
      <div className="dice-wrapper">
        <Canvas camera={cameraProps} {...shadowProps}>
          <PhysicsScene>
            <PhysicsBody colliderType="hull" onSettle={(v) => cbRef.current?.(v)} throwRef={throwRef} getResult={getD100Result}>
              <D100Mesh />
            </PhysicsBody>
          </PhysicsScene>
          <OrbitControls {...orbitProps} />
        </Canvas>
      </div>
    );
  },
);

export default D100;
