import { src, frame, isLm, cellOf, M, FF } from "./swiat.ts";
import { writeFileSync } from "node:fs";
const { stackTiers } = await import(M + "vertical-plan.ts") as any;
const { shopBlades } = await import(M + "sign-plan.ts") as any;
const { venueBoards } = await import(M + "venue-plan.ts") as any;
const out:any[] = [];
for (const [i, b] of src) {
  const f = frame(i); const c = f.b.ring.reduce((a:any,p:any)=>({x:a.x+p.x/f.b.ring.length,z:a.z+p.z/f.b.ring.length}),{x:0,z:0});
  const sw = f.walls.filter((w:any)=>!w.blind && !FF.hiddenWall(f,w));
  const mx = sw.find((w:any)=>w.bay>0); const st = mx ? FF.metaStorey(FF.frameWallMeta(f,mx)[0]) : 0;
  const rows = st>0 ? Math.max(0, Math.floor((f.eave-f.b.base-1.25*st)/st)) : 0;
  out.push({ i, id: b?.id ?? null, name: b?.name ?? f.b.name ?? "", d: b?.district ?? "gra", use: f.b.use, her: !!b?.heritage, lm: isLm(f), lv: f.b.levels, h: +(f.top-f.b.base).toFixed(1), base:+f.b.base.toFixed(2), foot:+f.b.foot.toFixed(2), eave:+f.eave.toFixed(2), top:+f.top.toFixed(2), st, rows,
    x:+c.x.toFixed(1), z:+c.z.toFixed(1), cell: cellOf.get(i), win: f.style.window, shop: f.style.shopfront, attic: f.style.attic, roof: f.style.roof, roofH: f.b.roof??0, rise: f.b.rise??0, tiers: stackTiers(f).length, clutter: f.b.clutter??0, neon: f.style.neonTrim, plaster: f.style.plaster, det: f.style.wallDetail, look: f.b.look, lifted: !!f.b.lifted, canopy: !!f.b.canopy, tower: f.style.freeTower, brackets: !!f.b.bracketSigns,
    area: +(f.box.halfLong*f.box.halfShort*4).toFixed(0), doors: f.b.doorways?.length??0, pass: f.b.passages?.length??0, venues: (f.b.venues??[]).map((v:any)=>v.name), plates:(f.b.plates??[]).length, blades: isLm(f)?0:shopBlades(f).length, rem: f.b.remembrance?.length ?? 0,
    walls: sw.map((w:any)=>[+w.a.x.toFixed(2),+w.a.z.toFixed(2),+w.b.x.toFixed(2),+w.b.z.toFixed(2),+w.length.toFixed(2),+w.bay.toFixed(2)]) });
}
writeFileSync(process.argv[2]!, JSON.stringify(out));
console.log(out.length);
