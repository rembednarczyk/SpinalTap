import { VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, ground } from "../src";
import { dispatch } from "../src/systems/police-dispatch";
import { parkedProp } from "../src/content/parked-cars";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { besideSpeed } from "../src/world/police-beside";
import { driveHeightAt } from "../src/world/drive-surface";
import { type Obstacle, TURNS_IN, gapAhead, meets, offWay, poseOn, pursue, speedOn } from "../src/world/police-driver";
import { pullOver } from "../src/world/police-kerb";
import type { LanePath } from "../src/world/police-lanes";
import { overForParked, parkedAhead, parkedNear } from "../src/world/police-parked";
import { propEntity } from "../src/world/factory";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { carOn, corner } from "./police-corner-scene";
import { ctxOf, hunted } from "./police-crew-scene";
import { teleportPlayer } from "./helpers";
import { HALF_L, HALF_W, driveWay, morningOnGrafa, way } from "./police-way-scene";

/*
 * A unit on a call and the cars parked by the street (G-2150): the map's solids, neither vehicles nor cars with physics, it did not
 * know of them. It pulled over into one at its way's end (Biernackiego, 3.1 kJ) and touched one out of a corner, off its line
 * (Narutowicza, 2.5 kJ). A row by the kerb beside its lane neither stops it nor slows it down.
 */

const S0 = 190;
const PATH = way(S0);
const CAR = { w: VEHICLE_SIZE.sedan.width / 2, l: VEHICLE_SIZE.sedan.length / 2 };
let ids = 990_000;

/** A sedan of the map parked at (x, z) heading `yaw`, `up` m over the ground there: its solid as the map's. */
const park = (sim: Simulation, x: number, z: number, yaw: number, up = 0): Entity => {
  const y = driveHeightAt(ctxOf(sim).streamer.ground, x, z) + up;
  return sim.world.add(propEntity(ids++, parkedProp({ chunk: "test", x, y, z, yaw, model: "sedan", tint: 0 }, y, true), "test"));
};
/** One parked along Grafa's way, its side `edge` m right of the way's line (left of it with `edge` < 0), its middle `at` m along. */
const parkBy = (sim: Simulation, at: number, edge: number): Entity => {
  const p = offWay(PATH, at, Math.sign(edge) * (Math.abs(edge) + CAR.w));
  return park(sim, p.x, p.z, Math.atan2(p.tx, p.tz));
};
/** A sedan of the traffic waiting 68 m along Grafa's way, its middle `off` m right of the way's line. */
const waitsBy = (sim: Simulation, off: number): void => {
  const p = offWay(PATH, 68, off);
  sim.world.add({ id: 9_990_003, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: Math.atan2(p.tx, p.tz), prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, vehicle: { route: 0, index: 0, guest: false, half: CAR, s: 0, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 } } as never);
};
/** One 100 m on by the road, as `parkedNear` reads it: its side `edge` m from the line of a way straight north, its tail `from` m along it. */
const boxAt = (edge: number, from: number): Obstacle => ({ x: edge + CAR.w, z: from + CAR.l, vx: 0, vz: 0, ...CAR, yaw: 0, beside: 0.05 });

