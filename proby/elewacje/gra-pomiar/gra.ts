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
const verts = (s:any) => s.positions.length / 3, tri = (s:any) => s.indices.length / 3;
const out:any = { budynki: en.buildings.size, doorways: [], passages: [], bracket: 0, slots: {}, plates: 0, spans: 0, freeWin: {}, rows: [] };
const mk = (frames:any[], lite:boolean) => { const s = new MeshSink(), slots:any[] = []; const a = performance.now(); planNearFrames(s, frames, lite, (x:any) => slots.push(x) > 0, () => []); bakeSlots(s, props, slots, lite); planNearCanyon(s, frames.flatMap((f:any) => findSpans(f, en.acrossAt)), lite, en.drawnGround); return { ms: performance.now() - a, s, slots }; };
const all = new Map([...cells].map(([k, ids]) => [k, ids.map(frame)]));
for (let r = 0; r < 2; r++) for (const f of all.values()) mk(f, false); // rozgrzanie
for (const [k, fs] of all) {
  const hi = [0,1,2].map(() => mk(fs, false)), h = hi.sort((a, b) => a.ms - b.ms)[1]!, l = mk(fs, true);
  for (const s of h.slots) out.slots[s.kind] = (out.slots[s.kind] ?? 0) + 1;
  let win = 0, fac = new MeshSink();
  fs.forEach((f:any, j:number) => {
    const b = src.get(cells.get(k)![j]!);
    if (f.b.doorways?.length) out.doorways.push([b?.id ?? "?", b?.name ?? "", f.b.doorways.map((d:any) => `${d.width}×${(d.top-d.bottom).toFixed(1)}`).join(" "), f.b.passages?.length ?? 0, isLandmarkFrame(f)]);
    if (f.b.bracketSigns) out.bracket++; if (f.b.plates?.length) out.plates++;
    if (isLandmarkFrame(f)) return; planNearBuilding(fac, f);
    const rows = Math.max(0, Math.floor((f.eave - f.b.base - f.ground) / f.storey));
    for (const w of f.walls) if (!hiddenWall(f, w) && !w.blind && w.bay > 0) win += rows * Math.round(w.length / w.bay);
  });
  out.rows.push({ k, n: fs.length, ms: +h.ms.toFixed(1), v: verts(h.s), t: tri(h.s), liteMs: +l.ms.toFixed(1), liteV: verts(l.s), liteT: tri(l.s), win, facT: tri(fac), facV: verts(fac) });
}
out.rows.sort((a:any, b:any) => b.v - a.v);
const box = (k:string) => { const [i, j] = k.split(":").map(Number) as [number, number]; return { minX: i*128, maxX: i*128+128, minZ: j*128, maxZ: j*128+128 }; };
const near = (x:number, z:number, r:number) => out.rows.filter((c:any) => distanceToBox(x, z, box(c.k)) < r).reduce((a:any, c:any) => ({ kom: a.kom+1, t: a.t+c.t, v: a.v+c.v, liteT: a.liteT+c.liteT, win: a.win+c.win }), { kom: 0, t: 0, v: 0, liteT: 0, win: 0 });
out.kolo = { klinika170: near(320,-75,170), klinika80: near(320,-75,80), zielona80: 0 };
const srt = (f:string) => out.rows.map((c:any) => c[f]).sort((a:number,b:number)=>a-b), q = (f:string) => { const s = srt(f); return [s[Math.floor(.5*(s.length-1))], s[Math.floor(.9*(s.length-1))], s.at(-1), +s.reduce((a:number,b:number)=>a+b,0).toFixed(0)]; };
out.q = Object.fromEntries(["n","ms","v","t","liteMs","liteV","liteT","win","facT"].map((f) => [f, q(f)]));
const pick = [...src].filter(([, b]) => ["w67499277","w66330644"].includes(b?.id)).map(([i, b]) => { const f = frame(i); const only = mk([f], false), lite = mk([f], true); return { id: b.id, nearT: tri(only.s), liteT: tri(lite.s), slots: only.slots.map((s:any) => s.kind + "@y" + s.at.y.toFixed(1)), rise: f.b.rise, clutter: f.b.clutter, walls: f.walls.filter((w:any) => !w.blind).map((w:any) => ({ a: w.a, len: w.length, bay: w.bay, door: doorwaysOn(w, f.b.doorways ?? []) })) }; });
out.pick = pick;
writeFileSync(process.argv[2]!, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ...out, rows: out.rows.slice(0, 8) }));
