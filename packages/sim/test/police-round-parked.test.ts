import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { onRoad } from "../src/content/lublin/roads";
import { inBuilding } from "../src/content/lublin/places";
import type { PoliceCall, PoliceStage, PoliceUnit } from "../src/world/components/police";
import { type Obstacle, poseOn } from "../src/world/police-driver";
import { type GoingRound, goRound } from "../src/world/police-round";
import { ROUND_MAX } from "../src/world/police-one-way";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { SEPARATION } from "../src/world/police-pursuit";
import { rowPlace } from "../src/world/police-row";
import { PARKED_INPUT } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { lanePose } from "../src/world/traffic";
import { newCar } from "../src/world/vehicle/state";
import { teleportPlayer } from "./helpers";

/*
 * A unit on its way to a call held up by another unit parked on its way, on another call, goes round it as the traffic
 * goes round a wreck (G-1799): held `PASS_AFTER` (2.5 s), on its left where the carriageway has room and nobody comes
 * the other way while it goes by, else it waits behind it (on its right the cars of the streets joining it wait to come out). Before, it stood behind it as long as she
 * looked (82 s of 90 on Grafa) and drove on with no body only once she looked away.
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
const [A, B] = patrolBeats().map((b) => b.unit);
/** `tessen-hover`'s half width and half length (m), and how fast it goes by what it goes round (`PASS_SPEED`, m/s). */
const [HALF_W, HALF_L, PASS_SPEED] = [1.12, 2.3, 2];

/** Grafa's lane from `s0` m along it, 170 m, `aside` m right of its line: 8.5 m of carriageway from 190 m on, 6.9 m at 146–166 m. */
const way = (s0: number, aside = 0): LanePath => {
  const points = Array.from({ length: 18 }, (_, k) => lanePose(GRAFA, s0 + 10 * k, aside)).map((p) => [p.x, p.z] as const);
  return lanePath(points, points.map(() => GRAFA.speed));
};
const WIDE = way(190);

const callAt = (s: number): PoliceCall => {
  const p = lanePose(GRAFA, s, 7.4);
  return { at: { x: p.x, y: 0, z: p.z }, kind: "secure", seconds: 60 };
};
const unitOf = (unit: number, call: PoliceCall, stage: PoliceStage, along: number, path: LanePath): PoliceUnit => ({
  unit,
  id: patrolId(unit),
  call,
  stage,
  path,
  along,
  left: 600,
  stuck: 0,
  ghost: 0,
  unseen: 0,
  aside: 0,
  blocked: 0,
  input: PARKED_INPUT,
  crew: [],
  seats: crewSeats(),
  acts: [],
});

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

type Car = Entity & { car: NonNullable<Entity["car"]> };

/**
 * A on its way along Grafa from `s0` to a call 20 m past its end, B parked on another call `at` m along it (none with
 * `at` null), 30 s at most; she stands `her` m on and right of the lane's line (by it 110 m on) and watches the way
 * (`watch`) or looks on along it. Each a body from the first step. When A's tail is past B's nose (s, -1 never), the
 * longest A stood, its furthest aside, the furthest B was moved (m), whether A's outer side ever left the carriageway,
 * and when it stopped driving (s) and where (m), and its aside there. B with `dead` its crew dead: off its call, nobody to drive it (G-1896).
 */
