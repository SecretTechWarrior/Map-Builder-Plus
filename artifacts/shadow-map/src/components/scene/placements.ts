import { getModelRadius } from "./modelBounds";

export interface Placement {
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUSE_MODELS = [
  "/models/CMO_OUT_House001_LOD0.glb",
  "/models/CMO_OUT_House002_LOD0.glb",
  "/models/CMO_OUT_House003_LOD0.glb",
  "/models/CMO_OUT_House006_LOD0.glb",   // House006 variant in the pool
  "/models/CMO_OUT_MedHouse001_LOD0.glb",
  "/models/CMO_OUT_MedHouse002_LOD0.glb",
  "/models/CMO_OUT_RedHouse001_LOD0.glb",
  "/models/CMO_OUT_Logcabin001_LOD0.glb",
  "/models/CMO_OUT_ThCottage001_LOD0.glb",
  "/models/CMO_OUT_SubHouse001_LOD0.glb",
  "/models/GRY_OUT_CryHouse001_LOD0.glb",
  "/models/OBS_OUT_House001_LOD0.glb",
  "/models/RNV_OUT_RedHouse001_LOD0.glb",
];

const LANDMARK_MODELS = [
  "/models/CMO_OUT_BigHouse001_LOD0.glb",
  "/models/CMO_OUT_BigHouse002_LOD0.glb",
  "/models/CMO_OUT_Mansion001_LOD0.glb",
  "/models/CMO_OUT_WareHouse001_LOD0.glb",
];

const TREE_MODELS = [
  "/models/Tree_cypress_LOD0.glb",
  "/models/Tree_TropicalGroup_LOD0.glb",
  "/models/Greentree_A_LOD0.glb",
];

// Rocks and ruins — Ruins001/002 give visual variety among rocks
const ROCK_MODELS = [
  "/models/Rock_big_01_LOD0.glb",
  "/models/Rock_big_02_LOD0.glb",
  "/models/Rock_big_04_LOD0.glb",
  "/models/stone_01_A_LOD0.glb",
  "/models/CMO_OUT_Ruins001_LOD0.glb",
  "/models/CMO_OUT_Ruins002_LOD0.glb",
];

const GRASS_MODELS = [
  "/models/plant_grass_B_01_LOD0.glb",
  "/models/plant_grass_B_wheat_LOD0.glb",
  "/models/plant_grass_group0_LOD0.glb",
];

// Every model URL used so they can all be preloaded at startup
export const ALL_MODEL_URLS = [
  ...HOUSE_MODELS,
  ...LANDMARK_MODELS,
  ...TREE_MODELS,
  ...ROCK_MODELS,
  ...GRASS_MODELS,
  "/models/CLK_OUT_Tower001_LOD0.glb",
  "/models/HGR_OUT_WatchTower001_LOD0.glb",
  "/models/CMO_OUT_Market001_LOD0.glb",
  "/models/CMO_OUT_GreenHouse001_LOD0.glb",
];

function distanceOk(
  x: number,
  z: number,
  newRadius: number,
  placed: { x: number; z: number; r: number }[],
  margin: number,
) {
  return placed.every(
    (p) => Math.hypot(p.x - x, p.z - z) > p.r + newRadius + margin,
  );
}


export function generateVillageLayout(seed = 42) {
  const rand = mulberry32(seed);
  const houses: Placement[] = [];
  const landmarks: Placement[] = [];
  const trees: Placement[] = [];
  const rocks: Placement[] = [];
  const grassClumps: Placement[] = [];
  const occupied: { x: number; z: number; r: number }[] = [];

  // ─────────────────────────────────────────────────────────────────────────
  // MANSION — map centrepiece
  // ─────────────────────────────────────────────────────────────────────────
  const mansionScale = 1.1;
  const mansionRadius = getModelRadius(LANDMARK_MODELS[2], mansionScale);
  landmarks.push({
    url: LANDMARK_MODELS[2],
    position: [0, 0, 0],
    rotation: [0, rand() * Math.PI * 2, 0],
    scale: mansionScale,
  });
  occupied.push({ x: 0, z: 0, r: mansionRadius });

  // ─────────────────────────────────────────────────────────────────────────
  // OTHER LANDMARK BUILDINGS  (BigHouse ×2, WareHouse)
  // All spots verified to be > WATER_EXCL_RADIUS away from the pond centre:
  //   [-58, -42] → ~138 u  ✓
  //   [95,  -18] → ~55 u   ✓  (replaces old [64,-48] which was ~26 u — too close)
  //   [-56,  56] → ~184 u  ✓
  // ─────────────────────────────────────────────────────────────────────────
  const landmarkSpots: [number, number][] = [
    [-58, -42],
    [95, -18],
    [-56, 56],
  ];
  const nonMansionLandmarks = LANDMARK_MODELS.filter((_, i) => i !== 2);
  landmarkSpots.forEach(([x, z], i) => {
    const model = nonMansionLandmarks[i % nonMansionLandmarks.length];
    const scale = 1;
    const r = getModelRadius(model, scale);
    landmarks.push({
      url: model,
      position: [x, 0, z],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale,
    });
    occupied.push({ x, z, r });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // MARKET — village marketplace focal point  ([30,-26] → ~65 u from pond ✓)
  // ─────────────────────────────────────────────────────────────────────────
  const marketScale = 1;
  const marketPos: [number, number] = [30, -26];
  const marketRadius = getModelRadius("/models/CMO_OUT_Market001_LOD0.glb", marketScale);
  landmarks.push({
    url: "/models/CMO_OUT_Market001_LOD0.glb",
    position: [marketPos[0], 0, marketPos[1]],
    rotation: [0, rand() * Math.PI * 2, 0],
    scale: marketScale,
  });
  occupied.push({ x: marketPos[0], z: marketPos[1], r: marketRadius });

  // ─────────────────────────────────────────────────────────────────────────
  // GREENHOUSE — garden landmark  ([-28, 24] → ~141 u from pond ✓)
  // ─────────────────────────────────────────────────────────────────────────
  const greenhouseScale = 1;
  const greenhousePos: [number, number] = [-28, 24];
  const greenhouseRadius = getModelRadius("/models/CMO_OUT_GreenHouse001_LOD0.glb", greenhouseScale);
  landmarks.push({
    url: "/models/CMO_OUT_GreenHouse001_LOD0.glb",
    position: [greenhousePos[0], 0, greenhousePos[1]],
    rotation: [0, rand() * Math.PI * 2, 0],
    scale: greenhouseScale,
  });
  occupied.push({ x: greenhousePos[0], z: greenhousePos[1], r: greenhouseRadius });

  // ─────────────────────────────────────────────────────────────────────────
  // DEDICATED RUINS — two anchored stone-ruin clusters for visual variety
  // [-95, 30] → very large distance from pond ✓
  // [100,-30] → ~45.6 u > 41.2 u excl radius ✓
  // ─────────────────────────────────────────────────────────────────────────
  const ruinsSpots: { model: string; pos: [number, number]; rot: number }[] = [
    { model: "/models/CMO_OUT_Ruins001_LOD0.glb", pos: [-95, 30],  rot: 1.1 },
    { model: "/models/CMO_OUT_Ruins002_LOD0.glb", pos: [100, -30], rot: 2.4 },
  ];
  ruinsSpots.forEach(({ model, pos: [x, z], rot }) => {
    const scale = 1;
    const r = getModelRadius(model, scale);
    rocks.push({ url: model, position: [x, 0, z], rotation: [0, rot, 0], scale });
    occupied.push({ x, z, r });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // TOWERS — clock tower ([80, 75] → ~145 u ✓) and watch tower ([-85,-68] ✓)
  // ─────────────────────────────────────────────────────────────────────────
  const towers: Placement[] = [
    {
      url: "/models/CLK_OUT_Tower001_LOD0.glb",
      position: [80, 0, 75],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale: 1,
    },
    {
      url: "/models/HGR_OUT_WatchTower001_LOD0.glb",
      position: [-85, 0, -68],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale: 1,
    },
  ];
  towers.forEach((t) => {
    occupied.push({ x: t.position[0], z: t.position[2], r: getModelRadius(t.url, t.scale) });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // HOUSES — random scatter
  // ─────────────────────────────────────────────────────────────────────────
  let houseAttempts = 0;
  let placedHouses = 0;
  const targetHouses = 34;
  while (placedHouses < targetHouses && houseAttempts < 2500) {
    houseAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 22 + rand() * 130;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const model = HOUSE_MODELS[Math.floor(rand() * HOUSE_MODELS.length)];
    const scale = 0.8 + rand() * 0.3;
    const r = getModelRadius(model, scale);

    if (!distanceOk(x, z, r, occupied, 2.5)) continue;

    houses.push({
      url: model,
      position: [x, 0, z],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale,
    });
    occupied.push({ x, z, r });
    placedHouses++;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ROCKS & EXTRA RUINS — random scatter
  // ─────────────────────────────────────────────────────────────────────────
  let rockAttempts = 0;
  let placedRocks = 0;
  while (placedRocks < 34 && rockAttempts < 1200) {
    rockAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 10 + rand() * 150;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const model = ROCK_MODELS[Math.floor(rand() * ROCK_MODELS.length)];
    const scale = 0.4 + rand() * 0.5;
    const r = getModelRadius(model, scale);
    if (!distanceOk(x, z, r, occupied, 1.5)) continue;

    rocks.push({
      url: model,
      position: [x, 0, z],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale,
    });
    occupied.push({ x, z, r });
    placedRocks++;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TREES
  // ─────────────────────────────────────────────────────────────────────────
  let treeAttempts = 0;
  let placedTrees = 0;
  const targetTrees = 130;
  while (placedTrees < targetTrees && treeAttempts < 2800) {
    treeAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 12 + rand() * 150;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const model = TREE_MODELS[Math.floor(rand() * TREE_MODELS.length)];
    const scale = 0.6 + rand() * 0.5;
    const r = getModelRadius(model, scale);
    if (!distanceOk(x, z, r, occupied, 1)) continue;

    trees.push({
      url: model,
      position: [x, 0, z],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale,
    });
    occupied.push({ x, z, r });
    placedTrees++;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GRASS CLUMPS
  // ─────────────────────────────────────────────────────────────────────────
  let grassAttempts = 0;
  let placedGrass = 0;
  while (placedGrass < 220 && grassAttempts < 2400) {
    grassAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = rand() * 155;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const model = GRASS_MODELS[Math.floor(rand() * GRASS_MODELS.length)];
    const scale = 0.6 + rand() * 0.5;
    const r = getModelRadius(model, scale) * 0.5;
    if (!distanceOk(x, z, r, occupied, 0)) continue;
    grassClumps.push({
      url: model,
      position: [x, 0, z],
      rotation: [0, rand() * Math.PI * 2, 0],
      scale,
    });
    placedGrass++;
  }

  return { houses, landmarks, trees, rocks, grassClumps, towers };
}
