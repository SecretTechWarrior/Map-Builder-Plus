#!/usr/bin/env node
/**
 * export-map.mjs
 * Exports the full Shadow Map village as a single GLB.
 * Faithful port of placements.ts seed=1337, using @gltf-transform v4 API.
 *
 * Run from the shadow-map artifact root:
 *   node scripts/export-map.mjs
 */

import { Document, NodeIO }                            from '@gltf-transform/core';
import { ALL_EXTENSIONS }                              from '@gltf-transform/extensions';
import { cloneDocument, mergeDocuments, dedup, prune, unpartition } from '@gltf-transform/functions';
import { existsSync }                                  from 'node:fs';
import { writeFile }                                   from 'node:fs/promises';
import { resolve, dirname }                            from 'node:path';
import { fileURLToPath }                               from 'node:url';

const __dirname  = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(__dirname, '../public');
const OUT_PATH   = resolve(PUBLIC_DIR, 'shadow-map-village.glb');

// ─── Euler XYZ → quaternion [x,y,z,w] ─────────────────────────────────────────
function eulerToQuat(rx, ry, rz) {
  const cx = Math.cos(rx/2), sx = Math.sin(rx/2);
  const cy = Math.cos(ry/2), sy = Math.sin(ry/2);
  const cz = Math.cos(rz/2), sz = Math.sin(rz/2);
  return [
    sx*cy*cz + cx*sy*sz,
    cx*sy*cz - sx*cy*sz,
    cx*cy*sz + sx*sy*cz,
    cx*cy*cz - sx*sy*sz,
  ];
}

// ─── PRNG (identical to placements.ts) ────────────────────────────────────────
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5)|0;
    let t = Math.imul(seed^(seed>>>15),1|seed);
    t = (t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}

// ─── Model radii (port of modelBounds.ts) ─────────────────────────────────────
const R = {
  '/models/CLK_OUT_Tower001_LOD0.glb':        3.35,
  '/models/CMO_OUT_BigHouse001_LOD0.glb':     6.32,
  '/models/CMO_OUT_BigHouse002_LOD0.glb':     6.78,
  '/models/CMO_OUT_House001_LOD0.glb':        6.82,
  '/models/CMO_OUT_House002_LOD0.glb':        7.98,
  '/models/CMO_OUT_House003_LOD0.glb':        7.25,
  '/models/CMO_OUT_Logcabin001_LOD0.glb':     3.31,
  '/models/CMO_OUT_Mansion001_LOD0.glb':      13.54,
  '/models/CMO_OUT_MedHouse001_LOD0.glb':     6.14,
  '/models/CMO_OUT_MedHouse002_LOD0.glb':     6.29,
  '/models/CMO_OUT_RedHouse001_LOD0.glb':     10.35,
  '/models/CMO_OUT_SubHouse001_LOD0.glb':     7.29,
  '/models/CMO_OUT_ThCottage001_LOD0.glb':    3.66,
  '/models/CMO_OUT_WareHouse001_LOD0.glb':    8.99,
  '/models/CMO_OUT_Market001_LOD0.glb':       15.68,
  '/models/CMO_OUT_Ruins001_LOD0.glb':        6.59,
  '/models/CMO_OUT_Ruins002_LOD0.glb':        8.92,
  '/models/CMO_OUT_GreenHouse001_LOD0.glb':   6.82,
  '/models/CMO_OUT_House006_LOD0.glb':        9.04,
  '/models/GRY_OUT_CryHouse001_LOD0.glb':     15.64,
  '/models/Greentree_A_LOD0.glb':             9.12,
  '/models/HGR_OUT_WatchTower001_LOD0.glb':   5.23,
  '/models/OBS_OUT_House001_LOD0.glb':        13.16,
  '/models/RNV_OUT_RedHouse001_LOD0.glb':     6.82,
  '/models/Rock_big_01_LOD0.glb':             19.58,
  '/models/Rock_big_02_LOD0.glb':             9.70,
  '/models/Rock_big_04_LOD0.glb':             6.09,
  '/models/Tree_TropicalGroup_LOD0.glb':      3.50,
  '/models/Tree_cypress_LOD0.glb':            5.64,
  '/models/plant_grass_B_01_LOD0.glb':        5.22,
  '/models/plant_grass_B_wheat_LOD0.glb':     11.28,
  '/models/plant_grass_group0_LOD0.glb':      9.27,
  '/models/stone_01_A_LOD0.glb':              5.42,
};
const getR = (url, s=1) => (R[url]??4)*s;

const ok = (x,z,nr,occ,m) => occ.every(p => Math.hypot(p.x-x,p.z-z) > p.r+nr+m);

