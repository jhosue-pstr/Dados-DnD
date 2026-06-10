import { useRef, forwardRef, useImperativeHandle, useMemo, useCallback, Fragment } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, RoundedBox, Text } from "@react-three/drei";
import * as THREE from "three";
import { useCamera } from "../../../hooks/useCamera";
import PhysicsBody from "./PhysicsBody";
import PhysicsScene from "./PhysicsScene";
import { extractFaces, assignValues, buildGetResult } from "./diceUtils";
import "./dice.css";

export type DiceType = "D4" | "D6" | "D8" | "D10" | "D12" | "D20" | "D100";

interface DiceArenaProps {
  diceType: DiceType;
  count: number;
  onRollComplete: (value: number) => void;
}

export interface DiceArenaHandle {
  throwAll: () => void;
}

const RADIUS = 1.5;
const dataCache = new Map<string, {
  mesh: React.ReactNode;
  getResult: (q: THREE.Quaternion) => number;
  collider: "cuboid" | "hull";
}>();

function createD10Geometry(radius: number): THREE.BufferGeometry {
  const ringH = radius * (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5));
  const ringR = radius * 0.85;
  const verts: number[][] = [
    [0, radius, 0], [0, -radius, 0],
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

function assignD10Values(faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[]): number[] {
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
        pairs.push([i, j]); used.add(i); used.add(j); found = true; break;
      }
    }
    if (!found) { pairs.push([i, -1]); used.add(i); }
  }
  for (const p of pairs) {
    if (p[1] >= 0 && faces[p[0]].centroid.y < faces[p[1]].centroid.y) {
      const tmp = p[0]; p[0] = p[1]; p[1] = tmp;
    }
  }
  pairs.sort((a, b) =>
    Math.atan2(faces[a[0]].centroid.z, faces[a[0]].centroid.x) -
    Math.atan2(faces[b[0]].centroid.z, faces[b[0]].centroid.x)
  );
  for (let i = 0; i < pairs.length; i++) {
    const val = i * 2 + 1;
    result[pairs[i][0]] = val;
    if (pairs[i][1] >= 0) result[pairs[i][1]] = 11 - val;
  }
  return result;
}

const d10Geom = createD10Geometry(RADIUS * 0.6);
const d10Faces = extractFaces(d10Geom);
const d10Vals = assignD10Values(d10Faces);
const getD10Result = buildGetResult(d10Faces, d10Vals);
const d100TensLabels = d10Vals.map((v) => `${v === 10 ? 0 : v * 10}`);
const d100OnesLabels = d10Vals.map((v) => `${v === 10 ? 0 : v}`);

const d6FaceData = [
  { value: 1, pos: [1.01, 0, 0] as const, rot: [0, Math.PI / 2, 0] as const },
  { value: 6, pos: [-1.01, 0, 0] as const, rot: [0, -Math.PI / 2, 0] as const },
  { value: 2, pos: [0, 1.01, 0] as const, rot: [-Math.PI / 2, 0, 0] as const },
  { value: 5, pos: [0, -1.01, 0] as const, rot: [Math.PI / 2, 0, 0] as const },
  { value: 3, pos: [0, 0, 1.01] as const, rot: [0, 0, 0] as const },
  { value: 4, pos: [0, 0, -1.01] as const, rot: [0, Math.PI, 0] as const },
];

const d6FaceNormals = d6FaceData.map((f) => ({
  value: f.value,
  normal: new THREE.Vector3(f.pos[0], f.pos[1], f.pos[2]).normalize(),
}));

function getD6Result(q: THREE.Quaternion): number {
  const up = new THREE.Vector3(0, 1, 0);
  let best = 2, maxDot = -Infinity;
  for (const f of d6FaceNormals) {
    const d = f.normal.clone().applyQuaternion(q).dot(up);
    if (d > maxDot) { maxDot = d; best = f.value; }
  }
  return best;
}

