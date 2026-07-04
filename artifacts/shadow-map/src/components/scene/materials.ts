export interface MaterialInfo {
  textureUrl: string;
  transparent?: boolean;
  alphaTest?: number;
  doubleSide?: boolean;
  roughness?: number;
  metalness?: number;
  repeat?: [number, number];
  isWater?: boolean;
  color?: string;
  opacity?: number;
}

const HOUSE_WOOD_TEXTURES = [
  "/textures/wood_house_01A_D.png",
  "/textures/wood_house_01B_D.png",
  "/textures/wood_house_01C_D.png",
  "/textures/wood_house_01D_D.png",
];

function pickByHash(url: string, options: string[]): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % options.length;
  return options[idx];
}

export function getMaterialInfo(url: string): MaterialInfo {
  if (url.includes("Tower")) {
    return { textureUrl: "/textures/tower_01.png", roughness: 0.7, metalness: 0.2 };
  }
  if (url.includes("WareHouse") || url.includes("metal")) {
    return { textureUrl: "/textures/metal_01A_D.png", roughness: 0.55, metalness: 0.45 };
  }
  if (url.includes("Bridge")) {
    return { textureUrl: "/textures/stone_ruined_Pieces_01_D.png", roughness: 0.9, metalness: 0 };
  }
  if (url.includes("Rock") || url.includes("stone_01")) {
    return { textureUrl: "/textures/stone_ruined_Pieces_01_D.png", roughness: 1, metalness: 0, repeat: [1, 1] };
  }
  // Ruins and Wall: stone texture
  if (url.includes("Wall") || url.includes("Ruins")) {
    return { textureUrl: "/textures/stone_ruined_Pieces_01_D.png", roughness: 0.9, metalness: 0 };
  }
  if (url.includes("Fence")) {
    return { textureUrl: pickByHash(url, HOUSE_WOOD_TEXTURES), roughness: 0.85, metalness: 0 };
  }
  if (url.includes("Tree_Tropical") || url.includes("Greentree")) {
    return {
      textureUrl: "/textures/Tree_TropicalGroup_D_A.png",
      transparent: true,
      alphaTest: 0.4,
      doubleSide: true,
      roughness: 0.9,
      metalness: 0,
    };
  }
  if (url.includes("Tree_cypress")) {
    return {
      textureUrl: "/textures/Tree_new_D_A.png",
      transparent: true,
      alphaTest: 0.4,
      doubleSide: true,
      roughness: 0.9,
      metalness: 0,
    };
  }
  if (url.includes("plant_grass")) {
    return {
      textureUrl: "/textures/plant_grass_B_New_D.png",
      transparent: true,
      alphaTest: 0.3,
      doubleSide: true,
      roughness: 0.9,
      metalness: 0,
    };
  }
  if (url.includes("Road")) {
    return { textureUrl: "/textures/road2Lane.png", roughness: 0.95, metalness: 0, repeat: [4, 20] };
  }
  // Water / pond — rendered with a translucent flat color (no texture needed)
  if (url.includes("Dam_Water") || url.includes("Water")) {
    return {
      textureUrl: "",
      isWater: true,
      color: "#2e6fa3",
      roughness: 0.05,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
    };
  }
  // Boat: warm wood tones, slightly shinier than a house
  if (url.includes("Boat")) {
    return { textureUrl: pickByHash(url, HOUSE_WOOD_TEXTURES), roughness: 0.65, metalness: 0.08 };
  }
  // GreenHouse: glass-like tint using a light wood texture base
  if (url.includes("GreenHouse")) {
    return { textureUrl: "/textures/wood_house_01C_D.png", roughness: 0.5, metalness: 0.3 };
  }
  // Market: wood stall
  if (url.includes("Market")) {
    return { textureUrl: "/textures/wood_house_01B_D.png", roughness: 0.8, metalness: 0.02 };
  }
  // Default: pick a wood texture based on the model's url hash
  return {
    textureUrl: pickByHash(url, HOUSE_WOOD_TEXTURES),
    roughness: 0.85,
    metalness: 0.05,
  };
}
