import { useTexture } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

const TERRAIN_SIZE = 340;

export function Terrain() {
  const grassTexture = useTexture("/textures/plant_grass_B_New_D.png");

  const configuredTexture = useMemo(() => {
    const tex = grassTexture.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(60, 60);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [grassTexture]);

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[TERRAIN_SIZE, TERRAIN_SIZE, 1, 1]} />
      <meshStandardMaterial
        map={configuredTexture}
        roughness={0.95}
        metalness={0}
      />
    </mesh>
  );
}

export { TERRAIN_SIZE };
