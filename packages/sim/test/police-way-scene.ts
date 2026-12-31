import { type SaveSnapshot, hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { onRoad } from "../src/content/lublin/roads";
import type { PoliceCall, PoliceStage, PoliceUnit } from "../src/world/components/police";
import { poseOn, progressOn } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { PARKED_INPUT } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { lanePose } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { carAt, teleportPlayer } from "./helpers";
import { hitsOf } from "./crash-pace-scene";

/*
 * A unit of Tessen's driving to a call along Grafa's lane, 170 m of it, with something standing on it, in her sight
 * (G-1805, G-1802): 10:00, seed 3, no traffic but what a scene puts there. Shared by the tests of where it stops and
 * what it goes round.
 */

export const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
/** The lane the scenes drive: Grafa's, another street's within `onStreet`. */
let lane = GRAFA;
/** `scene` on the lane of the traffic's first route along `street`. */
export const onStreet = <T>(street: string, scene: () => T): T => {
  lane = TRAFFIC_ROUTES.find((r) => r.street === street)!;
  try {
    return scene();
  } finally {
    lane = GRAFA;
  }
};
const [A, B] = patrolBeats().map((b) => b.unit);
/** `tessen-hover`'s half width and half length (m). */
export const [HALF_W, HALF_L] = [1.12, 2.3];
/** The half sizes of the sedan a scene puts there (m). */
export const SEDAN = { w: 0.9, l: 2.2 };

/** Grafa's lane from `s0` m along it, 170 m, a point each 2 m as the lanes have them in a bend: 8.5 m of carriageway from 190 m on, 6.9 m at 146–166 m. */
export const way = (s0: number): LanePath => {
  const points = Array.from({ length: 86 }, (_, k) => lanePose(lane, s0 + 2 * k)).map((p) => [p.x, p.z] as const);
  return lanePath(points, points.map(() => lane.speed));
};

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};
export const morningOnGrafa = (): Simulation => Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");

const callAt = (s: number): PoliceCall => {
  const p = lanePose(lane, s, 7.4);
  return { at: { x: p.x, y: 0, z: p.z }, kind: "secure", seconds: 60 };
};
export const unitOf = (unit: number, call: PoliceCall, stage: PoliceStage, along: number, path: LanePath): PoliceUnit => ({
  unit, id: patrolId(unit), call, stage, path, along, left: stage === "respond" ? 0 : 600, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [],
});

/** What stands on the lane: where along the way, right of it (m) and its heading off the way's (rad). */
export interface Spot {
  readonly at: number;
  readonly lat?: number;
  readonly yaw?: number;
}
const common = (sim: Simulation, s0: number, { at, lat = 0, yaw = 0 }: Spot) => {
  const p = poseOn(way(s0), at);
  const g = ground(p.x + p.tz * lat, p.z - p.tx * lat, 0);
  const turned = Math.atan2(p.tx, p.tz) + yaw;
  return { id: nextCarId(sim.world), position: { ...g }, prevPosition: { ...g }, yaw: turned, prevYaw: turned, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 } } as const;
};
/** One of the traffic's standing there, `damage` of a wreck. */
export const vehicleOn = (sim: Simulation, s0: number, spot: Spot, damage = 0): Entity =>
  sim.world.add({ ...common(sim, s0, spot), vehicle: { route: 0, index: 0, guest: false, half: SEDAN, s: 0, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage } } as Entity);
/** A sedan with physics standing there, nobody in it. */
export const sedanOn = (sim: Simulation, s0: number, spot: Spot): Entity => {
  const e = common(sim, s0, spot);
  return sim.world.add({ ...e, car: carAt(sim, "sedan", e.position.x, e.position.z, e.yaw, e.position.y) } as Entity);
};
/** Another unit on another call parked there. */
export const parkedOn = (sim: Simulation, s0: number, at: number): void => void sim.session.police.units.push(unitOf(B!, callAt(s0 + at + 10), "engage", at, way(s0)));

