import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Simulation, type Entity } from "../src";
import { obstacles } from "../src/systems/police-stages";
import type { SimContext } from "../src/world/context";
import { BODY_ROOM, type Obstacle, STOP_GAP, poseOn } from "../src/world/police-driver";
import { type GoingRound, ROUND_MAX, goRound } from "../src/world/police-round";
import { newCar } from "../src/world/vehicle/state";
import { hunted } from "./police-crew-scene";
import { HALF_L, SEDAN, type Spot, driveWay, morningOnGrafa, sedanOn, vehicleOn, way } from "./police-way-scene";

/*
 * A unit on its way to a call held up by what stands on its way for good, a wreck of the traffic or a car nobody drives, goes
 * round it as it goes round another unit parked there (G-1799), on its left where that is free (G-1802). Before, it stood
 * behind it as long as she looked (all of a 150 s drive on Grafa) and drove on with no body once she looked away. One of the traffic's
 * that only waits it waits behind.
 */

const S0 = 190;
const AT = 80;
/** Past what stands at `AT`: its nose there. */
const PAST = AT + SEDAN.l;
const wreck = (spot: Partial<Spot> = {}) => (sim: Simulation): void => void vehicleOn(sim, S0, { at: AT, ...spot }, 1);

describe("a unit on a call goes round what stands on its way for good, in her sight (G-1802)", () => {
  for (const [name, put] of [
    ["a wreck of the traffic", wreck()],
    ["a car nobody drives", (sim: Simulation) => void sedanOn(sim, S0, { at: AT })],
    ["a wreck at a slant (0.2 rad)", wreck({ yaw: 0.2 })],
  ] as const)
    it(`${name}: on its left, on the carriageway, without touching it`, () => {
      const run = driveWay(S0, put, PAST);
      expect(run.passed).toBeGreaterThan(0);
      expect(run.passed).toBeLessThan(23);
      expect(run.stood).toBeGreaterThan(2);
      expect(run.stood).toBeLessThan(4);
      expect(run.aside).toBeLessThan(-2.5);
      expect(run.aside).toBeGreaterThanOrEqual(-ROUND_MAX);
      expect(run.offRoad).toBe(false);
      expect(run.hits).toBe(0);
      expect(run.along).toBeGreaterThan(160);
    });

  it("it stops 5 m short of it, room to turn out: `STOP_GAP` and as much again as for a body", () => {
    const run = driveWay(S0, wreck(), PAST, 13);
    expect(Math.abs(AT - SEDAN.l - HALF_L - run.stopAt - 5)).toBeLessThan(0.4);
  });
});

describe("where a unit on a call waits behind it instead (G-1802)", () => {
  const waits = (put: (sim: Simulation) => void, s0 = S0, past = PAST): void => {
    const run = driveWay(s0, put, past, 25);
    expect(run.passed).toBe(-1);
    expect(run.aside).toBe(0);
    expect(run.stood).toBeGreaterThan(10);
    expect(run.hits).toBe(0);
  };

  it("one of the traffic's that only waits in its lane, damaged short of a wreck", () => {
    waits((sim) => void vehicleOn(sim, S0, { at: AT }, 0.99));
  });

  it("a wreck across the lane: the way round it is further aside than `ROUND_MAX`", () => waits(wreck({ yaw: Math.PI / 2 })));

  it("a wreck where the carriageway has no room on its left (Grafa's 6.9 m at 146–166 m)", () => {
    waits((sim) => void vehicleOn(sim, 100, { at: 56 }, 1), 100, 56 + SEDAN.l);
  });

  it("a wreck in a queue: with one waiting less than 30 m past it, it has no room to come back to its lane; with more it goes round", () => {
    // Between the wreck's nose and the tail of the one waiting past it.
    const queue = (gap: number) => (sim: Simulation): void => {
      wreck()(sim);
      vehicleOn(sim, S0, { at: PAST + gap + SEDAN.l });
    };
    waits(queue(8));
    waits(queue(29));
    const run = driveWay(S0, queue(31), PAST, 40);
    expect(run.passed).toBeGreaterThan(0);
    expect(run.hits).toBe(0);
    // Another wreck so near does not hold it: it goes round both.
    const two = driveWay(S0, (sim) => [AT, AT + 8].forEach((at) => vehicleOn(sim, S0, { at }, 1)), AT + 8 + SEDAN.l);
    expect(two.passed).toBeGreaterThan(0);
    expect(two.hits).toBe(0);
    // Behind it then, back over more than half of the way across.
    expect(run.lat).toBeGreaterThan(-1.6);
  });
});

describe("a wreck in a bend (G-1802)", () => {
  // Grafa turns there by a third of a circle within a few metres (S 232), then back.
  const at = (s: number) => ({ s0: s - AT, put: (sim: Simulation) => void vehicleOn(sim, s - AT, { at: AT }, 1) });

  it("just past it, it goes round it, farther aside than on the straight, without touching it", () => {
    const { s0, put } = at(245);
    const run = driveWay(s0, put, PAST);
    expect(run.passed).toBeGreaterThan(0);
    expect(run.aside).toBeLessThan(-3);
    expect(run.aside).toBeGreaterThanOrEqual(-ROUND_MAX);
    expect(run.hits).toBe(0);
  });

  it("where the lane beside does not clear it, it waits in its own lane: it does not stand beside it in the other", () => {
    for (const s of [227, 229]) {
      const { s0, put } = at(s);
      const run = driveWay(s0, put, PAST, 25);
      expect(run.passed, `${s} m`).toBe(-1);
      expect(run.aside, `${s} m`).toBe(0);
      expect(Math.abs(run.lat), `${s} m`).toBeLessThan(0.3);
    }
  });
});

