import { type SaveSnapshot, hm } from "@seki/core";
import { appendFileSync } from "node:fs";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { onRoad } from "../src/content/lublin/roads";
import { inBuilding } from "../src/content/lublin/places";
import { poseOn } from "../src/world/police-driver";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";
export const env = (globalThis as any).process.env;
let morning: SaveSnapshot | null = null;
const ten = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};
export interface Setup { route: number; s: number; seed: number; dens: string; /** second call this much further along, once the first is there */ next?: number; secs?: number; her?: number; tag?: string; wreck?: number; from?: number; to?: number }
const HB = new DataView(new ArrayBuffer(8)); let HH = 0;
const r1 = (x: number) => +x.toFixed(1);
export const run = (o: Setup): any => {
  const R = TRAFFIC_ROUTES[o.route]!;
  const sim = Simulation.fromSnapshot({ ...ten(), seed: o.seed }, undefined, "off", o.dens as any);
  // Off the carriageway beside the street, short of the call.
  let spot: any = null;
  for (const back of [o.her ?? 60, 50, 70, 40, 80, 30, 90]) for (let lat = 5; lat <= 16 && !spot; lat += 0.5) for (const sg of [1, -1]) {
    const p = lanePose(R, Math.max(0, o.s - back), lat * sg);
    let ok = !inBuilding(p.x, p.z); for (let a = 0; a < 8 && ok; a++) if (onRoad(p.x + 1.2 * Math.cos(a * 0.785), p.z + 1.2 * Math.sin(a * 0.785))) ok = false;
    if (ok && !spot) spot = ground(p.x, p.z, 0.05);
  }
  if (!spot) return { ...o, none: true };
  teleportPlayer(sim, spot, 0);
  for (let i = 0; i < 300; i++) sim.step();
  if (o.wreck !== undefined) {
    let w: any; for (let i = 0; i < 7200 && !w; i++) { sim.step(); w = ([...sim.world.with("vehicle")] as any[]).find((e) => e.vehicle.route === o.route && !e.vehicle.patrol && Math.abs(e.vehicle.s - o.wreck!) < 3); }
    if (!w) return { ...o, none: true, units: [], hits: [] };
    w.vehicle.damage = 1; w.vehicle.v = 0; for (let i = 0; i < 1200; i++) sim.step();
  }
  const callAt = (s: number) => { const p = lanePose(R, Math.min(R.length, s), 6); return { at: { x: p.x, y: 0, z: p.z }, kind: "secure" as const, seconds: 90 }; };
  let t = 0; HH = 2166136261 | 0;
  const recs = new Map<number, any>();
  const hits: any[] = []; const civ: any[] = [];
  const all = () => [...sim.world] as any[];
  const unitOf = (id: number) => sim.session.police.units.find((u) => u.id === id);
  sim.bus.on("VehicleHit", (h: any) => {
    const u = unitOf(h.vehicleId) ?? unitOf(h.other); if (!u) return;
    const oid = u.id === h.vehicleId ? h.other : h.vehicleId;
    const x = oid === null ? null : all().find((e) => e.id === oid); const me = all().find((e) => e.id === u.id);
    if (!me) return;
    const known = hits.find((k) => k.u === u.id && k.oid === oid && t - k.last < 2);
    if (known) { known.kJ = Math.max(known.kJ, r1(h.energy / 1000)); known.last = t; known.n++; return; }
    const f = Math.sin(me.yaw), g = Math.cos(me.yaw); const d = x ? { dx: x.position.x - me.position.x, dz: x.position.z - me.position.z } : null;
    const q = projectOn(R.points, me.position.x, me.position.z);
    const on = poseOn(u.path, u.along);
    hits.push({ t: r1(t), last: t, n: 1, u: u.id, oid, stage: u.stage, S: Math.round(q.s), off: r1(q.d), togo: Math.round(u.path.length - u.along), x: r1(me.position.x), z: r1(me.position.z), v: r1(Math.hypot(me.car.vel.x, me.car.vel.z)), lat: r1((me.position.x - on.x) * on.tz - (me.position.z - on.z) * on.tx), aside: r1(u.aside), kJ: r1(h.energy / 1000),
      who: x?.vehicle ? { r: x.vehicle.route, v: r1(x.vehicle.v), as: r1(x.vehicle.aside), l: x.vehicle.half.l } : x?.parkedCar ? "parked" : x?.police ? "unit" : x?.car ? "car" : x ? "?" : "wall", ...(d ? { fwd: r1(d.dx * f + d.dz * g), right: r1(d.dx * g - d.dz * f), turn: r1(Math.atan2(Math.sin(x.yaw - me.yaw), Math.cos(x.yaw - me.yaw))) } : {}) });
  });
  sim.session.police.calls.push(callAt(o.s) as any);
  let second = -1; const secs = o.secs ?? 150; let after = 0; let first = -1;
  let yaw = 0;
  for (let i = 0; i < secs * 60; i++) {
    const target = sim.session.police.units.filter((u) => u.stage === "respond").at(-1) ?? sim.session.police.units[0];
    const e = target && all().find((x) => x.id === target.id);
    const p = e ? e.position : target ? poseOn(target.path, target.along) : null;
    if (p) yaw = Math.atan2(p.x - spot.x, p.z - spot.z) + (e ? 0 : Math.PI);
    teleportPlayer(sim, spot, yaw);
    sim.step(); t = (i + 1) / 60; for (const e of all()) if (e.vehicle || e.car) for (const x of [e.id, e.position.x, e.position.z, e.yaw]) HB.setFloat64(0, x), HH = Math.imul(HH ^ HB.getUint32(0), 16777619), HH = Math.imul(HH ^ HB.getUint32(4), 16777619);
    for (const u of sim.session.police.units) {
      let r = recs.get(u.id);
      if (!r) recs.set(u.id, (r = { u: u.id, from: r1(t), len: Math.round(u.path.length), t0: t, arr: -1, stand: 0, longest: 0, where: null, off: 0, offs: [], body: 0, asideMax: 0, path: u.path }));
      if (r.arr < 0 && u.stage !== "respond") { r.arr = r1(t - r.t0); r.S = Math.round(projectOn(R.points, poseOn(u.path, u.along).x, poseOn(u.path, u.along).z).s); if (first < 0) first = t; }
      if (u.stage !== "respond") continue;
      const b = all().find((x) => x.id === u.id); if (!b) { r.stand = 0; continue; }
      r.body += 1 / 60; const v = Math.hypot(b.car.vel.x, b.car.vel.z);
      r.stand = v < 0.5 ? r.stand + 1 / 60 : 0;
      if (Math.abs(u.aside) > Math.abs(r.asideMax)) r.asideMax = r1(u.aside);
      if (r.stand > r.longest) { r.longest = r.stand; if (Math.floor(r.stand) !== Math.floor(r.stand - 1 / 60)) { const on = poseOn(u.path, u.along); const f = on.tx, g = on.tz; r.where = { S: Math.round(projectOn(R.points, b.position.x, b.position.z).s), along: Math.round(u.along), togo: Math.round(u.path.length - u.along), t: r1(t), as: r1(u.aside), bl: r1(u.blocked), near: all().filter((x) => (x.vehicle || x.car) && x.id !== u.id).map((x) => { const dx = x.position.x - b.position.x, dz = x.position.z - b.position.z; return { id: x.id, k: x.police ? "unit" : x.car ? "car" : "tr" + x.vehicle.route + (x.vehicle.guest ? "g" : ""), fwd: r1(dx * f + dz * g), right: r1(dx * g - dz * f), turn: r1(Math.atan2(Math.sin(x.yaw - b.yaw), Math.cos(x.yaw - b.yaw))), v: r1(x.vehicle?.v ?? 0) }; }).filter((x) => x.fwd > -6 && x.fwd < 60 && Math.abs(x.right) < 9).sort((x, y) => x.fwd - y.fwd).slice(0, 5) }; } }
      if (!onRoad(b.position.x, b.position.z)) { r.off += 1 / 60; if (r.offs.length < 12 && (!r.lastOff || t - r.lastOff > 0.5)) { r.offs.push([r1(t), Math.round(projectOn(R.points, b.position.x, b.position.z).s), Math.round(u.along), Math.round(u.path.length - u.along), r1(b.position.x), r1(b.position.z), r1(u.aside), r1(v)]); r.lastOff = t; } }
      if (env.TR && i % 10 === 0 && t >= (o.from ?? 0) && t <= (o.to ?? 1e9)) { const f = Math.sin(b.yaw), g = Math.cos(b.yaw); const on = poseOn(u.path, u.along);
        const nb = all().filter((x) => (x.vehicle || x.car) && x.id !== u.id).map((x) => { const dx = x.position.x - b.position.x, dz = x.position.z - b.position.z; return { r: Math.hypot(dx, dz), s: `#${x.id}${x.police ? "U" : ""} r${x.vehicle?.route ?? "-"} f${(dx * f + dz * g).toFixed(1)} r${(dx * g - dz * f).toFixed(1)} v${(x.vehicle?.v ?? 0).toFixed(1)} as${(x.vehicle?.aside ?? 0).toFixed(1)} y${Math.atan2(Math.sin(x.yaw - b.yaw), Math.cos(x.yaw - b.yaw)).toFixed(1)}` }; }).sort((x, y) => x.r - y.r).slice(0, 4).filter((x) => x.r < 25).map((x) => x.s);
        appendFileSync(env.TR, `${o.tag ?? ""} ${t.toFixed(1)} u${u.id % 100} al${u.along.toFixed(1)} S${projectOn(R.points, b.position.x, b.position.z).s.toFixed(0)} lat ${((b.position.x - on.x) * on.tz - (b.position.z - on.z) * on.tx).toFixed(2)} as ${u.aside.toFixed(2)} bl ${u.blocked.toFixed(1)} v ${v.toFixed(1)} th${u.input.throttle.toFixed(1)} br${u.input.brake.toFixed(1)} st${u.input.steer.toFixed(1)} (${b.position.x.toFixed(1)},${b.position.z.toFixed(1)}) | ${nb.join(" ; ")}\n`); }
    }
    if (first >= 0 && o.next && second < 0 && t > first + 8) { second = t; sim.session.police.calls.push(callAt(o.s + o.next) as any); }
    // Settled: all there; a little on, for the traffic against the parked ones.
    const busy = sim.session.police.units.some((u) => u.stage === "respond") || (o.next && second < 0) || (second > 0 && t < second + 1);
    after = busy ? 0 : after + 1 / 60;
    if (after > (o.next ? 25 : 12)) break;
    if (sim.session.police.units.length === 0 && t > 5 && !busy) break;
  }
  return { h: HH >>> 0, route: o.route, s: o.s, seed: o.seed, dens: o.dens, next: o.next, wreck: o.wreck, t: r1(t), units: [...recs.values()].map(({ path, t0, stand, lastOff, ...r }) => ({ ...r, longest: r1(r.longest), off: r1(r.off), body: r1(r.body) })), hits: hits.map(({ last, ...h }) => h) };
};
