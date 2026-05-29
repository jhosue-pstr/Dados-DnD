import { useRef, forwardRef, useImperativeHandle, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { useCamera } from "../../../hooks/useCamera";
import PhysicsBody from "../shared/PhysicsBody";
import PhysicsScene from "../shared/PhysicsScene";
import { extractFaces, buildGetResult } from "../shared/diceUtils";
import "../shared/dice.css";

const RADIUS = 1.5;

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
    const u = 2 + i;
    const un = 2 + next;
    const l = 7 + i;
    const ln = 7 + next;

    idx.push(0, u, l, 0, l, un);
    idx.push(1, l, un, 1, un, ln);
  }

  geom.setIndex(idx);
  geom.computeVertexNormals();
  return geom;
}

function assignD10Values(
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[],
): number[] {
  const n = faces.length;
  const result = new Array(n).fill(0);
  const pairs: [number, number][] = [];
  const used = new Set<number>();

  for (let i = 0; i < n; i++) {
    if (used.has(i)) continue;
    let found = false;
    for (let j = i + 1; j < n; j++) {
      if (used.has(j)) continue;
      if (faces[i].normal.dot(faces[j].normal) < -0.99) {
        pairs.push([i, j]);
        used.add(i);
        used.add(j);
        found = true;
        break;
      }
    }
    if (!found) {
      pairs.push([i, -1]);
      used.add(i);
    }
  }

  for (const p of pairs) {
    if (p[1] >= 0 && faces[p[0]].centroid.y < faces[p[1]].centroid.y) {
      const tmp = p[0];
      p[0] = p[1];
      p[1] = tmp;
    }
  }

  pairs.sort((a, b) => {
    const aa = Math.atan2(faces[a[0]].centroid.z, faces[a[0]].centroid.x);
    const ab = Math.atan2(faces[b[0]].centroid.z, faces[b[0]].centroid.x);
    return aa - ab;
  });

  for (let i = 0; i < pairs.length; i++) {
    const val = i * 2 + 1;
    result[pairs[i][0]] = val;
    if (pairs[i][1] >= 0) {
      result[pairs[i][1]] = 11 - val;
    }
  }

  return result;
}

function D10Mesh({
  g,
  faces,
  vals,
}: {
  g: THREE.BufferGeometry;
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[];
  vals: number[];
}) {
  const comp = useMemo(() => {
    const up = new THREE.Vector3(0, 0, 1);
    return (
      <group>
        <mesh geometry={g}>
          <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {faces.map((face, i) => {
          const pos = face.centroid.clone().add(face.normal.clone().multiplyScalar(0.15));
          const q = new THREE.Quaternion().setFromUnitVectors(up, face.normal);
          const e = new THREE.Euler().setFromQuaternion(q);
          return (
            <Text
              key={i}
              position={pos.toArray() as any}
              rotation={[e.x, e.y, e.z] as any}
              fontSize={0.5}
              color="#f5deb3"
              anchorX="center"
              anchorY="middle"
            >
              {vals[i]}
            </Text>
          );
        })}
      </group>
    );
  }, []);

  return comp;
}

export interface D10Handle {
  throwDie: () => void;
}

const D10 = forwardRef<D10Handle, { onRollComplete?: (v: number) => void }>(
  function D10({ onRollComplete }, ref) {
    const throwRef = useRef<(() => void) | null>(null);
    const cbRef = useRef(onRollComplete);
    cbRef.current = onRollComplete;

    const { cameraProps, orbitProps, shadowProps } = useCamera();

    const d10Data = useMemo(() => {
      const g = createD10Geometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignD10Values(faces);
      const getResult = buildGetResult(faces, vals);
      return { g, faces, vals, getResult };
    }, []);

    useImperativeHandle(ref, () => ({
      throwDie: () => throwRef.current?.(),
    }));

    return (
      <div className="dice-wrapper">
        <Canvas camera={cameraProps} {...shadowProps}>
          <PhysicsScene>
            <PhysicsBody colliderType="hull" onSettle={(v) => cbRef.current?.(v)} throwRef={throwRef} getResult={d10Data.getResult}>
              <D10Mesh g={d10Data.g} faces={d10Data.faces} vals={d10Data.vals} />
            </PhysicsBody>
          </PhysicsScene>
          <OrbitControls {...orbitProps} />
        </Canvas>
      </div>
    );
  },
);

export default D10;
