import { Physics } from "@react-three/rapier";
import Arena from "../Arena/Arena";

interface PhysicsSceneProps {
  children: React.ReactNode;
}

export default function PhysicsScene({ children }: PhysicsSceneProps) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} />
      <directionalLight position={[-4, 6, -4]} intensity={0.4} />

      <Physics gravity={[0, -12, 0]}>
        <Arena />
        {children}
      </Physics>
    </>
  );
}
