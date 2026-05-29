import { useRef, forwardRef, useImperativeHandle } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, RoundedBox, Text } from "@react-three/drei";
import * as THREE from "three";
import { useCamera } from "../../../hooks/useCamera";
import PhysicsBody from "../shared/PhysicsBody";
import PhysicsScene from "../shared/PhysicsScene";
import "../shared/dice.css";

const faceData = [
  { value: 1, pos: [1.01, 0, 0] as const, rot: [0, Math.PI / 2, 0] as const },
  { value: 6, pos: [-1.01, 0, 0] as const, rot: [0, -Math.PI / 2, 0] as const },
  { value: 2, pos: [0, 1.01, 0] as const, rot: [-Math.PI / 2, 0, 0] as const },
  { value: 5, pos: [0, -1.01, 0] as const, rot: [Math.PI / 2, 0, 0] as const },
  { value: 3, pos: [0, 0, 1.01] as const, rot: [0, 0, 0] as const },
  { value: 4, pos: [0, 0, -1.01] as const, rot: [0, Math.PI, 0] as const },
];

const faceNormals = faceData.map((f) => ({
  value: f.value,
  normal: new THREE.Vector3(f.pos[0], f.pos[1], f.pos[2]).normalize(),
}));

function getD6Result(q: THREE.Quaternion): number {
  const up = new THREE.Vector3(0, 1, 0);
  let best = 2;
  let maxDot = -Infinity;
  for (const f of faceNormals) {
    const d = f.normal.clone().applyQuaternion(q).dot(up);
    if (d > maxDot) {
      maxDot = d;
      best = f.value;
    }
  }
  return best;
}

function D6Mesh() {
  return (
    <group>
      <RoundedBox args={[2, 2, 2]} radius={0.13} smoothness={4}>
        <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} />
      </RoundedBox>
      {faceData.map((face) => (
        <Text
          key={face.value}
          position={face.pos}
          rotation={face.rot}
          fontSize={0.75}
          color="#f5deb3"
          anchorX="center"
          anchorY="middle"
        >
          {face.value}
        </Text>
      ))}
    </group>
  );
}

export interface D6Handle {
  throwDie: () => void;
}

const D6 = forwardRef<D6Handle, { onRollComplete?: (v: number) => void }>(
  function D6({ onRollComplete }, ref) {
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
            <PhysicsBody
              colliderType="cuboid"
              onSettle={(v) => cbRef.current?.(v)}
              throwRef={throwRef}
              getResult={getD6Result}
            >
              <D6Mesh />
            </PhysicsBody>
          </PhysicsScene>
          <OrbitControls {...orbitProps} />
        </Canvas>
      </div>
    );
  },
);

export default D6;
