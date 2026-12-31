import { describe, expect, it } from "vitest";
import { besideSpeed, takenBeside } from "../src/world/police-beside";
import { type Obstacle, TURNS_IN, lookAhead, lookOn, poseOn, pursue } from "../src/world/police-driver";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { v3 } from "../src/world/vehicle/frame";
import { carOn, corner } from "./police-corner-scene";
import { ctxOf } from "./police-crew-scene";
import { driveWay, morningOnGrafa, vehicleOn, way } from "./police-way-scene";

/*
 * A unit on a call keeps to its line past what stands beside it (G-1803): its look-ahead does not cut the lane's corners into the
 * queue in the lane beside, and off its line it slows down for a vehicle its way passes but its car would not.
 */

/** How far the way leaves the straight line from `s` to `look` on (m). */
const cut = (path: LanePath, s: number, look: number): number => {
  const [a, b] = [poseOn(path, s), poseOn(path, s + look)];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  return Math.max(...Array.from({ length: Math.floor(look * 10) }, (_, k) => poseOn(path, s + k / 10)).map((p) => Math.abs((p.x - a.x) * (b.z - a.z) - (p.z - a.z) * (b.x - a.x)) / len));
};

describe("the look-ahead of a unit on a call (G-1803)", () => {
  const path = corner(5);

  it("is the full one on the straight, and before a corner the longest in half metres that leaves the way by 0.2 m", () => {
    expect(lookOn(carOn(path, 10, 10), path, 10)).toBe(lookAhead(10));
    const look = lookOn(carOn(path, 32, 10), path, 32);
    expect(look).toBeLessThan(lookAhead(10) - 0.9);
    expect((lookAhead(10) - look) % 0.5).toBeCloseTo(0, 9);
    expect(cut(path, 32, look)).toBeLessThan(0.25);
    expect(cut(path, 32, look)).toBeGreaterThan(0.1);
    expect(cut(path, 32, look + 0.5)).toBeGreaterThan(0.2);
  });

  it("is never nearer than 3 m at a walk, 0.6 m more for each m/s", () => {
    const tight = corner(1.5);
    expect(lookOn(carOn(tight, 39.5, 2), tight, 39.5)).toBeCloseTo(3, 9);
    expect(lookOn(carOn(tight, 39.5, 3), tight, 39.5)).toBeCloseTo(3.6, 9);
  });
});