const drive = (s0: number, at: number | null, watch = true, own = false, her: readonly [number, number] = [110, 7], dead = false) => {
  const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
  const path = way(s0);
  const pose = lanePose(GRAFA, s0 + her[0], her[1]);
  const spot = ground(pose.x, pose.z, 0.05);
  teleportPlayer(sim, spot, pose.yaw);
  const a = unitOf(A!, callAt(s0 + path.length + 20), "respond", 0, path);
  sim.session.police.units.push(a);
  if (at !== null) sim.session.police.units.push(unitOf(B!, own ? a.call : callAt(s0 + at + 10), "engage", at, path));
  sim.step();
  if (watch) teleportPlayer(sim, spot, pose.yaw + Math.PI);
  if (dead) Object.assign(sim.session.police.units[1]!, { stage: "return", left: -1, seats: ["gone", "gone"] });
  const car = (id: number): Car | undefined => sim.world.with("car").entities.find((e) => e.id === id) as Car | undefined;
  const b0 = car(patrolId(B!))?.position;
  const out = { passed: -1, stood: 0, aside: 0, moved: 0, offRoad: false, along: 0, t: 0, last: 0 };
  let stand = 0;
  for (let i = 0; i < 30 * 60 && a.stage === "respond"; i++) {
    sim.step();
    const c = car(a.id);
    expect(c, "A keeps its body").toBeDefined();
    stand = Math.hypot(c!.car.vel.x, c!.car.vel.z) < 0.5 ? stand + 1 / 60 : 0;
    out.stood = Math.max(out.stood, stand);
    if (Math.abs(a.aside) > Math.abs(out.aside)) out.aside = a.aside;
    const side = Math.sign(a.aside) * HALF_W;
    const [tx, tz] = [Math.sin(c!.yaw), Math.cos(c!.yaw)];
    if (a.aside !== 0 && !onRoad(c!.position.x + tz * side, c!.position.z - tx * side)) out.offRoad = true;
    const bNow = car(patrolId(B!))?.position;
    if (b0 && bNow) out.moved = Math.max(out.moved, Math.hypot(bNow.x - b0.x, bNow.z - b0.z));
    if (out.passed < 0 && at !== null && a.along > at + 2 * HALF_L) out.passed = i / 60;
    out.t = (i + 1) / 60;
  }
  [out.along, out.last] = [a.along, a.aside];
  return out;
};

/** The drive round B 80 m on, she watching: driven once for the tests that compare with it. */
let round: ReturnType<typeof drive> | null = null;
const grafaRound = (): ReturnType<typeof drive> => (round ??= drive(190, 80));

describe("a unit on a call goes round another parked on its way, in her sight (G-1799)", () => {
  it("alone on Grafa it drives its 90 m without standing", () => {
    expect(drive(190, null).stood).toBe(0);
  });

  it("on Grafa's 8.5 m it goes by on its left 2.5 s after it stopped behind it, without touching it", () => {
    const held = grafaRound();
    // Alone it drives the 90 m in 8 s; held up, by 22 s (it stood 82 s of 90 behind it before the change).
    expect(held.passed).toBeGreaterThan(0);
    expect(held.passed).toBeLessThan(30);
    expect(held.stood).toBeGreaterThan(2.5);
    expect(held.stood).toBeLessThan(6);
    // On its left, a lane over, on the carriageway; B not hit.
    expect(held.aside).toBeLessThan(-3);
    expect(held.aside).toBeGreaterThanOrEqual(-ROUND_MAX);
    expect(held.offRoad).toBe(false);
    expect(held.moved).toBeLessThan(0.05);
  });

  it("out of her sight it goes by at the same time", () => {
    expect(drive(190, 80, false).passed).toBe(grafaRound().passed);
  });

  it("one of its own call parked in its row's places it does not go round: it parks at its place behind it, as before", () => {
    const place = rowPlace(WIDE, 0, [poseOn(WIDE, 160)], []);
    const held = drive(190, 160, true, true);
    expect(held.aside).toBe(0);
    // 0.3 m short of its place, as before the change; stopping short of a parked car as of a body (`BODY_ROOM`), 2.7 m.
    expect(held.along).toBeLessThanOrEqual(place);
    expect(held.along).toBeGreaterThan(place - 2);
  });

  it("one whose crew is dead stands as one on its call: it goes round it (G-1896)", () => {
    expect(drive(190, 80, true, false, [110, 7], true)).toEqual(grafaRound());
  });

  it("one of its row whose crew is dead, it parks behind it as behind one on its call (G-1896)", () => {
    // She 8 m past it, or it would be out of her sight, and off the street.
    expect(drive(190, 160, true, true, [168, 7], true)).toEqual(drive(190, 160, true, true, [168, 7]));
  });

  it("she on its lane 100 m on, one of its row parked 60 m past her: it goes round her and parks behind it in its lane, as before", () => {
    const held = drive(190, 160, true, true, [100, 0]);
    // Before the change 22.5 s, at 0 m aside; going on round B from her, 41.7 s, 28 s of it at 2 m/s in the left lane, 3.14 m aside.
    expect(held.t).toBeLessThan(24);
    expect(held.aside).toBeGreaterThan(-2.5);
    expect(held.last).toBe(0);
  });

  it("shortly before the sharp bend into the roundabout (B at 215 m) it waits behind it, in its lane: going round it ran wide onto the pavement (G-1802)", () => {
    const run = drive(135, 80);
    expect(run.passed).toBe(-1);
    expect(run.aside).toBe(0);
    expect(run.stood).toBeGreaterThan(10);
  });

  it("on Grafa's 6.9 m at 146–166 m neither side has room: it waits behind it, in its lane", () => {
    const held = drive(100, 56);
    expect(held.passed).toBe(-1);
    expect(held.aside).toBe(0);
    expect(held.stood).toBeGreaterThan(20);
  });
});

