// Wspólne: ramy wszystkich budynków jak w grze (z gra-pomiar/gra.ts), tylko odczyt repo.
const R = "/home/user/SpinalTap/";
await import(R + "tools/osm-import/src/tiles-install.ts");
export const E = R + "packages/engine/src/renderer/", M = E + "mapcity/";
const { WORLD_SCENERY } = await import(R + "packages/sim/src/index.ts");
const { LUBLIN_CHUNKS } = await import(R + "packages/sim/src/content/lublin/index.ts");
const { MapEntries } = await import(M + "map-entries.ts");
export const FF = await import(M + "facade-frame.ts") as any;
const { withLandmark, isLandmarkFrame } = await import(M + "landmarks/index.ts");
const { landmarkAt } = await import(M + "landmarks/match.ts");
const { boundsOf, centroid, cleanRing } = await import(M + "polygon.ts");
const { cellKey } = await import(M + "map-index.ts");
const data = new Map<string, any>();
for (const c of LUBLIN_CHUNKS as any[]) for (const b of c.buildings) data.set(`${b.x.toFixed(1)},${b.z.toFixed(1)},${b.look}`, { ...b, district: c.district });
export const en: any = new MapEntries();
export const src = new Map<number, any>(), cellOf = new Map<number, string>();
let id = 1;
for (const s of WORLD_SCENERY as any[]) {
  const v = s.view, at = s.at, i = id++;
  if (v.kind === "terrain") { const g = v.grid; en.terrains.set(i, { grid: g, open: v.open, bounds: { minX: g.originX, maxX: g.originX + (g.cols-1)*g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows-1)*g.cell }, mesh: null }); }
  if (v.kind !== "building") continue;
  const ring = cleanRing(v.outline.map((p:any) => ({ x: p.x + at.x, z: p.z + at.z }))); if (ring.length < 3) continue;
  const q = centroid(ring), k = cellKey(q.x, q.z);
  en.addBuilding(i, { ring, view: v, at, base: at.y, bounds: boundsOf(ring), cell: k, landmark: landmarkAt(at.x, at.z, v.outline.length) });
  src.set(i, data.get(`${at.x.toFixed(1)},${at.z.toFixed(1)},${v.look}`)); cellOf.set(i, k);
}
export const frame = (i:number): any => { const e = en.buildings.get(i); return withLandmark((FF.facadeFrame as any)(en.building(i, e), en.neighbourAt, en.neighboursNear, en.mapEdgeAt), e.landmark); };
export const isLm = isLandmarkFrame;