describe("what stands beside its way, its car off its line (G-1803)", () => {
  const path = corner(5);
  /** A car lined up on the way's right, its side `edge` m from the line, its tail `from` m on ahead of the unit's middle at 10 m. */
  const beside = (edge: number, from: number, over: Partial<Obstacle> = {}): Obstacle => ({ x: edge + 0.9, z: 10 + from + 2.2, vx: 0, vz: 0, w: 0.9, l: 2.2, yaw: 0, ...over });
  const most = (side: number, o: Obstacle): number => besideSpeed(carOn(path, 10, 8, side), path, 10, 0, [o]);

  it("off its line what the map has there too, a car's half width off it (G-2235)", () => {
    // A wall along the way's right, `edge` m off its line, from `from` m on ahead of the unit's middle.
    const wall = (side: number, edge: number, from = 0): number => besideSpeed(carOn(path, 10, 8, side), path, 10, 0, [], (x, z, r) => x + r <= edge || z < 10 + from);
    expect([1.8, 1.84].map((edge) => wall(0.7, edge))).toEqual([2, Infinity]);
    // On its way back to its line over 10 m: 0.35 m off it 7.3 m on. It comes down to 2 m/s by 2.5 m short of there.
    expect(wall(0.7, 1.45, 7.3)).toBeCloseTo(Math.sqrt(2 * 4 * 2.5), 6);
    expect(wall(0.7, 1.5, 7.3)).toBe(Infinity);
    // Within 0.3 m of its line it is clear of all that by its way.
    expect([0.29, 0.31].map((side) => wall(side, 1.2))).toEqual([Infinity, 2]);
  });

  it("nothing on its line; 0.7 m off it, it keeps 0.15 m from what its nose is at, on its way back to its line over 10 m", () => {
    expect(most(0, beside(1.3, 2.5))).toBe(Infinity);
    // Its body's half width 1.12 m, 0.15 m beside it, and what is left of the 0.7 m `d` m on from its middle.
    const at = (d: number): number => 1.12 + 0.15 + 0.7 * (1 - (d - 2.3) / 10);
    expect(most(0.7, beside(at(2.3) - 0.02, 2))).toBe(2);
    expect(most(0.7, beside(at(2.3) + 0.02, 2))).toBe(Infinity);
    expect(most(0.7, beside(at(7.3) - 0.02, 7.3))).toBeLessThan(6);
    expect(most(0.7, beside(at(7.3) + 0.03, 7.3))).toBe(Infinity);
  });

  it("turned out of its line it reads its nose, further off it than its middle", () => {
    const turned = (yaw: number): number => besideSpeed(carOn(path, 10, 8, 0.7, yaw), path, 10, 0, [beside(2.15, 2)]);
    expect(turned(0)).toBe(Infinity);
    expect(turned(0.1)).toBe(2);
    // One 1.5 m on past its nose, with nothing beside its body yet.
    const on = (yaw: number): number => besideSpeed(carOn(path, 10, 8, 0.7, yaw), path, 10, 0, [beside(1.96, 3.8)]);
    expect(on(0)).toBe(Infinity);
    expect(on(0.1)).toBeLessThan(Infinity);
  });

  it("on a call it reads how far it drives on outward yet, and its middle with its nose turned back; coming back, and on the hunt, as ever", () => {
    const straight = lanePath(Array.from({ length: 41 }, (_, k): [number, number] => [0, k]), Array(41).fill(10));
    /** Beside its nose something from `edge` m right of its line on, its car 0.4 m off it turned `yaw`, sliding `vx` m/s to its right. */
    const by = (edge: number, vx: number, yaw = 0, call = true, z = 14.7): number => {
      const car = carOn(straight, 10, 0, 0.4, yaw);
      car.vel = v3(vx, 0, 5);
      return besideSpeed(car, straight, 10, 0, [{ x: edge + 0.9, z, vx: 0, vz: 0, w: 0.9, l: 2.2, yaw: 0 }], call ? () => true : undefined);
    };
    // Its half width, 0.15 m beside it and 0.4 m; what it drives on in `TURNS_IN` at 1 m/s.
    const reads = (vx: number, yaw = 0, call = true, z = 14.7): number => Array.from({ length: 100 }, (_, k) => 1.4 + k * 0.01).filter((edge) => by(edge, vx, yaw, call, z) < Infinity).at(-1)!;
    expect(reads(0)).toBeCloseTo(1.67, 1);
    expect(reads(1) - reads(0)).toBeCloseTo(TURNS_IN, 1);
    expect(reads(-1)).toBe(reads(0));
    expect(reads(1, 0, false)).toBe(reads(0));
    // Turned out by 0.1 rad it reads its nose, 0.23 m further off, for one 2 m past it too.
    expect(reads(0, 0.1, true, 18) - reads(0, 0, true, 18)).toBeGreaterThan(0.12);
    // Turned back by 0.1 rad its nose is 0.23 m nearer to its line, its middle where it was.
    expect(reads(0) - reads(0, -0.1)).toBeCloseTo(0, 6);
    expect(reads(0) - reads(0, -0.1, false)).toBeGreaterThan(0.15);
  });

  it("one within 0.15 m beside its body, its nose past it, it drives by at 2 m/s too: at full throttle back to its line it scraped along it", () => {
    // The other's tail 3 m behind the unit's middle, its nose 1.4 m on: short of the unit's own.
    expect(most(0, beside(1.12 + 0.13, -3))).toBe(2);
    expect(most(0, beside(1.12 + 0.17, -3))).toBe(Infinity);
    // As far back as its tail, 2.3 m behind its middle.
    expect(most(0, beside(1.2, -2.3 - 4.4 - 0.3))).toBe(2);
    expect(most(0, beside(1.2, -2.3 - 4.4 - 0.6))).toBe(Infinity);
    // Turned 0.1 rad to the right its tail is 0.2 m further left than its middle.
    const turned = (yaw: number): number => besideSpeed(carOn(path, 10, 8, 0, yaw), path, 10, 0, [beside(1.12 + 0.1, -6)]);
    expect([turned(0), turned(0.1)]).toEqual([2, Infinity]);
  });

  it("slows down to stop short of it, never under the 2 m/s it steers back onto its line at", () => {
    const far = most(0.7, beside(1.2, 8.3));
    expect(far).toBeGreaterThan(3);
    expect(far).toBeLessThan(6.5);
    expect(most(0.7, beside(1.2, 3))).toBe(2);
  });

  it("is read the way it stops in and 6 m past its nose", () => {
    const at = (from: number): number => besideSpeed(carOn(path, 10, 1, 0.7), path, 10, 0, [beside(1.2, from)]);
    expect(at(9)).toBeLessThan(Infinity);
    expect(at(9.6)).toBe(Infinity);
  });

  it("at its driving speed that is its braking way too: 2.2 m at 4.2 m/s, more at 8", () => {
    const at = (v: number, from: number): number => besideSpeed(carOn(path, 10, v, 0.7), path, 10, 0, [beside(1.2, from)]);
    expect(at(4.2, 10.9)).toBeLessThan(Infinity);
    expect(at(4.2, 11.3)).toBe(Infinity);
    // 12 m on, a walking unit reads nothing there; at 8 m/s it is slowing down for it already.
    expect(at(1, 12)).toBe(Infinity);
    expect(at(8, 12)).toBeGreaterThan(6);
    expect(at(8, 12)).toBeLessThan(8);
  });

  it("one driving is read a second on, not further; a body is not its matter", () => {
    const crossing = (vx: number): Obstacle => beside(1.6 + 3, 4, { vx: -vx });
    expect(most(0, crossing(3.6))).toBeLessThan(Infinity);
    expect(most(0, crossing(3.1))).toBe(Infinity);
    expect(most(0.7, beside(1.2, 3, { vx: 40 }))).toBe(2);
    expect(most(0.7, beside(1.2, 5, { vx: 40 }))).toBeLessThan(Infinity);
    expect(most(0.7, { ...beside(1.2, 3), yaw: undefined })).toBe(Infinity);
  });
});