/** A corner of its car this far over the edge is still on the carriageway (m): with nothing on its way it cuts Grafa's edge by 0.2 m. */
const KERB = 0.3;
/** Does a unit's car, its middle at `p` heading `yaw`, stand on the carriageway with all four corners? */
const onCarriageway = (p: { x: number; z: number }, yaw: number): boolean => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return [KERB - HALF_W, HALF_W - KERB].every((w) => [-HALF_L, HALF_L].every((l) => onRoad(p.x + c * w + s * l, p.z - s * w + c * l)));
};

export interface Way {
  /** When its tail is past `past` m along the way (s, -1 never), when it first stood (s, -1 never) and the longest it stood (s). */
  passed: number;
  stop: number;
  stood: number;
  /** Its middle along the way where it first stood, and at the end (m). */
  stopAt: number;
  along: number;
  /** Its middle right of the way at the end (m). */
  lat: number;
  /** Its furthest aside (m, negative to its left), how long it was off the carriageway (s, `KERB`), the hits it took part in. */
  aside: number;
  off: number;
  hits: number;
  /** When it stopped driving there, or the drive's length (s). */
  t: number;
}

/**
 * A on its way along Grafa from `s0` to a call 20 m past its end, `put` on it what `put` puts there, `seconds` at most; she
 * stands 110 m on and 7 m right of the lane and watches it. `row`: B of its own call parked that far along it (m).
 */
export const driveWay = (s0: number, put: (sim: Simulation) => void, past: number, seconds = 30, row?: number): Way => {
  const sim = morningOnGrafa();
  const path = way(s0);
  const pose = lanePose(lane, s0 + 110, 7);
  const spot = ground(pose.x, pose.z, 0.05);
  teleportPlayer(sim, spot, pose.yaw);
  const a = unitOf(A!, callAt(s0 + path.length + 20), "respond", 0, path);
  sim.session.police.units.push(a);
  if (row !== undefined) sim.session.police.units.push(unitOf(B!, a.call, "engage", row, path));
  put(sim);
  sim.step();
  let facing = pose.yaw + Math.PI;
  const out: Way = { passed: -1, stop: -1, stood: 0, stopAt: 0, along: 0, lat: 0, aside: 0, off: 0, hits: 0, t: 0 };
  const hits = hitsOf(sim);
  let stand = 0;
  for (let i = 0; i < seconds * 60 && a.stage === "respond"; i++) {
    teleportPlayer(sim, spot, facing);
    sim.step();
    const c = sim.world.with("car").entities.find((e) => e.id === a.id);
    if (!c) throw new Error("A keeps its body in her sight");
    facing = Math.atan2(c.position.x - spot.x, c.position.z - spot.z);
    stand = Math.hypot(c.car.vel.x, c.car.vel.z) < 0.05 ? stand + 1 / 60 : 0;
    if (stand > 0.5 && out.stop < 0) [out.stop, out.stopAt] = [i / 60 - 0.5, a.along];
    out.stood = Math.max(out.stood, stand);
    if (Math.abs(a.aside) > Math.abs(out.aside)) out.aside = a.aside;
    if (!onCarriageway(c.position, c.yaw)) out.off += 1 / 60;
    const on = poseOn(path, a.along);
    out.lat = (c.position.x - on.x) * on.tz - (c.position.z - on.z) * on.tx;
    if (out.passed < 0 && a.along > past + HALF_L) out.passed = i / 60;
    out.t = (i + 1) / 60;
  }
  out.hits = hits.filter((h) => h.vehicleId === a.id || h.other === a.id).length;
  // Arrived it rolls to a stop yet.
  for (let i = 0; i < 60 && a.stage !== "respond"; i++) sim.step();
  const c = sim.world.with("car").entities.find((e) => e.id === a.id);
  out.along = c ? progressOn(path, c.position.x, c.position.z, a.along) : a.along;
  return out;
};
