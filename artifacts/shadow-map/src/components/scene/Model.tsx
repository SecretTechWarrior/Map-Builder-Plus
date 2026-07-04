import { useGLTF, useTexture } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { getMaterialInfo } from "./materials";

interface ModelProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export function Model({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = true,
  receiveShadow = true,
}: ModelProps) {
  const { scene } = useGLTF(url);
  const info = useMemo(() => getMaterialInfo(url), [url]);
  // Water models don't need a texture — guard against empty string causing errors
  const rawTexture = useTexture(
    info.isWater ? "/textures/stone_ruined_Pieces_01_D.png" : info.textureUrl,
  );

  const material = useMemo(() => {
    if (info.isWater) {
      return new THREE.MeshStandardMaterial({
        color: info.color ?? "#3f7ea6",
        roughness: info.roughness ?? 0.05,
        metalness: info.metalness ?? 0.15,
        transparent: info.transparent ?? true,
        opacity: info.opacity ?? 0.88,
      });
    }

    const tex = rawTexture.clone();
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (info.repeat) tex.repeat.set(info.repeat[0], info.repeat[1]);
    tex.needsUpdate = true;

    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: info.roughness ?? 0.85,
      metalness: info.metalness ?? 0.05,
      transparent: info.transparent ?? false,
      alphaTest: info.alphaTest ?? 0,
      side: info.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
  }, [rawTexture, info]);

  // For water meshes we clone-and-center the geometry so the bottom of the
  // bounding box sits exactly at the group origin (y = 0).  The <group>
  // wrapper below carries the world-space position / rotation / scale so that
  // React Three Fiber never clobbers the internal centering adjustment.
  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
        child.material = material;
      }
    });

    if (info.isWater) {
      // Center horizontally, lift so the bottom of the mesh sits at y = 0.
      // We modify the clone's own position so the <group> wrapper can use the
      // caller-supplied position without fighting these adjustments.
      const box = new THREE.Box3().setFromObject(clone);
      const center = box.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= box.min.y;
    }

    return clone;
  }, [scene, castShadow, receiveShadow, material, info.isWater]);

  // Water: use a <group> as the world-space anchor so the primitive's own
  // position (adjusted above) is not overwritten by R3F prop reconciliation.
  if (info.isWater) {
    return (
      <group position={position} rotation={rotation} scale={scale}>
        <primitive object={cloned} />
      </group>
    );
  }

  return (
    <primitive
      object={cloned}
      position={position}
      rotation={rotation}
      scale={scale}
    />
  );
}

export function preloadModels(urls: string[]) {
  urls.forEach((url) => useGLTF.preload(url));
}
