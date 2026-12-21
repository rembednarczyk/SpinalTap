import type { SaveSnapshot } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { SEEN_SHARE } from "../src/content/police-reach";
import { PATROL_RADIUS } from "../src/world/police-patrol";
import { SQUARE, blockOf, laneAt, offAcross } from "../src/world/police-block";
import { lanePose } from "../src/world/traffic";
import { fromYaw } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { securityKey } from "../src/world/reinforcements";
import { CREW_WAIT } from "../src/world/police-crew";
import { type BlockScene, BLOCK_STRAIGHTS, blockScene } from "./police-block-scene";
import { type ApproachScene, STRAIGHTS, approachScene, sceneOf } from "./police-pit-approach-scene";

/*
 * The road block (ADR-0116 stage 6g) on three of Lublin's streets: at level 3 the third unit of the hunt by id drives to a
 * junction on her lane 120–250 m before her, out of her sight, and stands across her lane there before she gets to it, its
 * crew out behind it; at level 2 none does. Once she is past it or off its lane it goes back to the hunt after her car; a
 * save on its way to the block and at it loads into the same block; the unit of the block never does a PIT.
 */

const SEEDS = [1, 3, 7] as const;
/** How far short of the block she is when its car is read square across (m). */
const NEAR = 30;
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const herS = (s: BlockScene): number => projectOn(TRAFFIC_ROUTES[s.route]!.points, s.her.car.pos.x, s.her.car.pos.z).s;
const blockerOf = (s: BlockScene) => s.units[2]!;

/** Her car put on her lane `at` m along it, at her speed along it. */
const putHer = (s: BlockScene, at: number, route = s.route): void => {
  const q = lanePose(TRAFFIC_ROUTES[route]!, at, 0);
  const v = Math.hypot(s.her.car.vel.x, s.her.car.vel.z);
  s.her.car.pos = { ...s.her.car.pos, x: q.x, z: q.z };
  s.her.car.q = fromYaw(q.yaw);
  s.her.car.vel = { x: Math.sin(q.yaw) * v, y: 0, z: Math.cos(q.yaw) * v };
  placeEntity(s.her, s.her.car);
};

/** Steps until the block stands (the unit past `respond` at it, its crew out), `most` s at most: when it was set, how far before her, and when it stood. */
const untilStands = (s: BlockScene, most = 20) => {
  const u = blockerOf(s);
  let [set, ahead, sight, stood, before, posts, square, out] = [-1, 0, 0, -1, 0, false, -1, -1];
  for (let i = 0; i < most * 60 && stood < 0; i++) {
    s.step();
    const b = blockOf(s.sim.domain.flags, u.id);
    if (b && set < 0) {
      const p = laneAt(b);
      [set, ahead, sight] = [i / 60, b.s - herS(s), Math.hypot(p.x - s.her.car.pos.x, p.z - s.her.car.pos.z)];
    }
    const body = s.body(u);
    if (b && body && u.stage === "arrive" && square < 0 && Math.abs(offAcross(body.yaw, laneAt(b))) <= SQUARE) square = i / 60;
    if (b && u.stage === "dismount" && out < 0) out = i / 60;
    // Its crew's posts as they get out: behind the car from her (farther along her lane than the car's middle).
    if (b && u.stage === "dismount" && u.crew.length === 2 && !posts) {
      const p = laneAt(b);
      const along = (q: { x: number; z: number }): number => (q.x - p.x) * p.tx + (q.z - p.z) * p.tz;
      const car = s.body(u)!.car.pos;
      const crew = s.sim.world.with("security").entities.filter((g) => g.ai && u.crew.includes(securityKey(g.security)));
      posts = crew.length === 2 && crew.every((g) => along(g.ai!.home) > along(car) + 1);
    }
    if (b && u.stage === "engage" && u.crew.length === 2) [stood, before] = [i / 60, b.s - herS(s)];
  }
  return { set, ahead, sight, stood, before, posts, wait: out - square };
};

