import { beforeAll, describe, expect, it } from "vitest";
import type { Simulation } from "../src";
import { crewIn } from "../src/world/police-crew";
import { securityKey } from "../src/world/reinforcements";
import { doorSpot } from "../src/world/vehicle/door-approach";
import { byKey, called, carOf, crewOf, ctxOf, kill, load, saveOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";

/*
 * Each of a patrol car's crew has his own door from getting out to getting back in (G-1294): the driver the left one, the
 * other the right one, whoever of the two is back first, dead or late.
 */

beforeAll(() => void tenOClock());

/** The man of `key` `d` m farther off the car than he stands. */
const off = (sim: Simulation, key: string, d: number): void => {
  const [e, car] = [byKey(sim, key)!, carOf(sim)!];
  const [dx, dz] = [e.position.x - car.position.x, e.position.z - car.position.z];
  const l = Math.hypot(dx, dz);
  e.position = { ...e.position, x: e.position.x + (dx / l) * d, z: e.position.z + (dz / l) * d };
  e.prevPosition = { ...e.position };
};

type Side = "left" | "right";
const side = (right: boolean): Side => (right ? "right" : "left");

/** The clips' doors of each of the crew till the car leaves: out, in; the seconds of `remount`; and the most a man still walking back was sent to the other's door. */
const doors = (sim: Simulation, change?: (crew: string[]) => void): { out: Side[]; in: (Side | null)[]; seconds: number; crossed: number } => {
  expect(until(sim, () => stage(sim) === "dismount")).toBe(true);
  const keys = [...unitOf(sim)!.crew];
  const out = keys.map((k) => side(unitOf(sim)!.acts.find((a) => a.key === k)!.right));
  expect(until(sim, () => stage(sim) === "remount")).toBe(true);
  change?.(keys);
  const back = new Map<string, Side>();
  let [seconds, crossed] = [0, 0];
  for (; stage(sim) === "remount" && seconds < 40; seconds += 1 / 60) {
    sim.step();
    const car = carOf(sim);
    if (!car) continue;
    for (const a of unitOf(sim)!.acts) back.set(a.key, side(a.right));
    for (const [i, k] of keys.entries()) {
      const home = byKey(sim, k)?.ai?.home;
      const other = doorSpot(car.car, i === 0);
      if (home && !back.has(k) && Math.hypot(home.x - other.x, home.z - other.z) < 0.01) crossed++;
    }
  }
  return { out, in: keys.map((k) => back.get(k) ?? null), seconds, crossed };
};

describe("a patrol car's crew at its own doors (G-1294)", () => {
  for (const seed of [3, 404, 17]) {
    it(`both get in where they got out; the other, late, by his own too, the driver in already (seed ${seed})`, () => {
      expect(doors(called(seed))).toMatchObject({ out: ["left", "right"], in: ["left", "right"], crossed: 0 });
      const sim = called(seed);
      // 14 m farther from his door than he stood: the driver is in long before him.
      const late = doors(sim, ([, k]) => off(sim, k!, 14));
      expect(late).toMatchObject({ out: ["left", "right"], in: ["left", "right"], crossed: 0 });
    });

    it(`the one left of the two gets in by his own door, no longer than his walk (seed ${seed})`, () => {
      for (const dead of [0, 1]) {
        const sim = called(seed);
        const run = doors(sim, () => kill(crewOf(sim)[dead]!));
        expect(run.in, `dead ${dead}`).toEqual(dead === 0 ? [null, "right"] : ["left", null]);
        expect(run.crossed).toBe(0);
        // Before the change the other walked to the driver's door across the car till his 30 s were up.
        expect(run.seconds).toBeLessThan(15);
      }
    });
  }

  it("each starts his clip within 0.6 m of his own door, not farther, nor at the other's (seed 17)", () => {
    const sim = called(17);
    until(sim, () => stage(sim) === "remount");
    const [u, car] = [unitOf(sim)!, carOf(sim)!];
    const started = (i: number, right: boolean, d: number): string[] => {
      u.acts = [];
      const e = crewOf(sim)[i]!;
      const door = doorSpot(car.car, right);
      e.position = { ...e.position, x: door.x + Math.sin(car.yaw) * d, z: door.z + Math.cos(car.yaw) * d };
      crewIn(ctxOf(sim), u, car, { x: car.position.x, z: car.position.z, yaw: car.yaw }, false);
      return u.acts.map((a) => side(a.right));
    };
    // The one not asked about is out of reach of any door meanwhile.
    for (const k of u.crew) off(sim, k, 14);
    expect([started(0, false, 0.59), started(0, false, 0.61), started(0, true, 0)]).toEqual([["left"], [], []]);
    off(sim, u.crew[0]!, 14);
    expect([started(1, true, 0.59), started(1, true, 0.61), started(1, false, 0)]).toEqual([["right"], [], []]);
  });

  it("saved with the driver in and the other on his way, he gets in by his own door (seed 17)", () => {
    const sim = called(17);
    until(sim, () => stage(sim) === "remount");
    const [, key] = unitOf(sim)!.crew;
    off(sim, key!, 14);
    expect(until(sim, () => unitOf(sim)!.crew.length === 1, 20)).toBe(true);
    const loaded = load(saveOf(sim));
    expect(crewOf(loaded).map((g) => securityKey(g.security!))).toEqual([key]);
    expect(until(loaded, () => (unitOf(loaded)?.acts.length ?? 0) > 0, 25)).toBe(true);
    expect(unitOf(loaded)!.acts).toMatchObject([{ key, right: true }]);
  });
});