/** A standing `along` m on `path`, B parked `ahead` m further, `lat` m right of its line, heading its way. */
const parked = (path: LanePath, along: number, ahead: number, lat: number): Obstacle => {
  const p = poseOn(path, along + ahead);
  return { x: p.x + p.tz * lat, z: p.z - p.tx * lat, vx: 0, vz: 0, w: HALF_W, l: HALF_L, yaw: Math.atan2(p.tx, p.tz), room: SEPARATION - 2.5, pass: true };
};
/** Another car `fwd` m ahead of A and `lat` right of its way at A, heading its way (`back` the other way) at `v` m/s. */
const other = (path: LanePath, along: number, fwd: number, lat: number, v = 0, back = false): Obstacle => {
  const h = poseOn(path, along);
  const k = back ? -1 : 1;
  return { x: h.x + h.tx * fwd + h.tz * lat, z: h.z + h.tz * fwd - h.tx * lat, vx: k * h.tx * v, vz: k * h.tz * v, w: HALF_W, l: HALF_L, yaw: Math.atan2(k * h.tx, k * h.tz) };
};

/** Which way A standing `along` m on `path` steps aside 3 s after `obstacles` held it: -1 left, 1 right, 0 it waits. */
const sideOf = (path: LanePath, along: number, obstacles: Obstacle[]): number => {
  const p = poseOn(path, along);
  const car = newCar("tessen-hover", p.x, 0, p.z, Math.atan2(p.tx, p.tz));
  const st: GoingRound = { aside: 0, blocked: 0 };
  for (let i = 0; i < 180; i++) goRound(st, car, path, along, obstacles, 1 / 60);
  return Math.sign(st.aside);
};

