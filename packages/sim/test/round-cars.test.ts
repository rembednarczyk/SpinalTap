import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { roundCars } from "../src/systems/ai/round-cars";
import { BODY_RADIUS } from "../src/content/walker-size";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { GroundField, bindGround } from "../src/world/ground";
import { solidIndexOf } from "../src/world/solid-index";
import { gridOf } from "./terrain-world";

/*
 * A guard's walk round the cars that stand on his way (G-2323): the steering's rasters hold no car of the street's, and he
 * pressed against one for as long as it stood there.
 */
const HALF = { w: 1, l: 2.3 };
type P = { x: number; z: number };
let id = 1;
const car = (x: number, z: number, yaw = 0, v = 0, y = 0): Partial<Entity> => ({ id: id++, position: { x, y, z }, yaw, vehicle: { v, half: HALF } as never });
const person = (x: number, z: number): Partial<Entity> => ({ id: id++, position: { x, y: 0, z }, yaw: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: BODY_RADIUS, height: 1.8 }, passerby: {} as never });
const wall = (x0: number, x1: number, z0: number, z1: number): Partial<Entity> => ({ id: id++, position: { x: (x0 + x1) / 2, y: 1, z: (z0 + z1) / 2 }, solid: { min: { x: x0, y: 0, z: z0 }, max: { x: x1, y: 3, z: z1 } } as never });
const ctxWith = (...all: Partial<Entity>[]): SimContext => {
  const world = new World<Entity>();
  for (const e of all) world.add(e as Entity);
  return { world } as unknown as SimContext;
};
const at = (x: number, z: number) => ({ x, y: 0, z });
/** How far a point is from a car's box facing north. */
const off = (p: P, c: P): number => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - HALF.w), Math.max(0, Math.abs(p.z - c.z) - HALF.l));

/** Walks from `from` at `pace` m/s for `s` seconds: where he is, and how near he came to the cars' boxes. */
const walk = (ctx: SimContext, from: P, to: P, cars: P[] = [], s = 20, pace = 3.1) => {
  let [p, near] = [{ ...from }, Infinity];
  for (let i = 0; i < s * 60; i++) {
    const q = roundCars(ctx, at(p.x, p.z), to) ?? p;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    // A whole step each time, past a corner as the guards' walk takes it; only on the goal itself does he stop.
    const k = d < 1e-6 ? 0 : q.x === to.x && q.z === to.z ? Math.min(1, pace / 60 / d) : pace / 60 / d;
    p = { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k };
    for (const c of cars) near = Math.min(near, off(p, c));
  }
  return { p, near, left: Math.hypot(p.x - to.x, p.z - to.z) };
};

