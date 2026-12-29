import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { type Obstacle, foldNear, speedTo } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { backUp, sweepClear, turnShort } from "../src/world/police-turn";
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
const one = (x: number, z: number, o: Partial<Obstacle> = {}): Obstacle => ({ x: 4000 + x, z: 4000 + z, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true, ...o });
const car = (x: number, z: number, o: Partial<Obstacle> = {}): Obstacle => one(x, z, { w: 0.9, l: 2.2, yaw: 0, pass: false, ...o });
/** How far along its way it turns back, its car `s` m along it turned `yaw` off it; null where it does as ever. */
const turned = (who: readonly Obstacle[], { s = 39, yaw = 0, clear = (_x: number, _z: number, _r: number): boolean => true, parked = [] as Obstacle[] } = {}): number | null => {
  const to = turnShort(carOn(PATH, s, 0, 0, yaw), PATH, s, who, () => parked, clear);
  return to === PATH ? null : foldNear(to, 30, 20);
};

describe("somebody come up to where a unit turns back, its car there already (G-2235)", () => {
  it("it turns back behind it, at the first place its car swings clear of them, and no farther back than it may", () => {
    // She stands 1.6 m to the left of its lane, clear of its side: 3.36 m off her middle.
    expect([41.5, 40, 37.1, 37].map((z) => turned([one(-1.6, z)]))).toEqual([38.5, 37, 34, null]);
    // 6 m behind where it is, at 33 m, a wall by its lane from there on.
    const wall = (from: number) => (_x: number, z: number, r: number): boolean => r < 2 || z < 4000 + from;
    expect([33.1, 32.9].map((from) => turned([one(0, 40)], { clear: wall(from) }))).toEqual([33, null]);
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
    // One walking off, a car: as ever.
    expect([by([one(1.6, 42, { vz: 0.32 })]), by([one(1.6, 42, { vz: 0.28 })]), by([car(1.6, 42, { pass: true })])]).toEqual([-1, 0, -1]);
    // Driving on it does not turn on the spot.
    const input = { ...speedTo(0, 3, -1) };
    expect(sweepClear(carOn(PATH, 40, 0), PATH, 40, input, [one(1.6, 42)])).toBe(input);
  });

  it("so does a unit on its call, somebody before its nose and somebody at its tail", () => {
    const steer = (...who: readonly (readonly [number, number])[]): number => {
      const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
      teleportPlayer(sim, ground(4060, 4000, 0.05), 0);
      const ctx = ctxOf(sim);
      who.forEach(([x, z], k) => {
        const at = ground(4000 + x, 4000 + z, 0.05);
        sim.world.add({ id: 9_990_010 + k, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.3, height: 1.7 }, health: { current: 100, max: 100 }, faction: "civilians" } as never);
      });
      const u = sent(0, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", 40, PATH);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(PATH, 40, 0);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      return u.input.steer;
    };
    expect(Math.abs(steer())).toBe(1);
    expect(steer([0, 42.8], [0, 37.2])).toBe(0);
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
});
