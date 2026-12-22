const R = "/home/user/SpinalTap/";
await import(R + "tools/osm-import/src/tiles-install.ts");
const E = R + "packages/engine/src/renderer/", M = E + "mapcity/";
const { readFileSync, writeFileSync } = await import("node:fs");
const { WORLD_SCENERY } = await import(R + "packages/sim/src/index.ts");
const { LUBLIN_CHUNKS } = await import(R + "packages/sim/src/content/lublin/index.ts");
const { MapEntries } = await import(M + "map-entries.ts");
const { facadeFrame, hiddenWall } = await import(M + "facade-frame.ts");
const { withLandmark, isLandmarkFrame } = await import(M + "landmarks/index.ts");
const { landmarkAt } = await import(M + "landmarks/match.ts");
const { planNearFrames, planFarSolids } = await import(M + "cell-plan.ts");
const { planNearBuilding, doorwaysOn } = await import(M + "facade-plan.ts");
const { findSpans, planNearCanyon } = await import(M + "canyon-plan.ts");
const { bakeSlots } = await import(M + "facade-props.ts");
const { MeshSink } = await import(E + "mesh-sink.ts");
const { parseCityProps, mergeCityProps } = await import(E + "city-props.ts");
const { boundsOf, centroid, distanceToBox, cleanRing } = await import(M + "polygon.ts");
const { cellKey } = await import(M + "map-index.ts");
const glb = (f:string) => { const b = readFileSync(R + "packages/app/public/city/" + f); return parseCityProps(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const props = mergeCityProps(glb("city-props.glb"), glb("extra-props.glb"));
const en = new MapEntries(), cells = new Map<string, number[]>(), data = new Map<string, any>();
for (const c of LUBLIN_CHUNKS) for (const b of c.buildings) data.set(`${b.x.toFixed(1)},${b.z.toFixed(1)},${b.look}`, { ...b, district: c.district });
let id = 1; const src = new Map<number, any>();
for (const s of WORLD_SCENERY as any[]) {
  const v = s.view, at = s.at, i = id++;
  if (v.kind === "terrain") { const g = v.grid; en.terrains.set(i, { grid: g, open: v.open, bounds: { minX: g.originX, maxX: g.originX + (g.cols-1)*g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows-1)*g.cell }, mesh: null }); }
  if (v.kind !== "building") continue;
  const ring = cleanRing(v.outline.map((p:any) => ({ x: p.x + at.x, z: p.z + at.z }))); if (ring.length < 3) continue;
  const q = centroid(ring), k = cellKey(q.x, q.z);
  en.addBuilding(i, { ring, view: v, at, base: at.y, bounds: boundsOf(ring), cell: k, landmark: landmarkAt(at.x, at.z, v.outline.length) });
  src.set(i, data.get(`${at.x.toFixed(1)},${at.z.toFixed(1)},${v.look}`)); (cells.get(k) ?? cells.set(k, []).get(k)!).push(i);
}
const frame = (i:number) => { const e = en.buildings.get(i); return withLandmark(facadeFrame(en.building(i, e), en.neighbourAt, en.neighboursNear, en.mapEdgeAt), e.landmark); };

const { frameWallMeta, metaStorey } = await import(M + "facade-frame.ts") as any;
const { planWallClutter } = await import(M + "wall-clutter.ts");
const o:any = { mat: {}, drift: 0, driftN: 0, driftMax: 0, driftOver5: 0, rowsDiffer: 0, cutRow: 0, blds: 0, doorNonRecipe: 0, doorWalls: 0, doorWallsWin: 0, hist: [], herit: 0, unknown: 0, acWin: 0, winAll: 0, heightHist: {}, winByUse: {}, zaw: 0 };
for (const [i, b] of src) {
  const f:any = frame(i); if (!b) o.unknown++; if (isLandmarkFrame(f)) continue; o.blds++;
  o.mat[f.style.wallDetail] = (o.mat[f.style.wallDetail] ?? 0) + 1;
  if (b && (b.use === "historic" || b.heritage)) o.hist.push(`${b.id} ${b.name ?? "-"} [${b.use}${b.heritage ? ", heritage" : ""}, ${b.district}]`);
  if (b?.heritage) o.herit++;
  const h = f.top - f.b.base, hb = h < 6 ? "<6" : h < 10 ? "6-10" : h < 14 ? "10-14" : h < 18 ? "14-18" : h < 25 ? "18-25" : ">=25"; o.heightHist[hb] = (o.heightHist[hb] ?? 0) + 1;
  const vis = f.walls.filter((w:any) => !hiddenWall(f, w) && !w.blind && w.bay > 0);
  if (!vis.length) continue;
  const [mx] = frameWallMeta(f, vis[0]); const st = metaStorey(mx); const rows = Math.max(0, Math.floor((f.eave - f.b.base - f.ground) / f.storey)), rows2 = Math.max(0, Math.floor((f.eave - f.b.base - 1.25 * st) / st));
  if (rows > 0) { const d = Math.abs(st - f.storey) * (rows + 0.75); o.driftN++; o.drift += d; o.driftMax = Math.max(o.driftMax, d); if (d > 0.05) o.driftOver5++; if (rows !== rows2) o.rowsDiffer++; }
  const frac = ((f.eave - f.b.base - 1.25 * st) / st) % 1; if (frac > 0.4 && rows > 0) o.cutRow++;
  if (f.b.doorways?.length) { o.doorNonRecipe++; for (const w of vis) if (doorwaysOn(w, f.b.doorways).length) { o.doorWalls++; o.doorWallsWin += rows * Math.round(w.length / w.bay); } }
  const slots:any[] = []; planWallClutter(new MeshSink(), f, (x:any) => slots.push(x) > 0);
  const n = vis.reduce((a:number, w:any) => a + rows * Math.round(w.length / w.bay), 0); o.winAll += n;
  o.acWin += new Set(slots.filter((x) => x.kind === "ac-wall").map((x) => `${x.at.x.toFixed(1)},${x.at.y.toFixed(1)},${x.at.z.toFixed(1)}`)).size;
  o.winByUse[b?.use ?? "?"] = (o.winByUse[b?.use ?? "?"] ?? 0) + n;
}
const s = new MeshSink(); const t = performance.now(); for (let i = 0; i < 20000; i++) s.box({ x: i, y: 1, z: 2 }, 1, 0.1, 0.1, [1,1,1,1] as any, { rotY: 0.3, uv2: [0, 0] as any, bottom: false }); o.box = { ms20k: performance.now() - t, v: s.positions.length / 3 / 20000, t: s.indices.length / 3 / 20000 };
console.log(JSON.stringify(o, null, 1));
