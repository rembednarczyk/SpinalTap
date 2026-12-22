const R = "/home/user/SpinalTap/";
await import(R + "tools/osm-import/src/tiles-install.ts");
const { LUBLIN_CHUNKS, buildingView, groundView, terrainView } = await import(R + "packages/sim/src/content/lublin/index.ts");
const M = R + "packages/engine/src/renderer/mapcity/";
const { readFileSync, writeFileSync } = await import("node:fs");
const { MapEntries } = await import(M + "map-entries.ts");
const { facadeFrame, hiddenWall } = await import(M + "facade-frame.ts");
const { withLandmark, isLandmarkFrame } = await import(M + "landmarks/index.ts");
const { landmarkAt } = await import(M + "landmarks/match.ts");
const { planNearFrames, planFarSolids } = await import(M + "cell-plan.ts");
const { findSpans, planNearCanyon } = await import(M + "canyon-plan.ts");
const { bakeSlots } = await import(M + "facade-props.ts");
const { MeshSink } = await import(R + "packages/engine/src/renderer/mesh-sink.ts");
const { parseCityProps, mergeCityProps } = await import(R + "packages/engine/src/renderer/city-props.ts");
const { boundsOf, centroid, distanceToBox } = await import(M + "polygon.ts");
const { toRing, cellKey, cellBounds } = await import(M + "map-cells.ts").catch(() => ({}));
const poly = await import(M + "polygon.ts");
const ring = toRing ?? poly.toRing ?? ((o:any, at:any) => poly.cleanRing(o.map((p:any) => ({ x: p.x + at.x, z: p.z + at.z }))));
const key = cellKey ?? ((x:number, z:number) => `${Math.floor(x/128)}:${Math.floor(z/128)}`);
const glb = (f:string) => { const b = readFileSync(R + "packages/app/public/city/" + f); return parseCityProps(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const props = mergeCityProps(glb("city-props.glb"), glb("extra-props.glb"));
const E = new MapEntries();
const cells = new Map<string, number[]>();
const src = new Map<number, any>();
let id = 1;
for (const c of LUBLIN_CHUNKS) {
  const t:any = terrainView(c), g = t.grid;
  const tid = id++;
  E.terrains.set(tid, { grid: g, open: t.open, bounds: { minX: g.originX, maxX: g.originX + (g.cols-1)*g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows-1)*g.cell }, mesh: null });
  for (const b of c.buildings) {
    const view:any = buildingView(b, c.district), at = { x: b.x, y: b.y, z: b.z };
    const r = ring(view.outline, at); if (r.length < 3) { id++; continue; }
    const q = centroid(r), k = key(q.x, q.z), i = id++;
    E.addBuilding(i, { ring: r, view, at, base: at.y, bounds: boundsOf(r), cell: k, landmark: landmarkAt(at.x, at.z, view.outline.length) });
    src.set(i, { ...b, district: c.district });
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(i);
  }
}
const names = ["none","tenement","modern","civic","church","industrial","block"];
const count = (m:any, k:string) => { m[k] = (m[k] ?? 0) + 1; };
const T:any = { all: 0, style: {}, styleDistrict: {}, styleUse: {}, use: {}, district: {}, attic: {}, roof: {}, wall: {}, heritage: 0, source: {}, rise: {}, shopfront: {}, levels: {}, recipe: [], landmarkHist: 0, doorways: [], cornice: 0, string: 0, neon: 0, tower: 0, parts: 0, buildingUseDistrict: {}, material: 0, colour: 0, winStyle: {}, visWalls: {}, balconyFree: 0 };
const cellRows:any[] = [];
const frameOf = (i:number) => { const e = E.buildings.get(i); return withLandmark(facadeFrame(E.building(i, e), E.neighbourAt, E.neighboursNear, E.mapEdgeAt), e.landmark); };
const tris = (s:any) => s.indices.length / 3, verts = (s:any) => s.positions.length / 3;
let winAll = 0;
for (const [k, ids] of cells) {
  const t0 = performance.now();
  const frames = ids.map(frameOf);
  const spans = frames.flatMap((f:any) => findSpans(f, E.acrossAt));
  const t1 = performance.now();
  const far = new MeshSink(); planFarSolids(far, frames);
  const t2 = performance.now();
  const one = (lite:boolean) => { const s = new MeshSink(), slots:any[] = []; const a = performance.now(); planNearFrames(s, frames, lite, (x:any) => slots.push(x) > 0, () => []); const pv = verts(s); bakeSlots(s, props, slots, lite); const bv = verts(s); planNearCanyon(s, spans, lite, E.drawnGround); return { ms: performance.now() - a, v: verts(s), t: tris(s), plan: pv, slots: bv - pv, canyon: verts(s) - bv, n: slots.length }; };
  const hi = one(false), lo = one(true);
  let win = 0, wall = 0, base = 0;
  { const s = new MeshSink(); const { planNearBuilding } = await import(M + "facade-plan.ts"); for (const f of frames) if (!isLandmarkFrame(f)) planNearBuilding(s, f); base = verts(s); }
  for (let j = 0; j < ids.length; j++) {
    const f:any = frames[j], b = src.get(ids[j]!), lm = isLandmarkFrame(f);
    T.all++;
    if (lm) { T.recipe.push(`${b.id} ${b.name ?? ""}`); continue; }
    const st = names[f.style.window] ?? "?";
    count(T.style, st); count(T.use, b.use); count(T.district, b.district); count(T.styleDistrict, `${b.district}|${st}`); count(T.styleUse, `${b.use}|${st}`);
    count(T.attic, f.style.attic?.kind ?? f.style.attic); count(T.roof, `${b.roofShape ?? "(brak)"}→${f.style.roof?.kind ?? f.style.roof}`); count(T.wall, f.style.wallMaterial ?? f.style.surface ?? f.style.surfaces?.wall ?? "?");
    if (b.heritage) T.heritage++; count(T.source, b.source ?? "?"); count(T.levels, String(Math.min(b.levels, 12)));
    if (f.b.rise > 0) count(T.rise, b.district); if (f.style.shopfront) count(T.shopfront, b.district);
    if (f.b.doorways?.length) T.doorways.push(b.id); if (f.style.cornice) T.cornice++; if (f.style.stringCourse) T.string++; if (f.style.neonTrim) T.neon++; if (b.tower || b.mappedTower) T.tower++; if (b.parts) T.parts++; if (b.material) T.material++; if (b.colour) T.colour++;
    const rows = Math.max(0, Math.floor((f.eave - f.b.base - f.ground) / f.storey + 1e-6));
    for (const w of f.walls) { if (hiddenWall(f, w)) { count(T.visWalls, "ukryta"); continue; } if (w.blind) { count(T.visWalls, "ślepa"); continue; } if (!w.bay || f.style.window === 0) { count(T.visWalls, "bez okien"); continue; } count(T.visWalls, "z oknami"); const n = Math.round(w.length / w.bay) * rows; win += n; wall += w.length; T.winStyle[st] = (T.winStyle[st] ?? 0) + n; }
  }
  winAll += win;
  const b0 = E.buildings.get(ids[0]!);
  cellRows.push({ k, n: ids.length, frameMs: +(t1-t0).toFixed(1), farMs: +(t2-t1).toFixed(1), nearMs: +hi.ms.toFixed(1), farV: verts(far), farT: tris(far), nearV: hi.v, nearT: hi.t, facV: base, plan: hi.plan, slotsV: hi.slots, canyonV: hi.canyon, slots: hi.n, liteV: lo.v, liteT: lo.t, liteMs: +lo.ms.toFixed(1), win, wall: Math.round(wall) });
}
const pick:any = {};
for (const [i, b] of src) if (["w67499277","w66330644"].includes(b.id)) { const f:any = frameOf(i); pick[b.id] = { cell: E.buildings.get(i).cell, data: { ...b, outline: undefined, parts: undefined }, style: f.style, storey: f.storey, ground: f.ground, eave: f.eave, top: f.top, base: f.b.base, rise: f.b.rise, doorways: f.b.doorways, plates: f.b.plates, walls: f.walls.map((w:any) => ({ len: +w.length.toFixed(2), bay: +w.bay?.toFixed(3), blind: w.blind, hidden: hiddenWall(f, w), covered: w.coveredTo, n: [+w.nx.toFixed(2), +w.nz.toFixed(2)] })) }; }
const sum = (f:string) => cellRows.reduce((a, c) => a + c[f], 0), sorted = (f:string) => cellRows.map((c) => c[f]).sort((a, b) => a - b), q = (f:string, p:number) => sorted(f)[Math.floor(p * (cellRows.length - 1))];
const S:any = {}; for (const f of ["n","frameMs","farMs","nearMs","farV","farT","nearV","nearT","facV","plan","slotsV","canyonV","slots","liteV","liteT","liteMs","win","wall"]) S[f] = { sum: +sum(f).toFixed(0), med: q(f,.5), p90: q(f,.9), max: q(f,1) };
// Budżet bliskich siatek wokół gracza przy klinice, dla 3 jakości.
const parse = (k:string) => k.split(/[:,_]/).map(Number);
const around = (x:number, z:number, r:number) => { const cs = cellRows.filter((c) => { const [i, j] = parse(c.k) as [number, number]; return Math.hypot(distanceToBox(x, z, { minX: i*128, maxX: i*128+128, minZ: j*128, maxZ: j*128+128 })) < r; }); return { cells: cs.length, nearT: cs.reduce((a,c)=>a+c.nearT,0), nearV: cs.reduce((a,c)=>a+c.nearV,0), liteT: cs.reduce((a,c)=>a+c.liteT,0), liteV: cs.reduce((a,c)=>a+c.liteV,0), win: cs.reduce((a,c)=>a+c.win,0) }; };
const near = { klinika170: around(320,-75,170), klinika130: around(320,-75,130), klinika80: around(320,-75,80), start80: around(0,0,80), start170: around(0,0,170) };
writeFileSync(process.argv[2]!, JSON.stringify({ T, winAll, S, near, pick, cellRows: cellRows.sort((a,b)=>b.nearV-a.nearV) }, null, 1));
console.log(JSON.stringify({ T, winAll, S, near }, null, 1).slice(0, 14000));
