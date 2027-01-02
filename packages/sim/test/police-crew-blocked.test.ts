import { type SaveSnapshot, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, ground } from "../src";
import { BODY_RADIUS } from "../src/content/walker-size";
import { pushOut } from "../src/systems/traffic-push";
import type { Vehicle } from "../src/systems/traffic-yield";
import { CREW_WAIT } from "../src/world/police-crew";
import { doorIn, inBy } from "../src/world/police-doors";
import { onTheWay } from "../src/world/vehicle/car-act";
import { carAt } from "./helpers";
import { called, carOf, crewOf, ctxOf, load, saveOf, stage, unitOf, until } from "./police-crew-scene";

/*
 * Another car stops by a patrol car's doors while its crew is out (G-2366): 0.7-0.9 m off its side it pushed the man off the
 * place where the clip of getting in starts, and he walked at it, and the patrol car waited for him, for good.
 */
const HALF = { w: 0.95, l: 2.25 };
const SIDE = bodySpec("tessen-hover").half.x;

/** A car standing `gap` m off the patrol car's side (1 its right, -1 its left), its middle `ahead` of that one's. */
const beside = (sim: Simulation, side: number, gap: number, ahead = 0, v = 0): Vehicle => {
  const { position: p, yaw } = carOf(sim)!;
  const a = side * (SIDE + gap + HALF.w);
  const g = ground(p.x + Math.cos(yaw) * a + Math.sin(yaw) * ahead, p.z - Math.sin(yaw) * a + Math.cos(yaw) * ahead);
  return sim.world.add({ id: 9_950_000 + side, position: { ...g }, prevPosition: { ...g }, yaw, vehicle: { v, half: HALF } } as never) as unknown as Vehicle;
};
/** A step, and the push of the cars there, as the street's do on their drive. */
const step = (sim: Simulation, cars: readonly Vehicle[]): void => {
  sim.step();
  for (const e of crewOf(sim)) if (!e.carPose) for (const c of cars) pushOut(e, c);
};
const runs = (sim: Simulation, cars: readonly Vehicle[], done: () => boolean, seconds: number): number => {
  let i = 0;
  for (; i < seconds * 60 && !done(); i++) step(sim, cars);
  return done() ? i / 60 : Infinity;
};
/** A patrol car at its call, its crew out of it. */
const saves = new Map<number, SaveSnapshot>();
const calledOut = (seed: number): Simulation => {
  const save = saves.get(seed);
  if (save) return load(save);
  const sim = called(seed);
  expect(until(sim, () => stage(sim) === "engage")).toBe(true);
  saves.set(seed, saveOf(sim));
  return sim;
};
const walkingIn = (sim: Simulation) => unitOf(sim)?.acts.find((a) => a.act.kind === "enter" && onTheWay(a.act));
const seats = (sim: Simulation) => unitOf(sim)?.seats.join();