function D6Mesh() {
  return (
    <group>
      <RoundedBox args={[2, 2, 2]} radius={0.13} smoothness={4}>
        <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} />
      </RoundedBox>
      {d6FaceData.map((face) => (
        <Text key={face.value} position={face.pos} rotation={face.rot} fontSize={0.75} color="#f5deb3" anchorX="center" anchorY="middle">
          {face.value}
        </Text>
      ))}
    </group>
  );
}

function PolyMesh({ geometry, faces, vals, scale = 1.15, fontSize = 0.55, doubleSide = false }: {
  geometry: THREE.BufferGeometry;
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[];
  vals: number[];
  scale?: number;
  fontSize?: number;
  doubleSide?: boolean;
}) {
  const up = new THREE.Vector3(0, 0, 1);
  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} side={doubleSide ? THREE.DoubleSide : undefined} />
      </mesh>
      {faces.map((face, i) => {
        const pos = face.centroid.clone().multiplyScalar(scale);
        const q = new THREE.Quaternion().setFromUnitVectors(up, face.normal);
        const e = new THREE.Euler().setFromQuaternion(q);
        return (
          <Text key={i} position={pos.toArray() as any} rotation={[e.x, e.y, e.z] as any} fontSize={fontSize} color="#f5deb3" anchorX="center" anchorY="middle" depthOffset={0.02}>
            {vals[i]}
          </Text>
        );
      })}
    </group>
  );
}

function D10Shape({ geometry, faces, values, color = "#7a0000" }: {
  geometry: THREE.BufferGeometry;
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[];
  values: string[];
  color?: string;
}) {
  const up = new THREE.Vector3(0, 0, 1);
  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {faces.map((face, i) => {
        const pos = face.centroid.clone().multiplyScalar(1.1);
        const q = new THREE.Quaternion().setFromUnitVectors(up, face.normal);
        const e = new THREE.Euler().setFromQuaternion(q);
        return (
          <Text key={i} position={pos.toArray() as any} rotation={[e.x, e.y, e.z] as any} fontSize={0.4} color="#f5deb3" anchorX="center" anchorY="middle">
            {values[i] ?? ""}
          </Text>
        );
      })}
    </group>
  );
}

function buildConfig(diceType: Exclude<DiceType, "D100">): {
  mesh: React.ReactNode;
  getResult: (q: THREE.Quaternion) => number;
  collider: "cuboid" | "hull";
} {
  switch (diceType) {
    case "D4": {
      const g = new THREE.TetrahedronGeometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignValues(faces, 4);
      const upResult = buildGetResult(faces, vals);
      return {
        mesh: <PolyMesh geometry={g} faces={faces} vals={vals} scale={1.35} fontSize={0.7} />,
        getResult: (q: THREE.Quaternion) => 5 - upResult(q),
        collider: "hull" as const,
      };
    }
    case "D6": {
      return {
        mesh: <D6Mesh />,
        getResult: getD6Result,
        collider: "hull" as const,
      };
    }
    case "D8": {
      const g = new THREE.OctahedronGeometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignValues(faces, 8);
      return {
        mesh: <PolyMesh geometry={g} faces={faces} vals={vals} scale={1.25} fontSize={0.55} />,
        getResult: buildGetResult(faces, vals),
        collider: "hull" as const,
      };
    }
    case "D10": {
      const g = createD10Geometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignD10Values(faces);
      return {
        mesh: <PolyMesh geometry={g} faces={faces} vals={vals} scale={1.08} fontSize={0.5} doubleSide />,
        getResult: buildGetResult(faces, vals),
        collider: "hull" as const,
      };
    }
    case "D12": {
      const g = new THREE.DodecahedronGeometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignValues(faces, 12);
      return {
        mesh: <PolyMesh geometry={g} faces={faces} vals={vals} scale={1.25} fontSize={0.5} />,
        getResult: buildGetResult(faces, vals),
        collider: "hull" as const,
      };
    }
    case "D20": {
      const g = new THREE.IcosahedronGeometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignValues(faces, 20);
      return {
        mesh: <PolyMesh geometry={g} faces={faces} vals={vals} scale={1.25} fontSize={0.55} />,
        getResult: buildGetResult(faces, vals),
        collider: "hull" as const,
      };
    }
  }
}

