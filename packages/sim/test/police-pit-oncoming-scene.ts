import { bodySpec } from "@seki/core";
import { TRAFFIC_ROUTES, type TrafficRoute, projectOn } from "../src/content/traffic";
import { lanePointsNear } from "../src/world/police-lanes";
import { runs } from "../src/world/police-pursuit";
import { lanePose } from "../src/world/traffic";
import { attitude } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { type ApproachScene, type Car, type Straight, approachScene } from "./police-pit-approach-scene";
import { carAt } from "./helpers";

/*
 * The draw up with a car oncoming on the other way's lane (ADR-0116 stage 6f): Lubartowska's lane her way, one lane
 * each way, so the unit's free side is the other way's lane. Her at `speed`, the unit 12 m behind her, a sedan `ahead`
 * m before her on the other way's lane held at `oncoming` m/s towards her along its axis (`police-pit-oncoming.test.ts`).
 */

export const LUBARTOWSKA: Straight = { name: "Lubartowska", route: "Lubartowska#podzamcze-0-1.8:b", s: 50, end: 400 };

/** Do two cars' footprints overlap (separating axes)? */
const overlap = (a: Car, b: Car): boolean => {
  const axes = [a, b].flatMap((c) => {
    const y = attitude(c.car.q).yaw;
    return [{ x: Math.sin(y), z: Math.cos(y) }, { x: Math.cos(y), z: -Math.sin(y) }];
  });
  const [ha, hb] = [bodySpec(a.car.model).half, bodySpec(b.car.model).half];
  const d = { x: b.car.pos.x - a.car.pos.x, z: b.car.pos.z - a.car.pos.z };
  return axes.every((n) => {
    const dot = (u: { x: number; z: number }): number => Math.abs(u.x * n.x + u.z * n.z);
    const [ra, rb] = [ha.z * dot(axes[0]!) + ha.x * dot(axes[1]!), hb.z * dot(axes[2]!) + hb.x * dot(axes[3]!)];
    return Math.abs(d.x * n.x + d.z * n.z) <= ra + rb;
  });
};

export interface OncomingRun {
  /** When the unit's car first touched the oncoming one (s), or -1. */
  readonly hit: number;
  /** When its PIT began (s), or -1. */
  readonly pit: number;
  /** The unit's most off her line to her left, onto the other way's lane (m). */
  readonly out: number;
  /** When the oncoming car came level with it (s), or -1, and its off her line to her left then (m), or NaN. */
  readonly passed: number;
  readonly passing: number;
  /** The oncoming car's most off its own lane's axis over its first `ASTRAY_OVER` m (m). */
  readonly astray: number;
}

/** How far on the oncoming car's keeping to its lane is read (m). */
export const ASTRAY_OVER = 100;

/** The lane 3.2 m to her left (within 2.5 m), `ahead` m on along her lane from her start, its way hers ("same") or the other. */
const laneOnLeft = (straight: Straight, ahead: number, way: "same" | "other"): { readonly route: TrafficRoute; readonly s: number } => {
  const route = TRAFFIC_ROUTES.find((r) => r.id === straight.route)!;
  const p = lanePose(route, straight.s + ahead, 0);
  const f = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
  const probe = { x: p.x - Math.cos(p.yaw) * 3.2, z: p.z + Math.sin(p.yaw) * 3.2 };
  const q = lanePointsNear(probe.x, probe.z, 2.5).filter((l) => runs(l, f) === (way === "same")).sort((a, b) => a.d - b.d)[0];
  if (!q) throw new Error(`no lane ${way} on ${straight.name} ${ahead} m on`);
  return { route: TRAFFIC_ROUTES[q.route]!, s: q.s };
};

/** Off `route`'s axis at (x, z), and the axis's point `on` m on from there along it. */
const onAxis = (route: TrafficRoute, x: number, z: number, on = 0): { readonly off: number; readonly x: number; readonly z: number; readonly yaw: number } => {
  const s = projectOn(route.points, x, z).s;
  const [a, p] = [lanePose(route, s, 0), lanePose(route, s + on, 0)];
  return { off: Math.hypot(x - a.x, z - a.z), x: p.x, z: p.z, yaw: p.yaw };
};

/** The angle from `a` to `b`, wrapped to (-pi, pi]. */
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** A standing sedan on the lane 3.2 m to her left (within 2.5 m), `ahead` m on along her lane from her start, its way hers ("same") or the other. */
export const sedanOnLeft = (s: ApproachScene, straight: Straight, ahead: number, way: "same" | "other"): Car => {
  const lane = laneOnLeft(straight, ahead, way);
  const lp = lanePose(lane.route, lane.s, 0);
  const car = carAt(s.sim, "sedan", lp.x, lp.z, lp.yaw);
  const at = { x: lp.x, y: 0, z: lp.z };
  const o = s.sim.world.add({ id: 9_990_002, position: at, prevPosition: { ...at }, yaw: lp.yaw, prevYaw: lp.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  placeEntity(o, car);
  return o;
};

export const oncomingRun = (ahead: number, { speed = 13, oncoming = 13, seconds = 12 } = {}): OncomingRun => {
  const s = approachScene(LUBARTOWSKA, { speed });
  const o = sedanOnLeft(s, LUBARTOWSKA, ahead, "other");
  const lane = laneOnLeft(LUBARTOWSKA, ahead, "other").route;
  const start = { ...o.car.pos };
  const unit = s.body(s.units[0]!)!;
  let [hit, pit, out, passed, passing, astray] = [-1, -1, 0, -1, Number.NaN, 0];
  for (let i = 0; i < seconds * 60; i++) {
    if (hit < 0) {
      // Its driver: on at its speed along its lane's axis, as the traffic goes (G-1858): each step to the axis's
      // point a step on, turned to it, where straight on from its start it drifted 2 m off onto the unit's lane.
      const a = onAxis(lane, o.car.pos.x, o.car.pos.z, oncoming / 60);
      o.car.vel = { x: (a.x - o.car.pos.x) * 60, y: o.car.vel.y, z: (a.z - o.car.pos.z) * 60 };
      o.car.ang = { x: 0, y: turn(attitude(o.car.q).yaw, a.yaw) * 60, z: 0 };
      [o.car.hold, o.car.asleep] = [null, false];
    }
    s.step();
    if (Math.hypot(o.car.pos.x - start.x, o.car.pos.z - start.z) <= ASTRAY_OVER) astray = Math.max(astray, onAxis(lane, o.car.pos.x, o.car.pos.z).off);
    const yaw = s.yaw();
    const lat = -((unit.car.pos.x - s.her.car.pos.x) * Math.cos(yaw) - (unit.car.pos.z - s.her.car.pos.z) * Math.sin(yaw));
    out = Math.max(out, lat);
    const gap = (o.car.pos.x - unit.car.pos.x) * Math.sin(yaw) + (o.car.pos.z - unit.car.pos.z) * Math.cos(yaw);
    if (passed < 0 && gap <= 0) [passed, passing] = [i / 60, lat];
    if (pit < 0 && s.pits().length > 0) pit = i / 60;
    if (hit < 0 && overlap(unit, o)) hit = i / 60;
  }
  return { hit, pit, out, passed, passing, astray };
};