describe("what holds it and how far aside a body puts it (G-1164, G-1802)", () => {
  /** How far aside A standing on Grafa goes `seconds` after `o`, `ahead` m on in its lane, held it. */
  const asideFor = (ahead: number, o: Pick<Obstacle, "w" | "l" | "room">, box: boolean, seconds: number): number => {
    const path = way(S0);
    const [at, p] = [poseOn(path, 70), poseOn(path, 70 + ahead)];
    const car = newCar("tessen-hover", at.x, 0, at.z, Math.atan2(at.tx, at.tz));
    const st: GoingRound = { aside: 0, blocked: 0 };
    const thing: Obstacle = { x: p.x, z: p.z, vx: 0, vz: 0, ...o, pass: true, ...(box && { yaw: Math.atan2(p.tx, p.tz) }) };
    for (let i = 0; i < seconds * 60; i++) goRound(st, car, path, 70, [thing], 1 / 60);
    return st.aside;
  };

  it("a wreck holds it within 2 m of where it stops short of it, not further off", () => {
    // From its middle to the wreck's: both half lengths, `STOP_GAP`, the wreck's room and the 2 m.
    const edge = HALF_L + SEDAN.l + STOP_GAP + BODY_ROOM + 2;
    expect(asideFor(edge - 0.1, { ...SEDAN, room: BODY_ROOM }, true, 3)).toBeLessThan(0);
    expect(asideFor(edge + 0.1, { ...SEDAN, room: BODY_ROOM }, true, 3)).toBe(0);
  });

  it("round a body 2.8 m aside at most, wide as it may be", () => {
    // 1.12 + 1.2 + 0.9 m off its middle would be 3.22 m.
    expect(Math.abs(asideFor(8, { w: 1.2, l: 1.2 }, false, 6))).toBeCloseTo(2.8, 6);
  });
});

describe("one coming the other way round a bend (G-1802)", () => {
  /** How far aside A standing 70 m up Grafa from 165 m goes 3 s after a wreck 10 m ahead held it, one `ahead` m on in the lane beside coming at 10 m/s. */
  const asideWith = (ahead: number | null): number => {
    const path = way(165);
    const box = (s: number, lat: number, v: number): Obstacle => {
      const p = poseOn(path, s);
      return { x: p.x + p.tz * lat, z: p.z - p.tx * lat, vx: -p.tx * v, vz: -p.tz * v, ...SEDAN, yaw: Math.atan2(p.tx, p.tz) };
    };
    const obstacles = [{ ...box(80, 0, 0), pass: true, room: 2.5 }, ...(ahead === null ? [] : [box(70 + ahead, -3.5, 10)])];
    const at = poseOn(path, 70);
    const car = newCar("tessen-hover", at.x, 0, at.z, Math.atan2(at.tx, at.tz));
    const st: GoingRound = { aside: 0, blocked: 0 };
    for (let i = 0; i < 180; i++) goRound(st, car, path, 70, obstacles, 1 / 60);
    return st.aside;
  };

  it("off the line straight ahead of it, but on its way round: it waits", () => {
    expect(asideWith(null)).toBeLessThan(0);
    for (const ahead of [30, 45, 60, 75]) expect(asideWith(ahead), `${ahead} m`).toBe(0);
  });
});

/** What a unit reads of `e`, put on Grafa. */
const read = (put: (sim: Simulation) => Entity): Obstacle => {
  const sim = morningOnGrafa();
  const e = put(sim);
  return obstacles(sim["context"](EMPTY_INPUT) as SimContext, 0).find((o) => Math.hypot(o.x - e.position.x, o.z - e.position.z) < 0.1)!;
};

describe("what a unit reads as standing on its way for good (G-1802)", () => {
  const rolling = (v: number) => (sim: Simulation): Entity => {
    const e = sedanOn(sim, S0, { at: AT });
    e.car!.vel = { x: v, y: 0, z: 0 };
    return e;
  };

  it("a car nobody drives while it stands (under 0.5 m/s), not one rolling on", () => {
    expect(read(rolling(0.45)).pass).toBe(true);
    expect(read(rolling(0.55)).pass).toBeFalsy();
  });

  it("not one with her at its wheel", () => {
    const hers = read((sim) => {
      const e = sedanOn(sim, S0, { at: AT });
      sim.session.driving = e.id;
      return e;
    });
    expect(hers.pass).toBeFalsy();
    expect(hers.room ?? 0).toBe(0);
  });

  it("hunting her, not the car she left: they stop before it as they did", () => {
    const left = read((sim) => {
      hunted(sim, sim.player()!.position, 3);
      return sedanOn(sim, S0, { at: AT });
    });
    expect(left.pass).toBeFalsy();
    expect(left.room ?? 0).toBe(0);
  });
});