describe("Tessen's road block (ADR-0116 stage 6g)", () => {
  /** One seed's level-3 run on `st`: how the block was set and stood, and how square its car is when she is `NEAR` short of it. */
  const blockRun = (st: (typeof BLOCK_STRAIGHTS)[number], seed: number) => {
    const s = blockScene(st, { seed });
    const r = untilStands(s);
    const u = blockerOf(s);
    const b = blockOf(s.sim.domain.flags, u.id)!;
    // Its car square across by the time she is `NEAR` short of it.
    for (let i = 0; i < 10 * 60 && herS(s) < b.s - NEAR; i++) s.step();
    return { ...r, off: Math.abs(offAcross(s.body(u)!.yaw, laneAt(b))) };
  };
  // One test a street and seed and the medians after them (as G-1845): the three seeds in one test took 14.9-16.6 s on a
  // CI shard at pace 1.44 (20.12), over half of the 20 s limit for a new test. Each run is kept for the medians; a test
  // run alone (`-t`) runs the seeds it lacks itself.
  const runs = new Map<string, ReturnType<typeof blockRun>>();
  const runOf = (st: (typeof BLOCK_STRAIGHTS)[number], seed: number): ReturnType<typeof blockRun> => {
    const key = `${st.name}:${seed}`;
    let r = runs.get(key);
    if (!r) runs.set(key, (r = blockRun(st, seed)));
    return r;
  };
  const CASES = BLOCK_STRAIGHTS.flatMap((st) => SEEDS.map((seed) => [st.name, seed, st] as const));

  it.each(CASES)("level 3 on %s (seed %i): its crew posted behind its car, square across her lane before she gets there", (name, seed, st) => {
    const o = runOf(st, seed);
    expect(o.posts && o.off <= SQUARE, `${name} seed ${seed}`).toBe(true);
  });

  it.each(BLOCK_STRAIGHTS.map((st) => [st.name, st] as const))(
    "level 3 on %s: across her lane at a junction 120–250 m on, set out of her sight, standing before she gets there (median of seeds 1, 3, 7)",
    (_, st) => {
      const all = SEEDS.map((seed) => runOf(st, seed));
      expect(median(all.map((o) => o.ahead)), st.name).toBeGreaterThanOrEqual(120);
      expect(median(all.map((o) => o.ahead)), st.name).toBeLessThanOrEqual(250);
      expect(median(all.map((o) => o.sight)), st.name).toBeGreaterThan(PATROL_RADIUS * SEEN_SHARE);
      expect(median(all.map((o) => o.stood)), st.name).toBeGreaterThan(0);
      expect(median(all.map((o) => o.before)), st.name).toBeGreaterThan(0);
      // Its crew gets out a second after it is square.
      expect(median(all.map((o) => o.wait)), st.name).toBeGreaterThan(0.9);
      expect(median(all.map((o) => o.wait)), st.name).toBeLessThan(1.1);
    },
  );

  it("level 2: no block, the third unit across nothing", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!, { level: 2 });
    for (let i = 0; i < 6 * 60; i++) {
      s.step();
      expect(s.blocks()).toEqual([]);
    }
  });

  it("past the block she leaves it: once its crew is in (or past its wait) it goes after her car again", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!);
    expect(untilStands(s).stood).toBeGreaterThan(0);
    const u = blockerOf(s);
    putHer(s, blockOf(s.sim.domain.flags, u.id)!.s + 80);
    let back = -1;
    for (let i = 0; i < (CREW_WAIT + 4) * 60 && back < 0; i++) {
      s.step();
      if (u.stage === "respond" && u.crew.length === 0) back = i / 60;
    }
    expect(s.blocks()).toEqual([]);
    // Its crew back in, or past `CREW_WAIT` left behind (stage 5b's rule; at the block's posts they are back in well before it, G-1837).
    expect(back).toBeGreaterThan(0);
  });

  it("she turned round on its way to it: the unit takes the hunt's way after her car in a second", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!);
    for (let i = 0; i < 90; i++) s.step();
    const u = blockerOf(s);
    expect(blockOf(s.sim.domain.flags, u.id)).not.toBeNull();
    const end = u.path.points[u.path.points.length - 1]!;
    // She turns round: her lane the other carriageway's.
    const yaw = s.yaw() + Math.PI;
    s.her.car.q = fromYaw(yaw);
    s.her.car.vel = { x: -s.her.car.vel.x, y: 0, z: -s.her.car.vel.z };
    placeEntity(s.her, s.her.car);
    for (let i = 0; i < 61; i++) s.step();
    expect(s.blocks()).toEqual([]);
    const now = u.path.points[u.path.points.length - 1]!;
    expect(Math.hypot(now[0] - end[0], now[1] - end[1])).toBeGreaterThan(50);
  });

  it("she gets there before it: the block is given up and it takes the hunt's way after her car", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!);
    for (let i = 0; i < 90; i++) s.step();
    const u = blockerOf(s);
    const b = blockOf(s.sim.domain.flags, u.id)!;
    expect(u.stage).toBe("respond");
    putHer(s, b.s - 5);
    for (let i = 0; i < 61; i++) s.step();
    expect(s.blocks()).toEqual([]);
  });

  it("a save on its way to the block and at it loads into the same block", () => {
    for (const steps of [60, 300]) {
      const s = blockScene(BLOCK_STRAIGHTS[0]!);
      for (let i = 0; i < steps; i++) s.step();
      expect(s.blocks()).toHaveLength(1);
      const save = JSON.parse(JSON.stringify(s.sim.snapshot(null, "test", ""))) as SaveSnapshot;
      const loaded = sceneOf(Simulation.fromSnapshot(save, undefined, "off", "off"), BLOCK_STRAIGHTS[0]!, 3, 13);
      for (let i = 0; i < 120; i++) [s, loaded].forEach((o) => o.step());
      const unit = (o: ApproachScene) => o.body(o.units[2]!)!.car.pos;
      expect(unit(loaded)).toEqual(unit(s));
      expect(loaded.units[2]!.stage).toEqual(blockerOf(s).stage);
      expect(loaded.sim.domain.flags.filter((f) => f.startsWith("tessen-block:"))).toEqual(s.blocks());
    }
  });

  it("the unit of the block does no PIT, first in the column at her corner's reach", () => {
    // 6f's Al. Tysiąclecia with no junction ahead: the third unit by id first behind her, the other two out of reach.
    const s = approachScene(STRAIGHTS[0]!, { units: 3 });
    const [a, b, c] = s.units.map((u) => s.body(u)!);
    const lift = (car: typeof a, back: number): void => {
      const route = TRAFFIC_ROUTES.find((r) => r.id === STRAIGHTS[0]!.route)!;
      const q = lanePose(route, STRAIGHTS[0]!.s - back, 0);
      car!.car.pos = { ...car!.car.pos, x: q.x, z: q.z };
      placeEntity(car!, car!.car);
    };
    lift(c, 12);
    lift(a, 120);
    lift(b, 131);
    for (let i = 0; i < 8 * 60; i++) s.step();
    expect(s.pits()).toEqual([]);
  });
});