// ─── Model lists (port of placements.ts) ──────────────────────────────────────
const HOUSES = [
  '/models/CMO_OUT_House001_LOD0.glb','/models/CMO_OUT_House002_LOD0.glb',
  '/models/CMO_OUT_House003_LOD0.glb','/models/CMO_OUT_House006_LOD0.glb',
  '/models/CMO_OUT_MedHouse001_LOD0.glb','/models/CMO_OUT_MedHouse002_LOD0.glb',
  '/models/CMO_OUT_RedHouse001_LOD0.glb','/models/CMO_OUT_Logcabin001_LOD0.glb',
  '/models/CMO_OUT_ThCottage001_LOD0.glb','/models/CMO_OUT_SubHouse001_LOD0.glb',
  '/models/GRY_OUT_CryHouse001_LOD0.glb','/models/OBS_OUT_House001_LOD0.glb',
  '/models/RNV_OUT_RedHouse001_LOD0.glb',
];
const LANDMARKS = [
  '/models/CMO_OUT_BigHouse001_LOD0.glb','/models/CMO_OUT_BigHouse002_LOD0.glb',
  '/models/CMO_OUT_Mansion001_LOD0.glb', '/models/CMO_OUT_WareHouse001_LOD0.glb',
];
const TREES = [
  '/models/Tree_cypress_LOD0.glb','/models/Tree_TropicalGroup_LOD0.glb',
  '/models/Greentree_A_LOD0.glb',
];
const ROCKS = [
  '/models/Rock_big_01_LOD0.glb','/models/Rock_big_02_LOD0.glb',
  '/models/Rock_big_04_LOD0.glb','/models/stone_01_A_LOD0.glb',
  '/models/CMO_OUT_Ruins001_LOD0.glb','/models/CMO_OUT_Ruins002_LOD0.glb',
];
const GRASS = [
  '/models/plant_grass_B_01_LOD0.glb','/models/plant_grass_B_wheat_LOD0.glb',
  '/models/plant_grass_group0_LOD0.glb',
];

