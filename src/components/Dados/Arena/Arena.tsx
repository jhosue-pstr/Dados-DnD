import { CuboidCollider } from "@react-three/rapier";

const SIZE = 20;
const WALL = 0.1;

function Wall({
  position,
  args,
}: {
  position: [number, number, number];
  args: [number, number, number];
}) {
  return (
    <CuboidCollider position={position} args={args}>
      <mesh>
        <boxGeometry args={[args[0] * 2, args[1] * 2, args[2] * 2]} />
        <meshStandardMaterial color="#5e3818" roughness={0.85} metalness={0} />
      </mesh>
    </CuboidCollider>
  );
}

export default function Arena() {
  const half = SIZE / 2;
  const hw = half + WALL / 2;

  const WALL_HEIGHT = 2.5;

  const wallHalfHeight = WALL_HEIGHT / 2;

  return (
    <group>
      <Wall
        position={[0, -WALL / 2, 0]}
        args={[half + WALL, WALL / 2, half + WALL]}
      />

      <Wall
        position={[0, wallHalfHeight, -hw]}
        args={[half + WALL, wallHalfHeight, WALL / 2]}
      />

      <Wall
        position={[0, wallHalfHeight, hw]}
        args={[half + WALL, wallHalfHeight, WALL / 2]}
      />

      <Wall
        position={[-hw, wallHalfHeight, 0]}
        args={[WALL / 2, wallHalfHeight, half + WALL]}
      />

      <Wall
        position={[hw, wallHalfHeight, 0]}
        args={[WALL / 2, wallHalfHeight, half + WALL]}
      />
    </group>
  );
}