describe("which side it goes round a parked car on, and when it waits (G-1799)", () => {
  const AT = 68;
  /** B 12 m ahead of A: where A stands behind it on Grafa's 8.5 m (`drive`). */
  const b = (lat: number) => parked(WIDE, AT, 12, lat);

  it("the room `gapAhead` keeps beside one standing: B within it holds A and A goes round it; past it A drives by", () => {
    // Its side 1.12 + 0.4 (`SIDE_ROOM`) off A's: B's middle 2.64 m right of A's line.
    expect(sideOf(WIDE, AT, [b(2.59)])).toBe(-1);
    expect(sideOf(WIDE, AT, [b(2.69)])).toBe(0);
  });

  it("a unit parked by the kerb, outside that room, is not what it goes round: it goes round B, on its left", () => {
    // C 3.3 m right of A's line, nearer than B: 2.18 m off A's side, past the 1.52 m. Gone round, its way round would run into B.
    expect(sideOf(WIDE, AT, [b(0), parked(WIDE, AT, 8, 3.3)])).toBe(-1);
  });

  it("on its left within `ROUND_MAX` (3.5 m) off its line; past it it waits, not on its right", () => {
    // 3.14 m off B's middle: its half width twice and `PASS_ROOM`.
    expect(sideOf(WIDE, AT, [b(-0.3)])).toBe(-1);
    expect(sideOf(WIDE, AT, [b(-0.4)])).toBe(0);
  });

  it("one coming the other way in the left lane: round it only if that one gets there after A has gone by at `PASS_SPEED`", () => {
    // A's way round: from its tail to its tail past B's nose, 16.6 m on; at 10 m/s the other comes 10 · 18.9 / 2 m in that time.
    const end = 12 + 2 * HALF_L;
    const reach = end + HALF_L + (10 * (end + HALF_L)) / PASS_SPEED;
    expect(sideOf(WIDE, AT, [b(0), other(WIDE, AT, reach - 1, -3.5, 10, true)])).toBe(0);
    expect(sideOf(WIDE, AT, [b(0), other(WIDE, AT, reach + 1, -3.5, 10, true)])).toBe(-1);
  });

  it("once stepped aside it goes on round B, though one comes the other way meanwhile: it does not swerve back beside B", () => {
    const p = poseOn(WIDE, AT);
    const car = newCar("tessen-hover", p.x, 0, p.z, Math.atan2(p.tx, p.tz));
    const st: GoingRound = { aside: 0, blocked: 0 };
    for (let i = 0; i < 180; i++) goRound(st, car, WIDE, AT, [b(0)], 1 / 60);
    const stepped = st.aside;
    for (let i = 0; i < 60; i++) goRound(st, car, WIDE, AT, [b(0), other(WIDE, AT, 40, -3.5, 10, true)], 1 / 60);
    expect(stepped).toBeLessThan(0);
    expect(st.aside).toBeLessThan(stepped - 1);
  });

  it("one standing beside the way round: within `SIDE_ROOM` of A's side there it waits", () => {
    // The left way round 3.14 m left; one standing 1.12 + 1.12 + 0.4 m further left of it is at its edge.
    const edge = -3.14 - (2 * HALF_W + 0.4);
    expect(sideOf(WIDE, AT, [b(0), other(WIDE, AT, 14, edge + 0.05)])).toBe(0);
    expect(sideOf(WIDE, AT, [b(0), other(WIDE, AT, 14, edge - 0.05)])).toBe(-1);
  });

  it("the left way round only with its outer side on the carriageway along it (Grafa at 110–130 m: 4.2 m left of the line)", () => {
    const path = way(60);
    const [at, ahead] = [52, 12];
    // The test's own reading of the carriageway: the least lat of B whose left way round keeps A's outer side on it, every 0.25 m.
    const fits = (lat: number): boolean => {
      for (let f = -HALF_L; f <= ahead + 2 * HALF_L; f += 0.25) {
        const p = poseOn(path, at + f);
        const e = lat - 3.14 - HALF_W;
        if (!onRoad(p.x + p.tz * e, p.z - p.tx * e) || inBuilding(p.x + p.tz * e, p.z - p.tx * e)) return false;
      }
      return true;
    };
    let lat = -1;
    while (!fits(lat)) lat += 0.01;
    expect(lat).toBeGreaterThan(-0.5);
    expect(lat).toBeLessThan(0.5);
    expect(sideOf(path, at, [parked(path, at, ahead, lat + 0.1)])).toBe(-1);
    expect(sideOf(path, at, [parked(path, at, ahead, lat - 0.1)])).toBe(0);
  });
});

/** A `along` m on `path` at `v` m/s from `st`, `seconds` of `goRound` with `obstacles`: the most it may drive at the last step. */
const after = (st: GoingRound, path: LanePath, along: number, obstacles: Obstacle[], seconds: number, v = 0): number => {
  const p = poseOn(path, along);
  const car = newCar("tessen-hover", p.x, 0, p.z, Math.atan2(p.tx, p.tz));
  car.vel = { x: p.tx * v, y: 0, z: p.tz * v };
  let most = Infinity;
  for (let i = 0; i < Math.round(seconds * 60); i++) most = goRound(st, car, path, along, obstacles, 1 / 60);
  return most;
};

