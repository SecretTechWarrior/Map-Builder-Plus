import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment } from "@react-three/drei";
import { Suspense } from "react";
import * as THREE from "three";
import { Terrain, TERRAIN_SIZE } from "./Terrain";
import { Sky } from "./Sky";
import { Village } from "./Village";
import { LoadingOverlay } from "./LoadingOverlay";

export function MapScene() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <LoadingOverlay />
      <Canvas
        shadows
        camera={{ position: [90, 65, 110], fov: 45, near: 0.1, far: 700 }}
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={["#bcd9f0"]} />
        <fog attach="fog" args={["#bcd9f0", 130, TERRAIN_SIZE * 0.85]} />

        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#cfe8ff", "#4b6b3a", 0.6]} />
        <directionalLight
          position={[60, 80, 30]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-140}
          shadow-camera-right={140}
          shadow-camera-top={140}
          shadow-camera-bottom={-140}
          shadow-camera-near={1}
          shadow-camera-far={350}
        />

        <Suspense fallback={null}>
          <Sky />
          <Terrain />
          <Village />
          <Environment preset="park" />
        </Suspense>

        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={12}
          maxDistance={280}
          maxPolarAngle={Math.PI / 2.1}
          target={[0, 4, 0]}
        />
      </Canvas>

      <div className="pointer-events-none absolute bottom-4 left-4 rounded-md bg-black/40 px-3 py-2 text-xs text-white backdrop-blur-sm">
        Drag to orbit · Scroll to zoom · Right-click drag to pan
      </div>
    </div>
  );
}