describe("the cars parked by the street as a unit's driver reads them (G-2150)", () => {
  it("is one of the map's within reach on its level, a standing box to keep 5 cm from, not to go round", () => {
    const sim = morningOnGrafa();
    const at = { x: 5000, y: driveHeightAt(ctxOf(sim).streamer.ground, 5000, 5000), z: 5000 };
    const e = park(sim, 5000, 5006, 0.3);
    expect(parkedNear(ctxOf(sim), at, 10)).toEqual([{ x: 5000, z: 5006, vx: 0, vz: 0, ...CAR, yaw: 0.3, beside: 0.05 }]);
    // The index hands back whole cells: one further off than `reach` by its box is none of its.
    expect(parkedNear(ctxOf(sim), at, 3)).toEqual([]);
    e.position = { ...e.position, y: at.y + 2.8 };
    expect(parkedNear(ctxOf(sim), at, 10)).toHaveLength(1);
    e.position = { ...e.position, y: at.y + 3.2 };
    expect(parkedNear(ctxOf(sim), at, 10)).toEqual([]);
    expect(parkedNear(ctxOf(sim), { x: at.x, z: at.z }, 10)).toHaveLength(1);
  });

  it("asks the index for those near it alone: 12 m standing, its braking way more driving", () => {
    const sim = morningOnGrafa();
    const p = poseOn(PATH, 0);
    const sees = (v: number, off: number): boolean => {
      const e = park(sim, p.x + off + CAR.w, p.z, 0);
      const car = carOn(PATH, 0, v);
      const seen = parkedAhead(ctxOf(sim), { ...car, pos: { ...car.pos, y: e.position.y } }).some((o) => o.x === e.position.x);
      sim.world.remove(e);
      return seen;
    };
    expect([sees(0, 11.5), sees(0, 12.5), sees(12, 29.5), sees(12, 30.5)]).toEqual([true, false, true, false]);
  });

  it("it stops short of one on its way by 5 cm; one farther beside it, as every row by the kerb, is none of its", () => {
    const path = corner(5);
    const gap = (o: Obstacle): number => gapAhead(carOn(path, 10, 0), path, 10, [o]);
    expect(gap(boxAt(HALF_W + 0.03, 18))).toBeCloseTo(18 - 10 - HALF_L, 0);
    expect(gap(boxAt(HALF_W + 0.07, 18))).toBe(Infinity);
    // One not parked by the street it keeps `SIDE_ROOM` from, as ever.
    expect(gap({ ...boxAt(HALF_W + 0.3, 18), beside: undefined })).toBeLessThan(Infinity);
    expect(gap({ ...boxAt(HALF_W + 0.5, 18), beside: undefined })).toBe(Infinity);
  });

  it("it keeps over in its lane to leave one 5 cm, 0.3 m at most, on the side away from it", () => {
    const path = corner(5);
    /** One whose side is `edge` m right of its line, left of it with `edge` < 0. */
    const by = (edge: number): Obstacle => (edge < 0 ? { ...boxAt(-edge, 12), x: edge - CAR.w } : boxAt(edge, 12));
    const over = (...parked: readonly Obstacle[]): number => overForParked(carOn(path, 10, 0), path, 10, parked);
    expect([over(), over(by(HALF_W + 0.07)), over(by(HALF_W + 0.03)), over(by(-HALF_W - 0.03))]).toEqual([0, 0, -0.1, 0.1]);
    expect(over(by(HALF_W - 0.07))).toBeCloseTo(-0.2, 6);
    expect(over(by(HALF_W - 0.24))).toBeCloseTo(-0.3, 6);
    // Farther into its way than that, or with one on the other side, it stops short of it (`gapAhead`).
    expect(over(by(HALF_W - 0.26))).toBe(0);
    expect(over(by(HALF_W + 0.03), by(-HALF_W - 0.03))).toBe(0);
  });

  it("it keeps over from its braking way short of one till its tail is past it", () => {
    const path = corner(5);
    const over = (from: number, v = 0): number => overForParked(carOn(path, 10, v), path, 10, [boxAt(HALF_W - 0.04, from)]);
    const [nose, tail] = [10 + HALF_L, 10 - HALF_L - 2 * CAR.l];
    expect([over(nose + 5.5), over(nose + 6.6), over(nose + 13.8, 8), over(nose + 15, 8)].map((o) => o < 0)).toEqual([true, false, true, false]);
    expect([over(tail + 0.1), over(tail - 1.2)].map((o) => o < 0)).toEqual([true, false]);
  });

  it("off its line it slows down for one its car would touch within 5 cm, on it for none", () => {
    const path = corner(5);
    const most = (side: number, edge: number): number => besideSpeed(carOn(path, 10, 6, side), path, 10, 0, [boxAt(edge, 8)]);
    expect(most(0.8, HALF_W + 0.8 + 0.03)).toBe(2);
    expect(most(0.8, HALF_W + 0.8 + 0.07)).toBe(Infinity);
    expect(most(0, HALF_W + 0.28)).toBe(Infinity);
  });
});

describe("a unit pulling over at its way's end with a car parked there (G-2150)", () => {
  const ENDED = PATH.length;
  /** How far right of the way's end it stops, `parked` there. */
  const over = (parked: readonly Obstacle[]): number => {
    const path = pullOver(PATH, HALF_W, parked);
    const [on, end] = [poseOn(PATH, ENDED), poseOn(path, path.length)];
    return (end.x - on.x) * on.tz - (end.z - on.z) * on.tx;
  };
  /** One whose side is `edge` m right of the way, its middle `at` m past the way's end. */
  const by = (edge: number, at: number): Obstacle => {
    const p = offWay(PATH, ENDED, edge + CAR.w);
    return { x: p.x + p.tx * at, z: p.z + p.tz * at, vx: 0, vz: 0, ...CAR, yaw: Math.atan2(p.tx, p.tz), beside: 0.05 };
  };
  const free = over([]);

  it("moves over as ever with none there, and beside one as far as leaves it 0.4 m", () => {
    expect(free).toBeGreaterThan(1);
    expect(over([by(HALF_W + free + 0.45, 0)])).toBeCloseTo(free, 6);
    expect(over([by(HALF_W + free + 0.35, 0)])).toBeCloseTo(free - 0.2, 6);
    expect(over([by(HALF_W + 0.35, 0)])).toBe(0);
  });

  it("one before its nose counts up to 0.4 m of it, one behind the stretch it moves over in does not", () => {
    const ahead = (gap: number): number => over([by(free - CAR.w, HALF_L + gap + CAR.l)]);
    expect(ahead(0.3)).toBeLessThan(free);
    expect(ahead(0.5)).toBeCloseTo(free, 6);
    expect(over([by(HALF_W + 0.35, -14 - HALF_W - 0.6 - CAR.l)])).toBeCloseTo(free, 6);
    expect(over([by(HALF_W + 0.35, -12)])).toBeLessThan(free);
    // Over by degrees, in 8 m: by one 11 m back it is not all the way over yet.
    const back = (d: number): Obstacle => {
      const p = offWay(PATH, ENDED - d, HALF_W + 0.4 + 0.9 * free + CAR.w);
      return { x: p.x, z: p.z, vx: 0, vz: 0, ...CAR, yaw: Math.atan2(p.tx, p.tz) };
    };
    expect([over([back(11)]), over([back(7)]) < free]).toEqual([free, true]);
  });
});