describe("when it goes round a parked car, and back to its lane after (G-1799)", () => {
  const AT = 68;
  const b = (ahead: number, lat = 0) => parked(WIDE, AT, ahead, lat);

  it("held by it `PASS_AFTER` (2.5 s) standing behind it, not sooner", () => {
    const early: GoingRound = { aside: 0, blocked: 0 };
    after(early, WIDE, AT, [b(12)], 2.4);
    const late: GoingRound = { aside: 0, blocked: 0 };
    after(late, WIDE, AT, [b(12)], 2.6);
    expect(early.aside).toBe(0);
    expect(late.aside).toBeLessThan(0);
  });

  it("a car only as far on as a body, from where it stops short of it: 10.8 m standing, past its room (3.5 m) and nose (2.3 m)", () => {
    // Aside, as round a body just before it: within the reach it goes on round it at `PASS_SPEED`, past it it drives on.
    const reach = HALF_L + 6 + 2.5 + HALF_L + (SEPARATION - 2.5) - 2.5;
    expect(after({ aside: -1, blocked: 3 }, WIDE, AT, [b(reach - 0.25)], 1 / 60)).toBe(PASS_SPEED);
    expect(after({ aside: -1, blocked: 3 }, WIDE, AT, [b(reach + 0.25)], 1 / 60)).toBe(Infinity);
  });

  it("held up before by a body, a car within reach it does not go round unless held by it; short of it it is back in its lane", () => {
    // Driving on at 2 m/s it is not held by B 12 m on; standing there it is.
    expect(after({ aside: 0, blocked: 3 }, WIDE, AT, [b(12)], 1 / 60, PASS_SPEED)).toBe(Infinity);
    expect(after({ aside: 0, blocked: 3 }, WIDE, AT, [b(12)], 1 / 60)).toBe(PASS_SPEED);
    // Back from 0.5 m right at `BACK_RATE` (0.6 m/s), not held there 0.5 s.
    const back: GoingRound = { aside: 0.5, blocked: 1 };
    after(back, WIDE, AT, [b(12)], 0.5, PASS_SPEED);
    expect(back.aside).toBeCloseTo(0.2, 5);
  });

  it("aside already from a body, on round the car only with its side on the carriageway (Grafa at 110–130 m)", () => {
    const path = way(60);
    const [at, ahead] = [52, 12];
    // Where the left way round leaves the carriageway (the reading in the test of which side, above), within 0.5 m of its line.
    const fits = (lat: number): boolean => sideOf(path, at, [parked(path, at, ahead, lat)]) < 0;
    let lat = -0.5;
    while (lat < 0.5 && !fits(lat)) lat += 0.05;
    expect(lat).toBeGreaterThan(-0.45);
    expect(lat).toBeLessThan(0.5);
    const on: GoingRound = { aside: -1, blocked: 3 };
    after(on, path, at, [parked(path, at, ahead, lat + 0.05)], 0.5);
    const off: GoingRound = { aside: -1, blocked: 3 };
    after(off, path, at, [parked(path, at, ahead, lat - 0.05)], 0.5);
    expect(on.aside).toBeLessThan(-1);
    expect(off.aside).toBeGreaterThan(-1);
  });

  it("one coming up behind in the left lane that gets to A's tail before A is back in its lane at `PASS_SPEED`: it waits", () => {
    // A's way round from its tail till it is back in its lane: its tail past B's nose 16.6 m on, back from 3.14 m at 0.6 m/s
    // driving at 2 m/s, its car 3 m behind its way, its nose and the 2.5 m it stops short: 34.9 m, and 18.6 s of them; one
    // 2.3 m long, at 1 m/s, 18.6 m on in that time.
    const tail = -2 * HALF_L;
    // It drives along the lane beside (`parked`'s place on it), 32 m on from where the others stand: past the bend.
    const on = AT + 32;
    const by = (fwd: number, v: number) => {
      const p = poseOn(WIDE, on + fwd);
      return sideOf(WIDE, on, [parked(WIDE, on, 12, 0), { ...parked(WIDE, on, fwd, -3.5), vx: p.tx * v, vz: p.tz * v, pass: false, room: 0 }]);
    };
    const seconds = (12 + 2 * HALF_L + (3.14 * PASS_SPEED) / 0.6 + 3 + HALF_L + 2.5 + HALF_L) / PASS_SPEED;
    expect(by(tail - seconds + 0.5, 1)).toBe(0);
    expect(by(tail - seconds - 0.5, 1)).toBe(-1);
    // One standing there: beside A's tail it waits, just behind it it goes.
    const stood = (fwd: number) => sideOf(WIDE, AT, [b(12), other(WIDE, AT, fwd, -3.5)]);
    expect(stood(tail + 0.5)).toBe(0);
    expect(stood(tail - 0.5)).toBe(-1);
  });
});
