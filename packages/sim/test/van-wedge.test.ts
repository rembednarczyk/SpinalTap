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
 * A walker wedged between a delivery van and a wall goes on before the van's nose (G-2307), and by a van that stands for the
 * player people walk on (G-2306): it held the van for good, and they stood by it for as long as she did.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Walker = Parameters<typeof makeWayForVan>[1];

const VAN = halfSize("delivery");
/** The rules read here: a body, the room a van drives by one at and a little more (`traffic-yield.ts`, `van-way.ts`) (m). */
const FREE = VAN.w + 0.38 + 0.35 + 0.05;
const KRAKOWSKIE = TRAFFIC_ROUTES.findIndex((r) => r.id === "Krakowskie Przedmieście#krakowskie-0-0.8:d");
/** The van stands on the walker's own route, heading along it `AT` m round it, on a straight; the route starts the other way. */
const [LANE, AT, HERE] = (() => {
  for (const lane of crowdLanes()) {
    const g = laneGeom(lane);
    const from = lanePoint(g, 0);
    for (let s = 0; s < g.length; s += 5) {
      const p = lanePoint(g, s);
      const straight = [-4, 4].every((d) => lanePoint(g, s + d).tx * p.tx + lanePoint(g, s + d).tz * p.tz > 0.999);
      if (straight && Math.abs(p.tx) > 0.3 && Math.abs(p.tz) > 0.3 && from.tx * p.tx + from.tz * p.tz < -0.5) return [lane, s, p] as const;
    }
  }
  throw new Error("no such route");
})();

const van = (o: Partial<V["vehicle"]> = {}): V =>
  ({ id: 9, position: ground(HERE.x, HERE.z), yaw: Math.atan2(HERE.tx, HERE.tz), vehicle: { route: KRAKOWSKIE, half: VAN, damage: 0, v: 0, blocked: 0, ...o } }) as unknown as V;
/** `fwd` m along the van from its middle, `lat` m to its right. */
const spot = (fwd: number, lat: number) => ({ x: HERE.x + HERE.tx * fwd + HERE.tz * lat, y: ground(HERE.x, HERE.z).y, z: HERE.z + HERE.tz * fwd - HERE.tx * lat });
const walker = (fwd: number, lat: number, dir: 1 | -1 = 1): Walker =>
  ({ id: 7, position: spot(fwd, lat), velocity: { x: 0, y: 0, z: 0 }, yaw: 0, body: { radius: 0.35, height: 1.7 }, passerby: { waypoint: null, lane: { lane: LANE.id, phase: AT + fwd, speed: 1.2, dir, shift: 0, avoid: 0, rejoin: null } } }) as unknown as Walker;