// ─── Layout (exact port of generateVillageLayout, seed=1337) ──────────────────
function layout(seed=42) {
  const rand=mulberry32(seed), items=[], occ=[];
  const add=(url,pos,rot,sc)=>items.push({url,pos,rot,sc});
  const reg=(x,z,r)=>occ.push({x,z,r});

  // Mansion
  add(LANDMARKS[2],[0,0,0],[0,rand()*Math.PI*2,0],1.1); reg(0,0,getR(LANDMARKS[2],1.1));
  // Other landmarks
  const nonM=LANDMARKS.filter((_,i)=>i!==2);
  [[-58,-42],[95,-18],[-56,56]].forEach(([x,z],i)=>{
    const m=nonM[i%nonM.length];
    add(m,[x,0,z],[0,rand()*Math.PI*2,0],1); reg(x,z,getR(m));
  });
  // Market
  add('/models/CMO_OUT_Market001_LOD0.glb',[30,0,-26],[0,rand()*Math.PI*2,0],1);
  reg(30,-26,getR('/models/CMO_OUT_Market001_LOD0.glb'));
  // GreenHouse
  add('/models/CMO_OUT_GreenHouse001_LOD0.glb',[-28,0,24],[0,rand()*Math.PI*2,0],1);
  reg(-28,24,getR('/models/CMO_OUT_GreenHouse001_LOD0.glb'));
  // Fixed ruins
  add('/models/CMO_OUT_Ruins001_LOD0.glb',[-95,0,30],[0,1.1,0],1); reg(-95,30,getR('/models/CMO_OUT_Ruins001_LOD0.glb'));
  add('/models/CMO_OUT_Ruins002_LOD0.glb',[100,0,-30],[0,2.4,0],1); reg(100,-30,getR('/models/CMO_OUT_Ruins002_LOD0.glb'));
  // Towers
  add('/models/CLK_OUT_Tower001_LOD0.glb',[80,0,75],[0,rand()*Math.PI*2,0],1); reg(80,75,getR('/models/CLK_OUT_Tower001_LOD0.glb'));
  add('/models/HGR_OUT_WatchTower001_LOD0.glb',[-85,0,-68],[0,rand()*Math.PI*2,0],1); reg(-85,-68,getR('/models/HGR_OUT_WatchTower001_LOD0.glb'));
  // Houses
  let ha=0,ph=0;
  while(ph<34&&ha<2500){ha++;const a=rand()*Math.PI*2,r=22+rand()*130,x=Math.cos(a)*r,z=Math.sin(a)*r,m=HOUSES[Math.floor(rand()*HOUSES.length)],s=0.8+rand()*0.3;if(!ok(x,z,getR(m,s),occ,2.5))continue;add(m,[x,0,z],[0,rand()*Math.PI*2,0],s);reg(x,z,getR(m,s));ph++;}
  // Rocks
  let ra=0,pr=0;
  while(pr<34&&ra<1200){ra++;const a=rand()*Math.PI*2,r=10+rand()*150,x=Math.cos(a)*r,z=Math.sin(a)*r,m=ROCKS[Math.floor(rand()*ROCKS.length)],s=0.4+rand()*0.5;if(!ok(x,z,getR(m,s),occ,1.5))continue;add(m,[x,0,z],[0,rand()*Math.PI*2,0],s);reg(x,z,getR(m,s));pr++;}
  // Trees
  let ta=0,pt=0;
  while(pt<130&&ta<2800){ta++;const a=rand()*Math.PI*2,r=12+rand()*150,x=Math.cos(a)*r,z=Math.sin(a)*r,m=TREES[Math.floor(rand()*TREES.length)],s=0.6+rand()*0.5;if(!ok(x,z,getR(m,s),occ,1))continue;add(m,[x,0,z],[0,rand()*Math.PI*2,0],s);reg(x,z,getR(m,s));pt++;}
  // Grass
  let ga=0,pg=0;
  while(pg<220&&ga<2400){ga++;const a=rand()*Math.PI*2,r=rand()*155,x=Math.cos(a)*r,z=Math.sin(a)*r,m=GRASS[Math.floor(rand()*GRASS.length)],s=0.6+rand()*0.5;if(!ok(x,z,getR(m,s)*0.5,occ,0))continue;add(m,[x,0,z],[0,rand()*Math.PI*2,0],s);pg++;}

  return items;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const io        = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const rootDoc   = new Document();
  const mainScene = rootDoc.createScene('Shadow Map Village');

  const placements = layout(1337);
  console.log(`Exporting ${placements.length} placements…\n`);

  const cache = new Map();   // url → template Document (never mutated)
  let placed=0, skipped=0, instIdx=0;

  for (const {url, pos, rot, sc} of placements) {
    // Load each unique model once
    if (!cache.has(url)) {
      const p = resolve(PUBLIC_DIR, url.slice(1));
      if (!existsSync(p)) { console.warn(`  ✗ missing: ${url}`); skipped++; continue; }
      try   { cache.set(url, await io.read(p)); }
      catch (e) { console.warn(`  ✗ error loading ${url}: ${e.message}`); skipped++; continue; }
    }

    const tmpl = cache.get(url);
    if (!tmpl) { skipped++; continue; }

    // Clone the template for this instance
    const inst = cloneDocument(tmpl);
    const src  = inst.getRoot().listScenes()[0];
    if (!src) { skipped++; continue; }

    // Create a wrapper node carrying the world transform
    const name    = `inst_${instIdx++}`;
    const wrapper = inst.createNode(name);
    wrapper.setTranslation([pos[0], pos[1], pos[2]]);
    wrapper.setRotation(eulerToQuat(rot[0], rot[1], rot[2]));
    wrapper.setScale([sc, sc, sc]);

    // Re-parent all scene root nodes under the wrapper
    src.listChildren().slice().forEach(child => {
      src.removeChild(child);
      wrapper.addChild(child);
    });
    // Leave wrapper orphaned in inst (not in any scene) so it stays out of
    // the empty-scene garbage after merge.

    // Merge inst into rootDoc — all nodes/meshes/materials/textures move over
    mergeDocuments(rootDoc, inst);

    // Find the wrapper (now in rootDoc) by its unique name and add to scene
    const merged = rootDoc.getRoot().listNodes().find(n => n.getName() === name);
    if (merged) mainScene.addChild(merged);

    placed++;
    if (placed % 50 === 0) console.log(`  ${placed}/${placements.length}…`);
  }

  console.log(`\nConsolidating buffers and deduplicating…`);
  await rootDoc.transform(unpartition(), dedup(), prune());

  console.log('Writing GLB…');
  const glb = await io.writeBinary(rootDoc);
  await writeFile(OUT_PATH, glb);

  const mb = (glb.byteLength / 1024 / 1024).toFixed(1);
  console.log(`\n✓  Done!`);
  console.log(`   File : shadow-map-village.glb`);
  console.log(`   Size : ${mb} MB`);
  console.log(`   Items: ${placed} placed, ${skipped} skipped`);
}

main().catch(err => { console.error('\nFATAL:', err); process.exit(1); });
