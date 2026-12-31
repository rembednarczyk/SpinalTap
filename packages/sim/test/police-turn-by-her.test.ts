import { EMPTY_INPUT, type Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { parkedProp } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { propEntity } from "../src/world/factory";
import { type Obstacle, foldNear, speedTo } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { backUp, sweepClear, turnShort } from "../src/world/police-turn";
import type { PoliceUnit } from "../src/world/police-unit";
import { forwardSpeed } from "../src/world/vehicle/state";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";
import { carOn } from "./police-corner-scene";
import { carOf, ctxOf, tenOClock, unitOf } from "./police-crew-scene";
import { unitOf as sent } from "./police-way-scene";

/*
 * Somebody come up to the point a unit's way turns back at as its car is there already (G-2235): it turned on the spot and swept them
 * along, up to 3.3 m. It backs up to where it swings clear, or stands till they are gone.
 */

/** North 40 m off the map and back down a lane 3 m to the right. */
const points = [...Array.from({ length: 41 }, (_, k): [number, number] => [4000, 4000 + k]), ...Array.from({ length: 35 }, (_, k): [number, number] => [4003, 4034 - k])];
const PATH = lanePath(points, points.map(() => 10));
let nobody = 9_990_010;
const one = (x: number, z: number, o: Partial<Obstacle> = {}): Obstacle => ({ x: 4000 + x, z: 4000 + z, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true, ...o });
const car = (x: number, z: number, o: Partial<Obstacle> = {}): Obstacle => one(x, z, { w: 0.9, l: 2.2, yaw: 0, pass: false, ...o });
/** Somebody standing at `at`. */
const stand = (sim: Simulation, at: Vec3): Entity =>
  sim.world.add({ id: nobody++, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.3, height: 1.7 }, health: { current: 100, max: 100 }, faction: "civilians" } as never);
/** How far along its way it turns back, its car `s` m along it turned `yaw` off it; null where it does as ever. */
const turned = (who: readonly Obstacle[], { s = 39, yaw = 0, clear = (_x: number, _z: number, _r: number): boolean => true, parked = [] as Obstacle[], backed = 0 } = {}): number | null => {
  const to = turnShort(carOn(PATH, s, 0, 0, yaw), PATH, s, who, () => parked, clear, backed);
  return to === PATH ? null : foldNear(to, 30, 20);
};

