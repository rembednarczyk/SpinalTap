const R = "/home/user/SpinalTap/";
await import(R + "tools/osm-import/src/tiles-install.ts");
const E = R + "packages/engine/src/", M = E + "renderer/mapcity/";
const { LUBLIN_CHUNKS, buildingView, groundView, terrainView } = await import(R + "packages/sim/src/content/lublin/index.ts");
const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
const { RawTexture, Scene } = await import(E + "babylon.ts");
const { ToonMaterials } = await import(E + "npr/toon-material.ts");
const { MapCity } = await import(M + "map-city.ts");
const part = (c:any) => c.district === "shinsekai-7" || c.district === "doki" ? 0 : c.district === "kanal" || c.district === "targ" ? 1 : 2;
let sum = 0; const kinds:any = {};
for (const p of [0, 1, 2]) {
  const scene = new Scene(new NullEngine());
  const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
  let id = 1;
  for (const c of LUBLIN_CHUNKS.filter((c:any) => part(c) === p)) {
    city.spawn(id++, terrainView(c), { x: 0, y: 0, z: 0 });
    for (const b of c.buildings) city.spawn(id++, buildingView(b), { x: b.x, y: b.y, z: b.z });
    for (const g of c.ground) city.spawn(id++, groundView(g), { x: 0, y: 0, z: 0 });
  }
  const t = performance.now(); city.flush(); const ms = performance.now() - t;
  for (let k = 0; k < 20; k++) city.update(1 / 60, { x: 0, y: 2, z: 0 }, false);
  const s = city.stats; sum += s.vertices;
  for (const m of scene.meshes) { const k = m.name.split("-").slice(0, 2).join("-"); kinds[k] = (kinds[k] ?? 0) + m.getTotalVertices(); }
  console.log(p, { ms: Math.round(ms), v: s.vertices, near: s.near, far: s.far, cells: s.cells, b: s.buildings });
}
console.log("suma", sum, "zapas", 2_500_000 - sum, kinds);