const DiceArena = forwardRef<DiceArenaHandle, DiceArenaProps>(
  function DiceArena({ diceType, count, onRollComplete }, ref) {
    const { cameraProps, orbitProps, shadowProps } = useCamera();
    const throwFns = useRef<(() => void)[]>([]);
    const cbRef = useRef(onRollComplete);
    cbRef.current = onRollComplete;
    const d100Pending = useRef<Map<number, { tens?: number; ones?: number }>>(new Map());

    // Limpiar funciones viejas antes de registrar las nuevas de este render
    throwFns.current = [];

    useImperativeHandle(ref, () => ({
      throwAll: () => {
        d100Pending.current.clear();
        throwFns.current.forEach((fn) => fn());
      },
    }));

    const registerThrow = useCallback((fn: () => void) => {
      throwFns.current.push(fn);
    }, []);

    const onD100Settle = useCallback((pairIdx: number, role: "tens" | "ones", value: number) => {
      const entry = d100Pending.current.get(pairIdx) ?? {};
      entry[role] = value;
      d100Pending.current.set(pairIdx, entry);
      if (entry.tens !== undefined && entry.ones !== undefined) {
        const tens = entry.tens === 10 ? 0 : entry.tens * 10;
        const ones = entry.ones === 10 ? 0 : entry.ones;
        const result = tens + ones;
        cbRef.current?.(result === 0 ? 100 : result);
        d100Pending.current.delete(pairIdx);
      }
    }, []);

    if (diceType === "D100") {
      return (
        <div className="dice-wrapper">
          <Canvas camera={cameraProps} {...shadowProps}>
            <PhysicsScene>
              {Array.from({ length: count }, (_, pairIdx) => (
                <Fragment key={pairIdx}>
                  <PhysicsBody
                    colliderType="hull"
                    onSettle={(v) => onD100Settle(pairIdx, "tens", v)}
                    getResult={getD10Result}
                    registerThrow={registerThrow}
                  >
                    <D10Shape geometry={d10Geom} faces={d10Faces} values={d100TensLabels} color="#7a0000" />
                  </PhysicsBody>
                  <PhysicsBody
                    colliderType="hull"
                    onSettle={(v) => onD100Settle(pairIdx, "ones", v)}
                    getResult={getD10Result}
                    registerThrow={registerThrow}
                  >
                    <D10Shape geometry={d10Geom} faces={d10Faces} values={d100OnesLabels} color="#1a1a5c" />
                  </PhysicsBody>
                </Fragment>
              ))}
            </PhysicsScene>
            <OrbitControls {...orbitProps} />
          </Canvas>
        </div>
      );
    }

    const config = useMemo(() => {
      const key = diceType;
      let entry = dataCache.get(key);
      if (!entry) {
        entry = buildConfig(diceType);
        dataCache.set(key, entry);
      }
      return entry;
    }, [diceType]);

    return (
      <div className="dice-wrapper">
        <Canvas camera={cameraProps} {...shadowProps}>
          <PhysicsScene>
            {Array.from({ length: count }, (_, i) => (
              <PhysicsBody
                key={i}
                colliderType={config.collider}
                onSettle={(v) => cbRef.current?.(v)}
                getResult={config.getResult}
                registerThrow={registerThrow}
              >
                {config.mesh}
              </PhysicsBody>
            ))}
          </PhysicsScene>
          <OrbitControls {...orbitProps} />
        </Canvas>
      </div>
    );
  },
);

export default DiceArena;
