import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { crowdLanes } from "../src/content/crowd";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { makeWayForVan } from "../src/systems/ai/van-way";
import type { SimContext } from "../src/world/context";
import { laneGeom, lanePoint } from "../src/world/crowd-lanes";
import { CIVIL } from "../src/world/driver-profile";
import { halfSize, lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A walker wedged between a delivery van and a wall goes on before the van's nose (G-2307): it held
 * the van for good.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Walker = Parameters<typeof makeWayForVan>[1];

const VAN = halfSize("delivery");
/** The rules read here: a body, the room a van drives by one at and a little more (`traffic-yield.ts`, `van-way.ts`) (m). */
const FREE = VAN.w + 0.38 + 0.35 + 0.05;
const KRAKOWSKIE = TRAFFIC_ROUTES.findIndex((r) => r.id === "Krakowskie Przedmieście#krakowskie-0-0.8:d");
const LANE = crowdLanes()[0]!;
/** The van stands on the walker's own route, heading along it. */
const HERE = lanePoint(laneGeom(LANE), 20);

const van = (o: Partial<V["vehicle"]> = {}): V =>
  ({ id: 9, position: ground(HERE.x, HERE.z), yaw: Math.atan2(HERE.tx, HERE.tz), vehicle: { route: KRAKOWSKIE, half: VAN, damage: 0, v: 0, blocked: 0, ...o } }) as unknown as V;
/** `fwd` m along the van from its middle, `lat` m to its right. */
const spot = (fwd: number, lat: number) => ({ x: HERE.x + HERE.tx * fwd + HERE.tz * lat, y: ground(HERE.x, HERE.z).y, z: HERE.z + HERE.tz * fwd - HERE.tx * lat });
const walker = (fwd: number, lat: number, dir: 1 | -1 = 1): Walker =>
  ({ id: 7, position: spot(fwd, lat), velocity: { x: 0, y: 0, z: 0 }, yaw: 0, body: { radius: 0.35, height: 1.7 }, passerby: { waypoint: null, lane: { lane: LANE.id, phase: 0, speed: 1.2, dir, shift: 0, avoid: 0, rejoin: null } } }) as unknown as Walker;
let tick = 0;
/** One step by the van: how fast it goes along the van and to its right; null where no van is in question. */
const step = (w: Walker, v = van(), dt = SIM_DT): { along: number; right: number } | null => {
  if (!makeWayForVan({ tick: ++tick, world: { with: () => [v] } } as unknown as SimContext, w, dt)) return null;
  const { x, z } = w.velocity;
  // Plus nought: a stand is no -0.
  return { along: x * HERE.tx + z * HERE.tz + 0, right: x * HERE.tz - z * HERE.tx + 0 };
};
/** Stays where it is for `s` seconds, then its way. */
const after = (w: Walker, s: number, v = van()) => {
  for (let t = 0; t < s - 1e-6; t += 0.1) step(w, v, 0.1);
  return step(w, v, 0)!;
};

describe("a walker wedged between a delivery van and a wall (G-2307)", () => {
  it("goes aside and back at first, on past the van's nose once it has not got on for a second and a half, and back again after as long", () => {
    for (const side of [1, -1]) {
      const w = walker(1, side * 1.4);
      const first = step(w, van(), 0)!;
      expect(first.along).toBeLessThan(-0.5);
      expect(first.right * side).toBeGreaterThan(0.9);
      expect(after(w, 1.4).along).toBeLessThan(-0.5);
      const on = after(w, 0.2);
      expect(on.along).toBeGreaterThan(0.5);
      expect(on.right * side).toBeGreaterThan(0.9);
      expect(Math.hypot(on.along, on.right)).toBeCloseTo(1.2, 6);
      expect(after(w, 1.3).along).toBeGreaterThan(0.5);
      expect(after(w, 0.4).along).toBeLessThan(-0.5);
      // Beside the van the other side is out of reach.
      expect(after(w, 0.1).right * side).toBeGreaterThan(0.9);
    }
  });

  it("is not wedged while it gets on, a foot or so in that time", () => {
    const moved = (d: number): number => {
      const w = walker(1, 1.4);
      after(w, 1.2);
      w.position = spot(1 + d, 1.4);
      return after(w, 0.6).along;
    };
    expect(moved(0.28)).toBeGreaterThan(0.5);
    expect(moved(0.32)).toBeLessThan(-0.5);
  });

  it("before the nose, wedged on both ways, crosses to the van's other side", () => {
    const at = (fwd: number): number => {
      const w = walker(fwd, 1.2);
      expect(after(w, 1.6).right).toBeGreaterThan(0.9);
      return after(w, 1.7).right;
    };
    expect(at(VAN.l + 0.02)).toBeLessThan(-0.9);
    expect(at(VAN.l - 0.02)).toBeGreaterThan(0.9);
  });

  it("across the nose it goes on until the van has room on that side, and waits there facing the van", () => {
    const w = walker(VAN.l + 0.3, 1.2);
    after(w, 3.4);
    for (const lat of [0.3, -0.3, 0.02 - FREE]) {
      w.position = spot(VAN.l + 0.3, lat);
      expect(step(w)!.right).toBeLessThan(-0.9);
    }
    w.position = spot(VAN.l + 0.3, -FREE - 0.02);
    expect(step(w)).toEqual({ along: 0, right: 0 });
    expect(Math.sin(w.yaw) * HERE.tz - Math.cos(w.yaw) * HERE.tx).toBeCloseTo(1, 6);
  });

  it("waiting out of its way it is not wedged however long, and by the next van it starts anew", () => {
    const w = walker(1, 1.4);
    after(w, 1.2);
    w.position = spot(1, FREE + 0.02);
    after(w, 5);
    w.position = spot(1.1, 1.75);
    expect(step(w)!.along).toBeLessThan(-0.5);
    expect(w.passerby.lane.by).toBeDefined();
    w.position = spot(-VAN.l - 0.4, 1.8);
    expect(step(w)).toBeNull();
    expect(w.passerby.lane.by).toBeUndefined();
  });
});

describe("on Krakowskie", () => {
  const { length } = TRAFFIC_ROUTES[KRAKOWSKIE]!;
  const lane = TRAFFIC_ROUTES[KRAKOWSKIE]!;
  const seconds = (s: number): number => Math.round(s / SIM_DT);
  const cars = (sim: Simulation) => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
  /** The street at 8:00 with the van alone on it at `s`, the player at `her` looking at it. */
  const scene = (seed: number, s: number, her: number): { sim: Simulation; car: V; look: () => void; run: () => void } => {
    const start = Simulation.create({ seed, crowd: "off", traffic: "off" });
    start.enqueue({ type: "wait", minutes: (hm(8) - Math.floor((start.clock.seconds % 86400) / 60) + 1440) % 1440 });
    start.step();
    const sim = Simulation.fromSnapshot(start.snapshot(null, "t", "") as SaveSnapshot, undefined, "high", "high");
    const at = lanePose(lane, Math.min(length, her));
    const look = (): void => teleportPlayer(sim, ground(at.x, at.z), her > s ? at.yaw + Math.PI : at.yaw);
    look();
    let car: V | undefined;
    for (let k = 0; k < seconds(20) && !car; k++) {
      sim.step();
      car = cars(sim).find((v) => !v.vehicle.patrol);
    }
    if (!car) throw new Error("no vehicle to drive");
    const p = lanePose(lane, s);
    Object.assign(car.vehicle, { route: KRAKOWSKIE, index: 0, s, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, guest: true, driver: CIVIL, bend: null, half: VAN });
    car.position = car.prevPosition = ground(p.x, p.z);
    car.yaw = car.prevYaw = p.yaw;
    const run = (): void => {
      sim.step();
      for (const v of cars(sim)) if (v !== car) sim.world.remove(v);
    };
    return { sim, car, look, run };
  };

  // At 48 m a tree's grate and at 324 m a corner of furniture close the way aside; the second one before the nose as well.
  it.each([48, 324])("one wedged at its nose at %i m lets it by within 15 s, and is not touched", (s) => {
    const { sim, car, run } = scene(1, s, s - 14);
    run();
    const p = lanePose(lane, s);
    const [x, z] = [p.x + p.tx * (VAN.l + 0.4) + p.tz * 1.2, p.z + p.tz * (VAN.l + 0.4) - p.tx * 1.2];
    const who = [...sim.world].filter((e) => e.passerby?.lane).sort((a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z))[0]!;
    who.position = who.prevPosition = ground(x, z);
    who.passerby!.lane!.rejoin = null;
    let [k, hit] = [0, 0];
    for (; k < seconds(15) && car.vehicle.s < s + 6; k++) {
      run();
      const [dx, dz] = [who.position.x - car.position.x, who.position.z - car.position.z];
      const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      if (car.vehicle.v > 0.3 && Math.abs(dx * tx + dz * tz) < VAN.l + 0.3 && Math.abs(dx * tz - dz * tx) < VAN.w + 0.3) hit++;
    }
    expect(car.vehicle.s).toBeGreaterThanOrEqual(s + 6);
    expect(hit).toBe(0);
  });
});