describe("somebody come up to where a unit turns back, its car there already (G-2235)", () => {
  it("it turns back behind it, at the first place its car swings clear of them, and no farther back than it may", () => {
    // She stands 1.6 m to the left of its lane, clear of its side: 3.36 m off her middle.
    expect([41.5, 40, 37.1, 37].map((z) => turned([one(-1.6, z)]))).toEqual([38.5, 37, 34, null]);
    // 8 m behind where it is, at 31 m, a wall by its lane from there on.
    const wall = (from: number) => (_x: number, z: number, r: number): boolean => r < 2 || z < 4000 + from;
    expect([31.1, 30.9].map((from) => turned([one(0, 40)], { clear: wall(from) }))).toEqual([31, null]);
  });

  it("only while its car faces the way it came", () => {
    expect([1, 1.1].map((yaw) => turned([one(0, 41.5)], { yaw }) !== null)).toEqual([true, false]);
  });

  it("not with something behind it: a car waiting, one parked, somebody", () => {
    // Its tail is at 34.2 m once back, a hand's breadth left to them; it swings 2.66 m clear of a parked one.
    expect([31.8, 32.1].map((z) => turned([one(0, 40), car(0, z)]))).toEqual([36.5, null]);
    expect([31.2, 31.4].map((z) => turned([one(0, 40)], { parked: [car(0, z)] }))).toEqual([36.5, null]);
    // One before it is none behind it.
    expect(turned([one(0, 40), car(-1.5, 42)])).toBe(36.5);
    // One driving there is where it is now, up to its tail or off it.
    expect([car(0, 31.8, { vz: 1 }), car(0, 32.1, { vz: -1 })].map((o) => turned([one(0, 40), o]))).toEqual([36.5, null]);
  });

  /** A post on its lane, its near side `at` m up it: in the way of what is as small as its car's end, not read by the turn there. */
  const post = (at: number, side = 0) => (x: number, z: number, r: number): boolean => r > 2 || Math.hypot(x - 4000 - side, z - 4000 - at) >= r;

  it("not into what the map has behind it, and no farther than 8 m in all on its drive (G-2272)", () => {
    expect([34.05, 34.15].map((at) => turned([one(0, 40)], { clear: post(at) }))).toEqual([36.5, null]);
    // 2.5 m back to that place, 5.5 m backed up already.
    expect([5.45, 5.55].map((backed) => turned([one(0, 40)], { backed }))).toEqual([36.5, null]);
    // Backed up all of it, it turns back sooner on its way there as ever.
    expect(turned([one(0, 40)], { s: 30, backed: 9 })).toBe(36.5);
    const back = turnShort(carOn(PATH, 39, 0), PATH, 39, [one(0, 40)], () => [], () => true);
    // On its way back only what it would touch: that never leaves, and it turns where it is.
    expect([36.15, 36.25].map((at) => backUp(carOn(PATH, 39, 0), back, 36.5, [], post(at)))).toEqual([expect.objectContaining({ brake: 1, handbrake: false }), null]);
  });

  it("reading where its tail runs as it backs up, back onto its lane, not straight behind it", () => {
    // Turned 0.4 rad to its right, straight behind it its tail came to 1.4 m left of its lane; it backs up onto the lane.
    expect([-2, 0.9].map((side) => turned([one(0, 40)], { yaw: 0.4, clear: post(35.4, side) }))).toEqual([36.5, null]);
    // The same on its way back: a wall it would touch straight behind it does not hold it.
    const back = turnShort(carOn(PATH, 39, 0), PATH, 39, [one(0, 40)], () => [], () => true);
    expect([post(37.2, -1.6), post(37, 0.6)].map((clear) => backUp(carOn(PATH, 39, 0, 0, 0.4), back, 36.5, [], clear) !== null)).toEqual([true, false]);
  });

  it("the same on a lane east as on one north", () => {
    const east = lanePath(points.map(([x, z]): [number, number] => [z, 8000 - x]), points.map(() => 10));
    const at = (post: number): number | null => {
      const to = turnShort(carOn(east, 39, 0), east, 39, [{ ...one(0, 0), x: 4040, z: 4000 }], () => [], (x, z, r) => r > 2 || Math.hypot(x - 4000 - post, z - 4000) >= r);
      return to === east ? null : foldNear(to, 30, 20);
    };
    expect([34.05, 34.15].map(at)).toEqual([36.5, null]);
    // Beside its middle, before its tail: none behind it.
    expect([39, 39.2].map(at)).toEqual([null, 36.5]);
    // Backing up it reads the next half metre behind it.
    const back = turnShort(carOn(east, 39, 0), east, 39, [{ ...one(0, 0), x: 4040, z: 4000 }], () => [], () => true);
    const backs = (post: number): boolean => backUp(carOn(east, 39, 0), back, 36.5, [], (x, z, r) => Math.hypot(x - 4000 - post, z - 4000) >= r) !== null;
    expect([36.15, 36.25].map(backs)).toEqual([true, false]);
  });

  it("driving yet, the place it turns back at within the metres it brakes in but before it: nothing to back up for", () => {
    const at = (post_: number): number | null => {
      const to = turnShort(carOn(PATH, 36, 3), PATH, 36, [one(0, 40)], () => [], post(post_));
      return to === PATH ? null : foldNear(to, 30, 20);
    };
    // Something at its tail now holds it, something farther behind it not.
    expect([33.5, 33.8].map(at)).toEqual([36.5, null]);
  });

  it("back to that place at 1.5 m/s, its nose out to the side it is off its lane to, and it stands for one behind it", () => {
    const back = turnShort(carOn(PATH, 39, 0), PATH, 39, [one(0, 40)], () => [], () => true);
    const at = (s: number, v = 0, side = 0, yaw = 0, who: Obstacle[] = []) => backUp(carOn(PATH, s, v, side, yaw), back, 36.5, who);
    expect(at(39)).toMatchObject({ throttle: 0, brake: 1, steer: expect.closeTo(0, 9), handbrake: false });
    expect([-1.4, -1.6].map((v) => at(39, v)!.brake)).toEqual([1, 0]);
    // There, or turned from it already, it backs up no more.
    expect([36.9, 37.1].map((s) => at(s) !== null)).toEqual([false, true]);
    expect([1, 1.1].map((yaw) => at(39, 0, 0, yaw) !== null)).toEqual([true, false]);
    // Steer above 0 turns it left.
    expect([-0.3, 0.3].map((side) => Math.sign(at(39, 0, side)!.steer))).toEqual([1, -1]);
    // And as hard: at a twentieth of it four units on Karłowicza never got to their call.
    expect(at(39, 0, 0.3)!.steer).toBeCloseTo(-0.126, 2);
    expect([35.7, 35.9].map((z) => at(39, 0, 0, 0, [one(0, z)])!.handbrake)).toEqual([false, true]);
    // With no place it turns back at near, none.
    expect(backUp(carOn(PATH, 20, 0), PATH, 20, [])).toBeNull();
  });

  it("with no room behind it, it stands where it would sweep them along", () => {
    const by = (who: readonly Obstacle[], steer = -1, yaw = 0): number => sweepClear(carOn(PATH, 40, 0, 0, yaw), PATH, 40, speedTo(0, 0, steer), who).steer;
    // Its corners swing 2.56 m off its middle, and it leaves them a hand's breadth.
    expect([[2.95, 40], [3, 40], [0, 42.9], [0, 43]].map(([x, z]) => by([one(x!, z!)]))).toEqual([0, -1, 0, -1]);
    // Turned so far there already, one it has swung by does not stop it; one before its nose does.
    expect([0.6, 0.7].map((x) => by([one(x, 42)], -1, 1.5))).toEqual([0, -1]);
    // One nearer than that already, not touched yet, it does not sweep along either.
    expect([1.25, 1.3].map((x) => by([one(x, 41)]))).toEqual([0, 0]);
    // One walking off, a car: as ever.
    expect([by([one(1.6, 42, { vz: 0.32 })]), by([one(1.6, 42, { vz: 0.28 })]), by([car(1.6, 42, { pass: true })])]).toEqual([-1, 0, -1]);
    // Driving on it does not turn on the spot.
    const input = { ...speedTo(0, 3, -1) };
    expect(sweepClear(carOn(PATH, 40, 0), PATH, 40, input, [one(1.6, 42)])).toBe(input);
  });

  /** A step of a unit on its call, `along` its way `path`, its car `s` m up the lane and `side` m right of it, with who and what `put` stands there. */
  const onCall = (path: LanePath, s: number, put: (sim: Simulation) => void, along = s, side = 0, { v = 0, ...as }: Partial<PoliceUnit> & { v?: number } = {}): PoliceUnit => {
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    teleportPlayer(sim, ground(4060, 4000, 0.05), 0);
    put(sim);
    const ctx = ctxOf(sim);
    const u = sent(0, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", along, path);
    Object.assign(u, as);
    const body = embody(ctx, u, 0);
    const { pos, q, vel } = carOn(PATH, s, v, side);
    Object.assign(body.car, { pos: { ...pos, y: ground(pos.x, pos.z, 0).y }, q, vel });
    stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
    return u;
  };

  it("so does a unit on its call, somebody before its nose and somebody at its tail", () => {
    const steer = (...who: readonly (readonly [number, number])[]): number => onCall(PATH, 40, (sim) => who.forEach(([x, z]) => void stand(sim, ground(4000 + x, 4000 + z, 0.05)))).input.steer;
    expect(Math.abs(steer())).toBe(1);
    expect(steer([0, 42.8], [0, 37.2])).toBe(0);
  });

  it("backing up on its call it stands for somebody, a car waiting and one parked behind it", () => {
    const back = turnShort(carOn(PATH, 39, 0), PATH, 39, [one(0, 40)], () => [], () => true);
    const stands = (put: (sim: Simulation) => void): boolean => {
      const { input } = onCall(back, 39, put, 36.5);
      return input.brake === 0 && input.handbrake;
    };
    const y = ground(4000, 4030, 0).y;
    const half = { w: 0.9, l: 2.2 };
    const waits = (z: number) => (sim: Simulation): void => {
      const position = { x: 4000, y, z: 4000 + z };
      sim.world.add({ id: 9_990_020, position, prevPosition: position, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, vehicle: { route: 0, index: 0, guest: false, half, s: 0, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 } } as never);
    };
    const parks = (z: number) => (sim: Simulation): void => void sim.world.add(propEntity(9_990_021, parkedProp({ chunk: "test", x: 4000, y, z: 4000 + z, yaw: 0, model: "sedan", tint: 0 }, y, true), "test"));
    const person = (z: number) => (sim: Simulation): void => void stand(sim, ground(4000, 4000 + z, 0.05));
    expect(stands(() => {})).toBe(false);
    expect([person(35.9), waits(34.05), parks(34.05)].map(stands)).toEqual([true, true, true]);
    expect([person(35), waits(33.6), parks(33.6)].map(stands)).toEqual([false, false, false]);
  });

  it("it counts how far it backs up on its drive, and turns back no farther behind it than is left of it (G-2272)", () => {
    const back = turnShort(carOn(PATH, 39, 0), PATH, 39, [one(0, 40)], () => [], () => true);
    const left = (v: number, as: Partial<PoliceUnit>): number => onCall(back, 39, () => {}, 36.5, 0, { v, ...as }).left;
    expect(left(-1.2, { left: 2 })).toBeCloseTo(2 + 1.2 / 60, 6);
    expect(left(1.2, { left: 2 })).toBe(2);
    // Rolling back with no place behind it to back up to it backs up none.
    expect(onCall(PATH, 20, () => {}, 20, 0, { v: -1.2, left: 2 }).left).toBe(2);
    // Marked to go once she looks away it stays so.
    expect(left(-1.2, { left: -1, stage: "return" })).toBe(-1);
    const her = (sim: Simulation): void => void stand(sim, ground(4000, 4040, 0.05));
    expect([5.45, 5.55].map((metres) => onCall(PATH, 39, her, 39, 0, { left: metres }).path !== PATH)).toEqual([true, false]);
    expect(onCall(PATH, 39, her, 39, 0, { left: -1, stage: "return" }).path).not.toBe(PATH);
  });

  it("the place it turns back at now behind it, it is there along its new way at once, and backs up", () => {
    const u = onCall(PATH, 39, (sim) => void stand(sim, ground(4000, 4040, 0.05)));
    expect(u.path).not.toBe(PATH);
    expect(u.along).toBeCloseTo(foldNear(u.path, 30, 20)!, 1);
    expect(u.input).toMatchObject({ brake: 1, handbrake: false });
    // Short of that place it is on the way there, not on the way back it is nearer to.
    const right = onCall(PATH, 33, (sim) => void stand(sim, ground(4000, 4040, 0.05)), 33, 1.2);
    expect(right.path).not.toBe(PATH);
    expect(right.along).toBeCloseTo(33, 1);
  });

  // The street's lane, the seed, the point its way turns back at, and her by it at `deg`, `d` m off, once its car is within `near` m of it.
  it.each([
    { on: "Kapucyńska", route: 9, s: 20, seed: 4409, back: -25, x: 164, z: -211.1, deg: 45, d: 1.8, near: 2, seconds: 26 },
    { on: "Szewska", route: 105, s: 235, seed: 2609, back: 170, x: 319, z: 297, deg: 0, d: 2.2, near: 1.5, seconds: 26 },
  ])("on $on it gets to its call by her, not pushing her", ({ route, s, seed, back, x, z, deg, d, near, seconds }) => {
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "off");
    const far = lanePose(lane, back < 0 ? lane.length + back : back, 8);
    const spot = ground(far.x, far.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 180; i++) sim.step();
    const at = lanePose(lane, s, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 60 });
    const place = ground(x + d * Math.sin((deg * Math.PI) / 180), z + d * Math.cos((deg * Math.PI) / 180), 0.05);
    const me = sim.player()!;
    let [there, stands] = [false, false];
    for (let i = 0; i < seconds * 60 && !there; i++) {
      const c = carOf(sim)?.position;
      const yaw = c ? Math.atan2(c.x - me.position.x, c.z - me.position.z) : 0;
      const come = !stands && !!c && Math.hypot(c.x - x, c.z - z) <= near;
      if (stands) me.yaw = yaw;
      else teleportPlayer(sim, come ? place : spot, yaw);
      stands ||= come;
      sim.step(EMPTY_INPUT);
      there = !!unitOf(sim) && unitOf(sim)!.stage !== "respond";
    }
    expect([stands, there]).toEqual([true, true]);
    expect(Math.hypot(me.position.x - place.x, me.position.z - place.z)).toBeLessThan(0.05);
  });

  it("on Szewska it stands for somebody who steps behind it as it backs up, not pushing them", () => {
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 2609 }, undefined, "off", "off");
    const at = lanePose(TRAFFIC_ROUTES[105]!, 235, 6);
    const far = lanePose(TRAFFIC_ROUTES[105]!, 170, 8);
    const spot = ground(far.x, far.z, 0.05);
    teleportPlayer(sim, spot, 0);
    for (let i = 0; i < 180; i++) sim.step();
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 60 });
    let [stands, pushed] = [false, 0];
    let behind: { e: Entity; x: number; z: number } | null = null;
    for (let i = 0; i < 25 * 60; i++) {
      const c = carOf(sim);
      const come = !stands && !!c && Math.hypot(c.position!.x - 319, c.position!.z - 297) <= 1.5;
      if (!stands) teleportPlayer(sim, come ? ground(319, 299.2, 0.05) : spot, 0);
      stands ||= come;
      if (c && stands && !behind && forwardSpeed(c.car) < -0.8) {
        // 0.9 m off its tail.
        const p = ground(c.position!.x - Math.sin(c.yaw!) * 3.5, c.position!.z - Math.cos(c.yaw!) * 3.5, 0.05);
        behind = { e: stand(sim, p), x: p.x, z: p.z };
      }
      sim.step(EMPTY_INPUT);
      if (behind) pushed = Math.max(pushed, Math.hypot(behind.e.position!.x - behind.x, behind.e.position!.z - behind.z));
    }
    expect(behind).not.toBeNull();
    expect(pushed).toBeLessThan(0.05);
  });
});