let tick = 0;
/** One step by the van: how fast it goes along the van and to its right; null where no van is in question. */
const step = (w: Walker, v = van(), dt = SIM_DT): { along: number; right: number } | null => {
  if (!makeWayForVan({ tick: ++tick, world: { with: () => [v] }, state: { domain: { clock: { seconds: 0 } } } } as unknown as SimContext, w, dt)) return null;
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

  it("beside the van again, as it was about to cross, it goes aside on the side it is on", () => {
    for (const side of [1, -1]) {
      const w = walker(VAN.l + 0.3, side * 1.2);
      // On its own side first.
      expect(step(w)!.right * side).toBeGreaterThan(0.9);
      expect(after(w, 3.4).right * side).toBeLessThan(-0.9);
      w.position = spot(VAN.l - 0.3, side * 1.4);
      expect(step(w)!.right * side).toBeGreaterThan(0.9);
    }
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

describe("a walker by a delivery van that stands for the player (G-2306)", () => {
  const stands = van({ blocked: 4.1 });

  it("walks on along it the way its route goes, once the van has stood so for four seconds", () => {
    for (const dir of [1, -1] as const)
      for (const side of [1, -1]) {
        const go = (v: V) => {
          const w = walker(1, side * 1.4, dir);
          step(w, v);
          w.position = spot(1, side * (FREE + 0.02));
          return step(w, v)!;
        };
        const past = go(stands);
        expect(past.along).toBeCloseTo(1.2 * dir, 6);
        expect(past.right).toBeCloseTo(0, 6);
        // It may yet go round her, or it goes: they wait.
        expect(go(van({ blocked: 3.9 }))).toEqual({ along: 0, right: 0 });
        expect(go(van({ blocked: 4.1, v: 0.1 }))).toEqual({ along: 0, right: 0 });
      }
  });

  it("on a route across the van's way, the way along it that the route leans to", () => {
    const yaw = Math.atan2(HERE.tx, HERE.tz);
    const read = { x: 0, z: 0 };
    for (const turn of [-1.3, -0.9, 0.9, 1.3]) {
      const v = { ...stands, yaw: yaw + turn } as V;
      const [tx, tz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
      if (tx * HERE.tx < 0) read.x++;
      if (tz * HERE.tz < 0) read.z++;
      const w = walker(0, 0);
      w.position = { ...w.position, x: HERE.x + tz * 1.45, z: HERE.z - tx * 1.45 };
      // It goes back to the route at the van's middle, beside it.
      Object.assign(w.passerby.lane, { rejoin: AT });
      step(w, v);
      expect(w.velocity.x * tx + w.velocity.z * tz).toBeGreaterThan(0.9);
    }
    // Neither of the two alone says which way.
    expect(Math.min(read.x, read.z)).toBeGreaterThan(0);
  });

  it("walking back to its route, the way it goes on from there", () => {
    for (const dir of [1, -1] as const) {
      const w = walker(1, VAN.w + 0.36, dir);
      Object.assign(w.passerby.lane, { phase: 0, rejoin: AT + 1 });
      expect(step(w, stands)!.along * dir).toBeGreaterThan(0.9);
    }
  });

  it("to its place on the route where that lies further off than a metre, the way it came too", () => {
    for (const dir of [1, -1] as const)
      for (const state of ["phase", "rejoin"] as const) {
        const way = (off: number): number => {
          const w = walker(0, VAN.w + 0.36, dir);
          Object.assign(w.passerby.lane, { [state]: AT + off * dir });
          return step(w, stands)!.along * dir;
        };
        expect(way(-0.9)).toBeGreaterThan(0.9);
        expect(way(-1.1)).toBeLessThan(-0.9);
      }
  });

  it("close by its side it goes along it and off it, before it first aside", () => {
    const at = (fwd: number, lat: number, dir: 1 | -1) => step(walker(fwd, lat, dir), stands)!;
    const beside = at(1, VAN.w + 0.36, 1);
    expect(beside.along).toBeGreaterThan(0.9);
    expect(beside.right / beside.along).toBeCloseTo(0.6, 6);
    expect(at(1, -VAN.w - 0.36, -1).right).toBeLessThan(-0.5);
    const before = at(VAN.l + 0.2, VAN.w + 0.34, 1);
    expect(before.right).toBeGreaterThan(0.9);
    expect(before.along).toBeLessThan(-0.5);
  });

  it("wedged there too it goes the other way along it", () => {
    const w = walker(1, 1.4);
    step(w, stands);
    expect(after(w, 1.6, stands).along).toBeLessThan(-0.9);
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

  it("nobody stands by the van for long while it stands for her (430 m)", () => {
    const { sim, car, look, run } = scene(3, 425.5, 430);
    look();
    const at = new Map<number, { x: number; z: number; t: number }>();
    let [longest, met] = [0, 0];
    for (let k = 0; k < seconds(45); k++) {
      run();
      for (const e of sim.world.with("passerby")) {
        const { x, z } = e.position;
        if (!e.passerby.lane || Math.hypot(x - car.position.x, z - car.position.z) > 5.5) {
          at.delete(e.id);
          continue;
        }
        const was = at.get(e.id);
        if (!was) met++;
        if (!was || Math.hypot(x - was.x, z - was.z) > 0.4) at.set(e.id, { x, z, t: k });
        else longest = Math.max(longest, (k - was.t) * SIM_DT);
      }
    }
    // It still stands for her.
    expect(car.vehicle.v).toBe(0);
    expect(car.vehicle.s).toBeLessThan(426);
    expect(met).toBeGreaterThan(0);
    expect(longest).toBeLessThan(5);
  });
});