describe("a unit on its call by a street of parked cars (G-2150)", () => {
  /** The unit's step 60 m along its way at `v` m/s, `lat` m right of its line: the most throttle and brake it gives. */
  const steps = (put: (sim: Simulation) => void, lat = 0, over: Partial<PoliceUnit> = {}, heat = false, v = 8): { throttle: number; brake: number; steer: number } => {
    const sim = morningOnGrafa();
    put(sim);
    const u: PoliceUnit = { unit: 0, id: 3978000, call: { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, stage: "respond", path: PATH, along: 60, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [], ...over };
    if (heat) hunted(sim, { x: 0, y: 0, z: 0 });
    const ctx = ctxOf(sim);
    const body = embody(ctx, u, 0);
    u.aside = over.aside ?? 0;
    const { pos, q, vel } = carOn(PATH, 60, v, lat);
    Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
    stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
    return u.input;
  };

  it("brakes for one on its way, drives as ever by one beside its lane", () => {
    const free = steps(() => {});
    expect(steps((sim) => void parkBy(sim, 70, 0.6)).brake).toBeGreaterThan(free.brake + 0.3);
    // Creeping up to it, it stops short of it.
    expect([steps(() => {}, 0, {}, false, 1.5), steps((sim) => void parkBy(sim, 66, 0.6), 0, {}, false, 1.5)].map((i) => i.throttle > 0)).toEqual([true, false]);
    expect(steps((sim) => [66, 72, 78].forEach((at) => void parkBy(sim, at, 1.4)))).toEqual(free);
  });

  it("steers over for one 4 cm into its car on its line, at the pace it had", () => {
    const [free, by] = [steps(() => {}), steps((sim) => void parkBy(sim, 78, 1.08))];
    expect([by.throttle, by.brake]).toEqual([free.throttle, free.brake]);
    expect(Math.abs(by.steer - free.steer)).toBeGreaterThan(0.005);
    // Over already, by it at the same pace too.
    const pace = (put: (sim: Simulation) => void): number[] => [steps(put, -0.1)].flatMap((i) => [i.throttle, i.brake]);
    expect(pace((sim) => void parkBy(sim, 70, 1.08))).toEqual(pace(() => {}));
  });

  it("on Tessen's hunt too it brakes for one on its way, and for one its car, off its line, would touch (G-2225)", () => {
    const hunt = (put: (sim: Simulation) => void, lat = 0) => steps(put, lat, {}, true);
    const free = hunt(() => {});
    expect(hunt((sim) => void parkBy(sim, 70, 0.6)).brake).toBeGreaterThan(free.brake + 0.3);
    expect(hunt((sim) => [66, 72, 78].forEach((at) => void parkBy(sim, at, 1.4)))).toEqual(free);
    expect(hunt((sim) => void parkBy(sim, 68, 1.4), 1).brake).toBeGreaterThan(hunt(() => {}, 1).brake + 0.3);
    // A vehicle of the traffic waiting beside it does not slow it: only on a call.
    const waits = (sim: Simulation): void => waitsBy(sim, 1.6 + CAR.w);
    expect(hunt(waits, 1)).toEqual(hunt(() => {}, 1));
    expect(steps(waits, 1).brake).toBeGreaterThan(steps(() => {}, 1).brake + 0.3);
  });

  it("on the hunt it stops short of one, keeps over for one and by it steers by the curve it is at, on a call by the one it is at a moment on", () => {
    const by = (at: number, edge: number, v: number, heat = true) => steps((sim) => void parkBy(sim, at, edge), 0, {}, heat, v);
    const free = steps(() => {}, 0, {}, true);
    // 18 m on, beside nothing yet: on its way, and 4 cm into its car.
    expect([free.throttle, by(78, 0.6, 8).throttle]).toEqual([1, 0]);
    expect(by(78, 1.08, 8).steer - free.steer).toBeGreaterThan(0.01);
    const [hunt, call] = [by(66, 0.6, 1.5), by(66, 0.6, 1.5, false)];
    expect(hunt).toEqual({ ...call, steer: hunt.steer });
    const at = (curves: number): number => pursue(carOn(PATH, 60, 1.5, 0), PATH, 60, 2, 0, 0, undefined, false, curves).steer;
    expect([hunt.steer, call.steer, at(TURNS_IN) - at(0) > 0.01]).toEqual([at(0), at(TURNS_IN), true]);
  });

  it("on the hunt it keeps to its line for none in the lane beside it, nor steers by its way's curve with none there", () => {
    const hunt = (put: (sim: Simulation) => void, lat: number) => steps(put, lat, {}, true);
    const by = (lat: number, curves: number | null): number => pursue(carOn(PATH, 60, 8, lat), PATH, 60, speedOn(PATH, 60), Infinity, 0, undefined, false, curves).steer;
    expect(hunt(() => {}, 0.5).steer).toBeCloseTo(by(0.5, null), 6);
    expect(by(0.5, 0) - by(0.5, null)).toBeGreaterThan(0.05);
    const left = (sim: Simulation): void => waitsBy(sim, -3);
    expect(hunt(left, 2)).toEqual(hunt(() => {}, 2));
    expect(steps(left, 2).throttle).toBeLessThan(hunt(left, 2).throttle - 0.3);
  });

  it("on its way round something it drives as ever", () => {
    const put = (sim: Simulation): void => void parkBy(sim, 70, 0.6);
    expect(steps(put, -1, { aside: -1 })).toEqual(steps(() => {}, -1, { aside: -1 }));
    // Nor for one on the way round: on its line it brakes for that one.
    const there = (sim: Simulation): void => void parkBy(sim, 70, -0.6);
    expect(steps(there, -1, { aside: -1 })).toEqual(steps(() => {}, -1, { aside: -1 }));
    expect(steps(there, -1).brake).toBeGreaterThan(steps(() => {}, -1).brake + 0.3);
  });

  it("sent on a call it pulls over clear of one 13.5 m short of its way's end, on Tessen's hunt as ever", () => {
    const call = (hunt: boolean, spot?: { x: number; z: number; tx: number; tz: number }): LanePath => {
      const sim = morningOnGrafa();
      const p = poseOn(PATH, 100);
      teleportPlayer(sim, ground(p.x, p.z, 0.05), 0);
      sim.step();
      if (spot) park(sim, spot.x, spot.z, Math.atan2(spot.tx, spot.tz));
      if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
      return dispatch(ctxOf(sim), sim.player()!, { at: { x: p.x, y: 0, z: p.z }, kind: "secure", seconds: 60 })!.path;
    };
    const free = call(false);
    const spot = offWay(free, free.length - 13.5, HALF_W + 0.1 + CAR.w);
    const [clear, hunt] = [call(false, spot), call(true, spot)];
    expect(Math.hypot(...(["x", "z"] as const).map((k) => poseOn(clear, clear.length)[k] - poseOn(free, free.length)[k]))).toBeGreaterThan(0.15);
    expect(poseOn(hunt, hunt.length)).toEqual(poseOn(free, free.length));
  });

  it("a row by the kerb on both sides of its lane all along its way: it gets there in the same time", () => {
    // As the map parks nearly all of them: past the junction, 1.4 m off the lane's line at the least, in its bends too.
    const clear = (at: number, side: number): boolean => {
      const [on, p] = [poseOn(PATH, at), offWay(PATH, at, side + Math.sign(side) * CAR.w)];
      const o: Obstacle = { x: p.x, z: p.z, vx: 0, vz: 0, ...CAR, yaw: Math.atan2(on.tx, on.tz) };
      return Array.from({ length: 41 }, (_, k) => poseOn(PATH, at - 10 + k / 2)).every((q) => !meets(o, q, 0, 1.39));
    };
    const spots = Array.from({ length: 12 }, (_, k) => 75 + 6.2 * k).flatMap((at) => [1.4, -1.4].filter((side) => clear(at, side)).map((side) => [at, side] as const));
    expect(spots.length).toBeGreaterThan(12);
    const row = (sim: Simulation): void => spots.forEach(([at, side]) => void parkBy(sim, at, side));
    const [free, by] = [driveWay(S0, () => {}, 140, 14), driveWay(S0, row, 140, 14)];
    expect([by.hits, by.stood]).toEqual([0, free.stood]);
    expect(by.passed).toBeLessThanOrEqual(free.passed * 1.03);
  });
});
