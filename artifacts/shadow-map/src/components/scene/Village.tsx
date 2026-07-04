import { useMemo } from "react";
import { Model } from "./Model";
import { generateVillageLayout, type Placement } from "./placements";

function PlacementGroup({ items }: { items: Placement[] }) {
  return (
    <>
      {items.map((item, i) => (
        <Model
          key={`${item.url}-${i}`}
          url={item.url}
          position={item.position}
          rotation={item.rotation}
          scale={item.scale}
        />
      ))}
    </>
  );
}

export function Village() {
  const layout = useMemo(() => generateVillageLayout(1337), []);

  return (
    <group>
      <PlacementGroup items={layout.landmarks} />
      <PlacementGroup items={layout.houses} />
      <PlacementGroup items={layout.towers} />
      <PlacementGroup items={layout.rocks} />
      <PlacementGroup items={layout.trees} />
      <PlacementGroup items={layout.grassClumps} />
    </group>
  );
}