describe("the crew of a car another has stopped by", () => {
  it.each([[1, 1, 0.7, 0], [1, -1, 0.9, -2.5]])("gets in by the other side's doors: seed %i, side %i, %f m off it, %f m on", (seed, side, gap, ahead) => {
    const sim = calledOut(seed);
    const cars = [beside(sim, side, gap, ahead)];
    expect(runs(sim, cars, () => stage(sim) === "remount", 30)).toBeLessThan(30);
    expect(runs(sim, cars, () => stage(sim) !== "remount", 20)).toBeLessThan(20);
    expect(seats(sim)).toBe("in,in");
  });

  it("gets in each by his own door with no car there, his last steps to it one walk", () => {
    const sim = calledOut(1);
    const acts = new Map<string, Set<object>>();
    for (let i = 0; i < 20 * 60 && stage(sim) !== "return"; i++) {
      sim.step();
      for (const a of unitOf(sim)?.acts ?? []) if (a.act.kind === "enter") acts.set(`${a.key} ${a.right}`, (acts.get(`${a.key} ${a.right}`) ?? new Set()).add(a));
    }
    expect([...acts.keys()].map((k) => k.endsWith("true")).sort()).toEqual([false, true]);
    expect([...acts.values()].map((s) => s.size)).toEqual([1, 1]);
  });

  it("goes round to the other door when the car stops there on his last steps, in a loaded game too", () => {
    const sim = calledOut(1);
    expect(until(sim, () => walkingIn(sim) !== undefined, 30)).toBe(true);
    const { key, right } = walkingIn(sim)!;
    const twin = load(saveOf(sim));
    const [cars, his] = [sim, twin].map((s) => [beside(s, right ? 1 : -1, 0.9)]) as [Vehicle[], Vehicle[]];
    const sides: boolean[] = [];
    for (let i = 0; i < 20 * 60 && stage(sim) === "remount"; i++) {
      step(sim, cars);
      for (const a of unitOf(sim)?.acts ?? []) if (a.key === key) sides.push(a.right);
      if (i < 120) step(twin, his);
      if (i === 119) expect(crewOf(twin).map((e) => e.position)).toEqual(crewOf(sim).map((e) => e.position));
    }
    expect([...new Set(sides)]).toEqual([!right]);
    expect(seats(sim)).toBe("in,in");
  });

  it("is waited for no longer than one who does not come back, with both sides shut: but one in the clip gets in", () => {
    const sim = calledOut(1);
    expect(until(sim, () => walkingIn(sim) !== undefined, 30)).toBe(true);
    const cars = [beside(sim, 1, 0.7), beside(sim, -1, 0.7)];
    for (let i = 0; i < 180; i++) step(sim, cars);
    // Pushed off the place, and headed for it still.
    expect([stage(sim), walkingIn(sim) !== undefined]).toEqual(["remount", true]);
    const u = unitOf(sim)!;
    u.left = -CREW_WAIT + 0.1;
    for (let i = 0; i < 5; i++) step(sim, cars);
    expect(u.stage).toBe("remount");
    for (let i = 0; i < 3; i++) step(sim, cars);
    expect(u.stage).not.toBe("remount");
    expect(u.seats).toContain("gone");
    const late = calledOut(1);
    const clip = () => unitOf(late)!.acts.find((a) => a.act.kind === "enter" && !onTheWay(a.act));
    expect(until(late, () => clip() !== undefined && walkingIn(late) !== undefined, 30)).toBe(true);
    const { key } = clip()!;
    unitOf(late)!.left = -CREW_WAIT - 1;
    late.step();
    expect(unitOf(late)!.acts.map((a) => a.key)).toEqual([key]);
    expect(until(late, () => unitOf(late)!.crew.length === 0, 10)).toBe(true);
    expect(seats(late)).toMatch(/in/);
  });

  it("takes for one at the door a car that stands, on its floor, so near that he is pushed off the place", () => {
    const sim = calledOut(1);
    const car = carOf(sim)!;
    const by = (gap: number, v = 0, up = 0): boolean => {
      const c = beside(sim, 1, gap, 0, v) as unknown as Entity;
      c.position = { ...c.position, y: c.position.y + up };
      const other = !doorIn(ctxOf(sim), car, 1).right;
      sim.world.remove(c);
      return other;
    };
    // The place is this far off the car's side.
    const at = inBy(car, { right: true, back: 0 });
    const off = (at.x - car.position.x) * Math.cos(car.yaw) - (at.z - car.position.z) * Math.sin(car.yaw) - SIDE;
    expect([by(off + BODY_RADIUS - 0.03), by(off + BODY_RADIUS + 0.03)]).toEqual([true, false]);
    expect([by(0.7, 0.29), by(0.7, 0.31)]).toEqual([true, false]);
    expect([by(0.7, 0, 1.5), by(0.7, 0, 3)]).toEqual([true, false]);
    // One with physics as one of the street's; his own stands there too, and is none.
    expect(by(3)).toBe(false);
    const hers = (v: number): boolean => {
      const at = beside(sim, 1, 0.7) as unknown as Entity;
      sim.world.remove(at);
      const body = carAt(sim, "sedan", at.position.x, at.position.z, car.yaw);
      body.vel = { x: v, y: 0, z: 0 };
      const e = sim.world.add({ id: 9_960_000, position: { ...at.position }, prevPosition: { ...at.position }, yaw: car.yaw, car: body } as never) as unknown as Entity;
      const other = !doorIn(ctxOf(sim), car, 1).right;
      sim.world.remove(e);
      return other;
    };
    expect([hers(0.29), hers(0.31)]).toEqual([true, false]);
  });
});
