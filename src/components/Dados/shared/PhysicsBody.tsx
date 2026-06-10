import { useRef, useCallback, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";

interface PhysicsBodyProps {
  children: React.ReactNode;
  colliderType?: "cuboid" | "hull" | "trimesh";
  onSettle: (value: number) => void;
  throwRef?: React.MutableRefObject<(() => void) | null>;
  getResult: (q: THREE.Quaternion) => number;
  registerThrow?: (fn: () => void) => void;
}

export default function PhysicsBody({
  children,
  colliderType = "hull",
  onSettle,
  throwRef,
  getResult,
  registerThrow,
}: PhysicsBodyProps) {
  const rb = useRef<RapierRigidBody>(null);
  const settled = useRef(true);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, []);

  const throwDie = useCallback(() => {
    if (!rb.current) return;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    const spawnX = (Math.random() - 0.5) * 16;
    const spawnZ = (Math.random() - 0.5) * 16;
    const angle = Math.random() * Math.PI * 2;
    const force = 4 + Math.random() * 4;

    rb.current.setTranslation({ x: spawnX, y: 10, z: spawnZ }, true);
    rb.current.setRotation(
      {
        x: Math.random(),
        y: Math.random(),
        z: Math.random(),
        w: Math.random(),
      },
      true,
    );
    rb.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
    rb.current.applyImpulse(
      {
        x: Math.cos(angle) * force,
        y: 6 + Math.random() * 2,
        z: Math.sin(angle) * force,
      },
      true,
    );
    rb.current.applyTorqueImpulse(
      {
        x: (Math.random() - 0.5) * 20,
        y: (Math.random() - 0.5) * 20,
        z: (Math.random() - 0.5) * 20,
      },
      true,
    );
    settled.current = false;

    // Timeout de respaldo 5s si el dado nunca se asienta
    settleTimer.current = setTimeout(() => {
      if (!rb.current || settled.current) return;
      settled.current = true;
      const r = rb.current.rotation();
      const q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
      onSettle(getResult(q));
    }, 5000);
  }, [onSettle, getResult]);

  if (throwRef) throwRef.current = throwDie;
  registerThrow?.(throwDie);

  useFrame(() => {
    if (!rb.current || settled.current) return;
    const vel = rb.current.linvel();
    const avel = rb.current.angvel();
    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
    const aspd = Math.sqrt(avel.x * avel.x + avel.y * avel.y + avel.z * avel.z);
    if (speed < 0.08 && aspd < 0.08) {
      const t = rb.current.translation();
      if (t.y < 0.6) {
        if (settleTimer.current) clearTimeout(settleTimer.current);
        settled.current = true;
        const r = rb.current.rotation();
        const q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
        onSettle(getResult(q));
      }
    }
  });

  return (
    <RigidBody
      ref={rb}
      colliders={colliderType}
      restitution={0.25}
      friction={0.7}
      linearDamping={0.3}
      angularDamping={0.3}
      position={[0, 2.5, 0]}
    >
      {children}
    </RigidBody>
  );
}
