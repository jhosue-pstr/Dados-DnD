import * as THREE from "three";

export function useCamera() {
  const cameraProps = {
    position: [6, 5, 6] as [number, number, number],
    fov: 35,
  };

  const orbitProps = {
    enablePan: false,
    minDistance: 3,
    maxDistance: 100,
    minPolarAngle: 0.1,
    maxPolarAngle: Math.PI / 2.2,
  };

  const shadowProps = {
    shadows: true,
    onCreated: ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.shadowMap.type = THREE.PCFSoftShadowMap;
    },
  };

  return { cameraProps, orbitProps, shadowProps };
}