describe("a corner with one waiting in the lane beside (G-1803)", () => {
  it("one 1.5 to 5 m off its way there, as far on as it is asked for, takes the lane; a body does not", () => {
    const path = corner(5);
    const at = (off: number, on: number, yaw: number | undefined = 0): boolean => takenBeside(path, 10, 20, [{ x: off, z: 10 + on, vx: 0, vz: 0, w: 0.9, l: 2.2, yaw }]);
    expect([1.4, 1.6, 4.9, 5.1].map((off) => at(off, 10))).toEqual([false, true, true, false]);
    expect(at(-3, 10)).toBe(true);
    expect([-1.5, -0.5, 20.5, 21.5].map((on) => at(3, on))).toEqual([false, true, true, false]);
    expect(takenBeside(path, 10, 20, [{ x: 3, z: 20, vx: 0, vz: 0, w: 0.3, l: 0.3 }])).toBe(false);
  });

  it("it keeps to its line there in its lane; `aside` of it, on its way back from round something, it steers as ever (G-1802)", () => {
    const steers = (at: number, aside: number): { got: number; line: number; ever: number } => {
      const sim = morningOnGrafa();
      const path = way(190);
      vehicleOn(sim, 190, { at: at + 12, lat: 3.4 });
      const u: PoliceUnit = { unit: 0, id: 3978000, call: { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, stage: "respond", path, along: at, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] };
      const ctx = ctxOf(sim);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(path, at, 5, aside);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      u.aside = aside;
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      const as = (call: boolean): number => pursue(body.car, path, u.along, 14, Infinity, u.aside, undefined, call).steer;
      return { got: u.input.steer, line: as(true), ever: as(false) };
    };
    const lane = steers(34, 0);
    expect(Math.abs(lane.line - lane.ever)).toBeGreaterThan(0.03);
    expect(lane.got).toBeCloseTo(lane.line, 9);
    const back = steers(100, -1.5);
    expect(Math.abs(back.line - back.ever)).toBeGreaterThan(0.03);
    expect(back.got).toBeCloseTo(back.ever, 9);
  });

  // Before, it ran up to 4 m wide of Grafa's corner at S 232 into it.
  it.each([[46, 3], [50, 3.6]] as const)("round Grafa's corner it keeps clear of a car %i m on, %d m right of its way", (at, lat) => {
    const run = driveWay(190, (sim) => void vehicleOn(sim, 190, { at, lat }), 80, 14);
    expect(run.hits).toBe(0);
    expect(run.passed).toBeGreaterThan(0);
  });
});