describe("the walk round the cars standing on the way", () => {
  it("goes straight with none there, and round one across the way without touching it", () => {
    expect(roundCars(ctxWith(), at(0, 0), { x: 0, z: 20 })).toEqual({ x: 0, z: 20 });
    const c = { x: 0.2, z: 6 };
    const { left, near } = walk(ctxWith(car(c.x, c.z)), { x: 0, z: 0 }, { x: 0, z: 20 }, [c]);
    expect(left).toBeLessThan(0.06);
    expect(near).toBeGreaterThan(BODY_RADIUS - 1e-3);
    // Close by its corner, not a body's width wide of it, and no step past the corner and back at a run.
    expect(near).toBeLessThan(0.5);
    for (const z of [0, 0.02, 0.04, 0.06, 0.08, 0.1]) expect(walk(ctxWith(car(c.x, c.z)), { x: 0, z }, { x: 0, z: 20 }, [c], 5, 6.5).left).toBeLessThan(0.06);
  });

  it("takes for one on the way a car that stands, near enough, on his floor", () => {
    const goal = { x: 0, z: 30 };
    const bent = (c: Partial<Entity>): boolean => roundCars(ctxWith(c), at(0, 0), goal)!.x !== 0;
    expect([bent(car(0, 6, 0, 0.29)), bent(car(0, 6, 0, 0.31))]).toEqual([true, false]);
    expect([bent(car(0, 7.9)), bent(car(0, 8.1))]).toEqual([true, false]);
    expect([bent(car(0, 6, 0, 0, 1.7)), bent(car(0, 6, 0, 0, 1.9))]).toEqual([true, false]);
  });

  it("sees the whole queue from its first car: the way round it is the same at 8 m from the next one", () => {
    // The second car, over 8 m off, shuts the gate past the first: seen, there is no way; farther behind it, it is not looked at yet.
    const gate = (d: number) => roundCars(ctxWith(car(0, 5), car(0, 5 + d), wall(-30, -1.6, 11, 11.5), wall(1.6, 30, 11, 11.5)), at(0.1, 0), { x: 0, z: 20 });
    expect(gate(6.9)).toBeNull();
    expect(gate(7.1)).not.toBeNull();
    const cars = [{ x: 0, z: 5 }, { x: -2.5, z: 9.4 }, { x: -2.4, z: 4.6 }];
    const { left, near } = walk(ctxWith(...cars.map((c) => car(c.x, c.z))), { x: 0, z: -1 }, { x: -1, z: 16 }, cars);
    expect(left).toBeLessThan(0.06);
    expect(near).toBeGreaterThan(BODY_RADIUS - 1e-3);
  });

  it("takes the shorter side, though the corner nearest his goal is on the other, and goes on from a corner he is at", () => {
    expect(roundCars(ctxWith(car(0, 6)), at(-0.9, 0), { x: 0.3, z: 20 })!.x).toBeLessThan(0);
    const [goal, corner, next] = [{ x: 0, z: 20 }, { x: -1.45, z: 3.25 }, { x: -1.45, z: 8.75 }];
    const from = (x: number) => roundCars(ctxWith(car(0, 6)), at(x, corner.z), goal)!;
    const near = (p: P) => ({ x: expect.closeTo(p.x, 6), z: expect.closeTo(p.z, 6) });
    expect(from(corner.x)).toEqual(near(next));
    // A decimetre short of it the next piece would take him along the car's side nearer than a body.
    expect(from(corner.x + 0.1)).toEqual(near(corner));
  });

  it("goes by the steering's step from each corner, and with a car on all of them to the step from where he is", () => {
    // The gate behind the car is open: its corner's own step counts, not the one from here, which the car's side shuts.
    const gate = (...more: Partial<Entity>[]) => ctxWith(car(0, 5), wall(-30, -1.6, 11, 11.5), wall(1.6, 30, 11, 11.5), ...more);
    const [from, goal, shut] = [at(0.1, 0), { ...at(0, 20) }, { x: 1.2, z: 6 }];
    expect(roundCars(gate(), from, shut)!.z).toBeLessThan(3);
    const first = roundCars(gate(), from, shut, goal)!;
    expect([Math.abs(first.x), first.z]).toEqual([expect.closeTo(1.45, 6), expect.closeTo(2.25, 6)]);
    // The goal in sight past the car, the steering's step behind it: on to the goal.
    expect(roundCars(ctxWith(car(0, 6)), at(1.6, 0), { x: 0, z: 10 }, at(1.6, 12))).toEqual(at(1.6, 12));
    const before = { x: 1.5, z: 9.1 };
    expect(roundCars(gate(car(0, 11.9)), from, goal)).toBeNull();
    expect(roundCars(gate(car(0, 11.9)), from, before, goal)).toEqual(roundCars(gate(car(0, 11.9)), from, before));
    expect(roundCars(gate(car(0, 11.9)), from, before, goal)).not.toBeNull();
  });

  it("gets to the nearest place by a car that stands on his goal, and stays there", () => {
    const { p } = walk(ctxWith(car(0, 6)), { x: 0.3, z: 0 }, { x: 0.5, z: 5 });
    expect(off(p, { x: 0, z: 6 })).toBeGreaterThan(BODY_RADIUS);
    expect(Math.hypot(p.x - 0.5, p.z - 5)).toBeLessThan(3.4);
    expect(roundCars(ctxWith(car(0, 6)), at(p.x, p.z), { x: 0.5, z: 5 })).toEqual(at(p.x, p.z));
  });

  it("walks up to a goal nearer a car than a body is wide, and to the nearest corner only for one in the car (G-2343)", () => {
    const to = (x: number): P => walk(ctxWith(car(0, 6)), { x: -1.6, z: 0 }, { x, z: 5 }).p;
    for (const x of [1.35, 1.02]) expect(to(x)).toEqual({ x: expect.closeTo(x, 1), z: expect.closeTo(5, 1) });
    expect(to(0.98)).toEqual({ x: expect.closeTo(1.45, 1), z: expect.closeTo(3.25, 1) });
    // On a way led round the walls it is the last piece that comes so near, not one to a step as near a car.
    const step = (goal: P) => roundCars(ctxWith(car(0, 6)), at(1.45, 0), { x: 1.2, z: 5 }, at(goal.x, goal.z));
    expect(step({ x: 1.2, z: 5 })).toEqual({ x: 1.2, z: 5 });
    expect(step({ x: 1.2, z: 20 })).not.toEqual({ x: 1.2, z: 5 });
  });

  it("gets into a gap a body is pushed along, by its mouth and down its middle, and waits at the mouth of a narrower one (G-2343)", () => {
    const near = (x: number, z: number) => ({ x: expect.closeTo(x, 2), z: expect.closeTo(z, 2) });
    /** Two cars side by side, `wide` m between them, its middle at x 0: where one at `from` heads on his way to one in there at `to`. */
    const gap = (wide: number, from: P, to: P = { x: 0, z: 6 }, ...more: Partial<Entity>[]) => roundCars(ctxWith(car(-1 - wide / 2, 6), car(1 + wide / 2, 6), ...more), at(from.x, from.z), to)!;
    const mouth = { x: 0, z: 3.25 };
    // By the mouth first, though she stands nearer one of the cars; then along the middle, from as far off it as the cars push him.
    expect(gap(0.7, { x: 0.5, z: 0 }, { x: 0.03, z: 6 })).toEqual(near(0, 3.25));
    expect(gap(0.7, { x: 0.11, z: 3.4 })).toEqual(near(0, 3.6));
    expect(gap(0.7, { x: 0.13, z: 3.2 })).toEqual(near(0, 3.25));
    expect(gap(0.7, { x: 0, z: 5.9 })).toEqual(near(0, 6));
    // A centimetre narrower the cars push him back out: he goes to the mouth on his side, as near her as the other, and stays at it.
    for (const z of [6, 5.9, 6.1]) {
      const first = gap(0.69, { x: 0.5, z: 0 }, { x: 0, z });
      expect([Math.abs(first.x), first.z], `she at ${z}`).toEqual([expect.toSatisfy((x: number) => x < 0.11), expect.closeTo(3.25, 2)]);
      expect(gap(0.69, mouth, { x: 0, z })).toEqual(at(mouth.x, mouth.z));
    }
    expect(gap(0.69, { x: 0.5, z: 0 }, { x: 0, z: 6.2 }).x).toBeGreaterThan(1);
    // Wide enough by her and not at the mouth on his side, one car askew, he goes round to the other; the other way askew, in.
    const askew = (yaw: number) => roundCars(ctxWith(car(-1.36, 6), car(1.36, 6, yaw)), at(mouth.x, mouth.z), { x: 0, z: 6 })!;
    expect(Math.abs(askew(0.03).x)).toBeGreaterThan(1);
    expect(askew(-0.03)).toEqual({ x: expect.closeTo(0, 1), z: expect.closeTo(3.45, 1) });
    // Too narrow by her, though wide enough at the far mouth: he waits at the one on his side.
    const narrow = roundCars(ctxWith(car(-1.34, 6), car(1.34, 6, 0.03)), at(1.2, 0), { x: 0, z: 6 })!;
    expect([Math.abs(narrow.x) < 0.2, narrow.z]).toEqual([true, expect.closeTo(3.25, 2)]);
    // A car across the mouth nearest her: he waits where he gets to, not at a place in it.
    const across = gap(0.69, { x: 4, z: 0 }, { x: 0, z: 5.5 }, car(0, 0.7));
    expect(across).not.toBeNull();
    expect(across.x).toBeGreaterThan(1);
  });

  it("does not run at a gap the cars stand askew of where they push him back out a step past their ends (G-2365)", () => {
    /** Two cars 0.75 m apart, one askew so that the gap is narrower to the south: does he go in by that mouth, at it? */
    const inBy = (yaw: number, ...more: Partial<Entity>[]): boolean => {
      const q = roundCars(ctxWith(car(1.375, 0), car(-1.375, 0, yaw), ...more), at(0.02, -2.75), { x: 0, z: 0 })!;
      return Math.abs(q.x) < 0.1 && q.z > -2.7;
    };
    // 0.7 m wide at their ends either way; 0.315 m past them 0.693 and 0.698 m.
    expect([inBy(-0.022), inBy(-0.02)]).toEqual([false, true]);
    // A car of the next row, nearer the line, is past him by then: its side is not as long as theirs.
    expect(inBy(0, car(1.2, -5.4))).toBe(true);
  });

  it("waits as near as he gets to one in a gap whose open mouth he does not get to, not at the cars (G-2365)", () => {
    // By the north mouth he would get in, and walls leave no way to it past the cars; a post stands at the south one.
    const shut = [wall(-3.2, 3.2, 3.6, 3.8), wall(-3.2, -2.9, 1.5, 3.8), wall(2.9, 3.2, 1.5, 3.8), wall(-0.1, 0.1, -3.1, -2.9)];
    const row = [car(-1.375, 0), car(1.375, 0)];
    const cars = [{ x: -1.375, z: 0 }, { x: 1.375, z: 0 }];
    const her = { x: 0, z: 0 };
    const wait = (x: number, ...more: Partial<Entity>[]) => walk(ctxWith(...row, ...shut, ...more), { x, z: -7 }, her, cars);
    const mouth = { x: 0, z: 2.75 };
    expect(roundCars(ctxWith(...row, ...shut), at(mouth.x, mouth.z), her)).toEqual({ x: 0, z: expect.closeTo(2.55, 2) });
    // Of the two places as near her, by the one with the shorter way to it, and there he stays.
    for (const x of [-1, 1]) {
      const { p, near } = wait(x);
      expect(p, `from ${x}`).toEqual({ x: expect.closeTo(2.825 * x, 1), z: expect.closeTo(-2.75, 1) });
      expect(near).toBeGreaterThan(BODY_RADIUS);
      expect(roundCars(ctxWith(...row, ...shut), at(p.x, p.z), her)).toEqual(at(p.x, p.z));
    }
    // Not where a car's corner pushes him off, though a body fits there: on the other side then.
    const corner = { x: -2.825 - 0.3 - HALF.w, z: -2.75 - 0.3 - HALF.l };
    expect(wait(-1, car(corner.x, corner.z)).p.x).toBeGreaterThan(2.7);
    // One who stands there pushes nobody.
    expect(wait(-1, person(-2.825 - 0.6, -2.75 - 0.6)).p.x).toBeCloseTo(-2.825, 1);
  });

  it("waits at a place by a car she is in that he gets to, with the nearest walled in, and off a car's corner (G-2365)", () => {
    const walled = [wall(-2.4, 2.4, 3.6, 3.8), ...[-1, 1].flatMap((k) => [wall(Math.min(1.9 * k, 2.4 * k), Math.max(1.9 * k, 2.4 * k), 0.5, 3.8), wall(Math.min(1.6 * k, 2.4 * k), Math.max(1.6 * k, 2.4 * k), -0.5, 0.5)])];
    const { p } = walk(ctxWith(car(0, 0), ...walled), { x: -1, z: -7 }, { x: 0, z: 2 });
    expect(p).toEqual({ x: expect.closeTo(-1.45, 1), z: expect.closeTo(-2.75, 1) });
    // With none walled in, at the nearest; where the next car's corner pushes him off that, at the one beside it.
    const by = (...more: Partial<Entity>[]): P => walk(ctxWith(car(0, 0), ...more), { x: -4, z: 4 }, { x: 0, z: 2 }).p;
    expect(by()).toEqual({ x: expect.closeTo(-1.45, 1), z: expect.closeTo(2.75, 1) });
    expect(by(car(-1.45 - 0.3 - HALF.w, 2.75 + 0.3 + HALF.l)).x).toBeCloseTo(1.45, 1);
  });

  it("does not go in past a post in the gap, and by the same mouth whichever car comes first (G-2365)", () => {
    const row = [car(-1.375, 0), car(1.375, 0)];
    const in2 = (...more: Partial<Entity>[]) => walk(ctxWith(...row, ...more), { x: 0.3, z: 6 }, { x: 0, z: 0 }, [], 4).p.z;
    const post = wall(-0.05, 0.05, 0.95, 1.05);
    expect(in2()).toBeCloseTo(0, 1);
    const first = roundCars(ctxWith(...row, post), at(0, 2.75), { x: 0, z: 0 })!;
    expect(Math.abs(first.x)).toBeGreaterThan(1);
    expect(walk(ctxWith(...row, post), { x: 0.3, z: 6 }, { x: 0, z: 0 })).toMatchObject({ left: expect.closeTo(0, 1) });
    // Two side by side, one farther on, she nearer the one: its mouths.
    const two = [() => car(-1.36, 0), () => car(1.36, 1.2)];
    const her = { x: -0.03, z: 0.6 };
    const from = at(0.2, -6);
    const way = roundCars(ctxWith(two[0]!(), two[1]!()), from, her);
    expect(way).toEqual(roundCars(ctxWith(two[1]!(), two[0]!()), from, her));
  });

  it.each([[0], [0.5], [2.1]])("gets in between two bumpers as between two sides, and up to one by a car alone from off it: the street at %f rad", (yaw) => {
    const turned = (x: number, z: number): P => ({ x: x * Math.cos(yaw) + z * Math.sin(yaw), z: z * Math.cos(yaw) - x * Math.sin(yaw) });
    const here = (x: number, z: number) => ({ x: expect.closeTo(turned(x, z).x, 2), z: expect.closeTo(turned(x, z).z, 2) });
    const way = (from: P, to: P, ...cars: P[]) => {
      const f = turned(from.x, from.z);
      return roundCars(ctxWith(...cars.map((c) => car(turned(c.x, c.z).x, turned(c.x, c.z).z, yaw))), at(f.x, f.z), turned(to.x, to.z));
    };
    // Bumper to bumper 0.7 m apart, she a hair nearer either; from the left and from the right.
    const row = [{ x: 0, z: -2.65 }, { x: 0, z: 2.65 }];
    for (const side of [-1, 1]) for (const z of [-0.03, 0.03]) {
      expect(way({ x: side * 3, z: 1 }, { x: 0, z }, ...row), `${side}, ${z}`).toEqual(here(side * 1.45, 0));
      expect(way({ x: side * 1.45, z: 0 }, { x: 0, z: 0 }, ...row)).toEqual(here(side * 1.25, 0));
    }
    // Side to side, she a hair nearer either.
    for (const x of [-0.03, 0.03]) expect(way({ x: 0.3, z: -6 }, { x, z: 0 }, { x: -1.35, z: 0 }, { x: 1.35, z: 0 })).toEqual(here(0, -2.75));
    // By one car's side or bumper, with room off it, straight up to her.
    for (const to of [{ x: 1.2, z: 0.5 }, { x: -1.2, z: 0.5 }, { x: 0.5, z: 2.5 }, { x: 0.5, z: -2.5 }]) expect(way({ x: to.x * 3, z: to.z * 3 }, to, { x: 0, z: 0 })).toEqual(here(to.x, to.z));
  });

  it("goes by the side with room for a body between the car and a wall, and has no way with none", () => {
    const right = wall(1.6, 2, -2, 14);
    const { p, left } = walk(ctxWith(car(0, 6), right), { x: 0.6, z: 0 }, { x: 0.6, z: 12 });
    expect(left).toBeLessThan(0.06);
    expect(p.z).toBeGreaterThan(11.9);
    expect(roundCars(ctxWith(car(0, 6), right), at(0.6, 0), { x: 0.6, z: 12 })!.x).toBeLessThan(0);
    expect(roundCars(ctxWith(car(0, 6), right, wall(-2, -1.6, -2, 14)), at(0.6, 0), { x: 0.6, z: 12 })).toBeNull();
    // A metre and a quarter between the car and the wall is enough.
    expect(roundCars(ctxWith(car(0, 6), right, wall(-2.6, -2.25, -2, 14)), at(0.6, 0), { x: 0.6, z: 12 })).not.toBeNull();
  });

  it("goes round one who stands by the car, not round one alone nor one it walks up to", () => {
    const goal = { x: 1.9, z: 12 };
    const first = (...all: Partial<Entity>[]) => roundCars(ctxWith(...all), at(1.9, 0), goal)!;
    expect(first(person(1.9, 5))).toEqual(goal);
    expect(first(car(0, 6), person(1.9, 5))).not.toEqual(goal);
    expect(first(car(0, 6), person(1.9, 12.3))).toEqual(goal);
    // She is one of them; one on another floor is not.
    const her = { ...person(1.9, 5), passerby: undefined, player: {} as never };
    expect(first(car(0, 6), her)).not.toEqual(goal);
    const on = (y: number) => ({ ...person(1.9, 5), position: { x: 1.9, y, z: 5 } });
    expect(first(car(0, 6), on(1.7))).not.toEqual(goal);
    expect(first(car(0, 6), on(1.9))).toEqual(goal);
  });

  it("looks along few pieces of the way by a queue of six cars, with a way and with none (G-2344)", () => {
    const six = [0, 3.2].flatMap((x) => [6, 12, 18].map((z) => car(x, z)));
    /** The sight lines one asking takes, the dear part of a piece: each goes along the ground too. */
    const looks = (ctx: SimContext, from: P, to: P, goal?: P): number => {
      const { stats } = solidIndexOf(ctx.world);
      const before = stats.queries;
      const way = roundCars(ctx, at(from.x, from.z), to, goal ? at(goal.x, goal.z) : null);
      expect(way === null).toBe(to.z === 30);
      return stats.queries - before;
    };
    const gate = [wall(-60, 0, 24, 24.5), wall(3.2, 60, 24, 24.5)];
    const shut = [wall(-60, 60, 26, 26.5), wall(-60, 60, -6, -5.5), wall(-20, -19.5, -6, 26.5), wall(20, 20.5, -6, 26.5)];
    const from = { x: 1, z: 0 };
    // Every piece between the corners asked, as before, it took 29 and 67; with no way there is none to leave out.
    expect(looks(ctxWith(...six), from, { x: 1, z: 24 })).toBeLessThan(15);
    expect(looks(ctxWith(...six, ...gate), from, { x: 1.6, z: 12 }, { x: 1.6, z: 28 })).toBeLessThan(50);
    expect(looks(ctxWith(...six, ...shut), from, { x: 1, z: 30 })).toBeLessThan(40);
  });

  it("goes by the cars on a slope as on the level: the corners lie on the ground there (G-2344)", () => {
    const [from, goal] = [{ x: 0.1, z: 0 }, { x: 0, z: 20 }];
    const way = (rise: number, floor = 0) => {
      const up = (p: P) => ({ x: p.x, y: floor + rise * p.z, z: p.z });
      const gate = ([[-30, -1.6], [1.6, 30]] as const).map(([x0, x1]) => ({ ...wall(x0, x1, 11, 11.5), solid: { min: { x: x0, y: -5, z: 11 }, max: { x: x1, y: 9, z: 11.5 } } as never }));
      const ctx = ctxWith(car(0, 5, 0, 0, floor + rise * 5), ...gate);
      bindGround(ctx.world, new GroundField([{ bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, terrain: gridOf(-60, -60, 1, 121, 121, (_x, z) => rise * z), decks: [] }]));
      return roundCars(ctx, up(from), { x: -1.2, z: 4 }, up(goal));
    };
    for (const rise of [0, 0.1, 0.15, -0.1, -0.15]) expect(way(rise), `rise ${rise}`).toEqual({ x: expect.closeTo(1.45, 6), z: expect.closeTo(2.25, 6) });
    // On a floor over the ground the corners stay on that floor.
    expect(way(0, 4)).toEqual({ x: expect.closeTo(1.45, 6), z: expect.closeTo(2.25, 6) });
  });
});
