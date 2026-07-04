import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

export function Sky() {
  const [fr, bk, up, dn, rt, lf] = useLoader(THREE.TextureLoader, [
    "/textures/skysunist_FR_UC.png",
    "/textures/skysunist_BK_UC.png",
    "/textures/skysunist_UP_UC.png",
    "/textures/skysunist_DN_UC.png",
    "/textures/skysunist_RT_UC.png",
    "/textures/skysunist_LF_UC.png",
  ]);

  const materials = useMemo(() => {
    const order = [rt, lf, up, dn, fr, bk];
    return order.map(
      (tex) =>
        new THREE.MeshBasicMaterial({
          map: tex,
          side: THREE.BackSide,
          fog: false,
        }),
    );
  }, [fr, bk, up, dn, rt, lf]);

  return (
    <mesh scale={[1, 1, 1]}>
      <boxGeometry args={[700, 700, 700]} />
      {materials.map((mat, i) => (
        <primitive object={mat} attach={`material-${i}`} key={i} />
      ))}
    </mesh>
  );
}
