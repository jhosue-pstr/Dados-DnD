import { useRef, forwardRef, useImperativeHandle, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { useCamera } from "../../../hooks/useCamera";
import PhysicsBody from "../shared/PhysicsBody";
import PhysicsScene from "../shared/PhysicsScene";
import { extractFaces, assignValues, buildGetResult } from "../shared/diceUtils";
import "../shared/dice.css";

const RADIUS = 1.5;

function D4Mesh() {
  const comp = useMemo(() => {
    const g = new THREE.TetrahedronGeometry(RADIUS);
    const faces = extractFaces(g);
    const vals = assignValues(faces, 4);
    const up = new THREE.Vector3(0, 0, 1);

    return (
      <group>
        <mesh>
          <tetrahedronGeometry args={[RADIUS]} />
          <meshStandardMaterial color="#7a0000" roughness={0.35} metalness={0.4} />
        </mesh>
        {faces.map((face, i) => {
          const pos = face.centroid.clone().multiplyScalar(1.2);
          const q = new THREE.Quaternion().setFromUnitVectors(up, face.normal);
          const e = new THREE.Euler().setFromQuaternion(q);
          return (
            <Text
              key={i}
              position={pos.toArray() as any}
              rotation={[e.x, e.y, e.z] as any}
              fontSize={0.7}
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

export interface D4Handle {
  throwDie: () => void;
}

const D4 = forwardRef<D4Handle, { onRollComplete?: (v: number) => void }>(
  function D4({ onRollComplete }, ref) {
    const throwRef = useRef<(() => void) | null>(null);
    const cbRef = useRef(onRollComplete);
    cbRef.current = onRollComplete;

    const { cameraProps, orbitProps, shadowProps } = useCamera();
    const getResult = useMemo(() => {
      const g = new THREE.TetrahedronGeometry(RADIUS);
      const faces = extractFaces(g);
      const vals = assignValues(faces, 4);
      const upResult = buildGetResult(faces, vals);
      return (q: THREE.Quaternion) => 5 - upResult(q);
    }, []);

    useImperativeHandle(ref, () => ({
      throwDie: () => throwRef.current?.(),
    }));

    return (
      <div className="dice-wrapper">
        <Canvas camera={cameraProps} {...shadowProps}>
          <PhysicsScene>
            <PhysicsBody colliderType="hull" onSettle={(v) => cbRef.current?.(v)} throwRef={throwRef} getResult={getResult}>
              <D4Mesh />
            </PhysicsBody>
          </PhysicsScene>
          <OrbitControls {...orbitProps} />
        </Canvas>
      </div>
    );
  },
);

export default D4;
