import { GAME_SECONDS_PER_REAL_SECOND, type SaveSnapshot, hm } from "@seki/core";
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
/** The player, where she is before the van; the clock. */
let her: ReturnType<typeof spot> | undefined;
let seconds = 0;
/** One step by the van: how fast it goes along the van and to its right; null where no van is in question. */
const step = (w: Walker, v = van(), dt = SIM_DT): { along: number; right: number } | null => {
  const world = { with: (key: string) => (key === "vehicle" ? [v] : { first: her && { position: her } }) };
  if (!makeWayForVan({ tick: ++tick, world, state: { domain: { clock: { seconds } } } } as unknown as SimContext, w, dt)) return null;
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
  const ROOM = 0.38 + 0.35 + 0.05;
  /** Beside the van with room to go along it, once it has touched it. */
  const beside = (fwd: number, side: number, dir: 1 | -1, v: V) => {
    const w = walker(fwd, side * 1.4, dir);
    step(w, v);
    w.position = spot(fwd, side * (FREE + 0.02));
    return { w, go: () => step(w, v)! };
  };
  const lane = (w: Walker) => w.passerby.lane;

  it("walks on along it the way its route goes, once the van has stood so for four seconds", () => {
    for (const dir of [1, -1] as const)
      for (const side of [1, -1]) {
        // Its route runs on along the van's middle: the way on is past the van's end.
        const past = beside(0, side, dir, stands).go();
        expect(past.along).toBeCloseTo(1.2 * dir, 6);
        expect(past.right).toBeCloseTo(0, 6);
        // It may yet go round her, or it goes: they wait.
        expect(beside(0, side, dir, van({ blocked: 3.9 })).go()).toEqual({ along: 0, right: 0 });
        expect(beside(0, side, dir, van({ blocked: 4.1, v: 0.1 })).go()).toEqual({ along: 0, right: 0 });
      }
  });

  it("come up against its rear it goes round it as well, while one the van will drive away from walks on (G-2325)", () => {
    const at = -VAN.l - 0.36;
    expect(step(walker(at, 0), stands)).not.toBeNull();
    for (const goes of [{ blocked: 3.9 }, { blocked: 4.1, v: 0.1 }]) expect(step(walker(at, 0), van(goes))).toBeNull();
  });

  it("close by its side it goes along it and off it", () => {
    for (const side of [1, -1]) {
      const close = step(walker(1, side * (VAN.w + 0.36)), stands)!;
      expect(close.along).toBeGreaterThan(0.9);
      expect((close.right * side) / close.along).toBeCloseTo(0.6, 6);
      expect(Math.hypot(close.along, close.right)).toBeCloseTo(1.2, 6);
    }
  });

  it("is done with the van once the way to its route past it is clear, and goes back to the route there, not behind it", () => {
    for (const dir of [1, -1] as const) {
      const { w, go } = beside(0, 1, dir, stands);
      go();
      w.position = spot(dir * (VAN.l + 0.3), FREE + 0.02);
      expect(go()).not.toBeNull();
      w.position = spot(dir * (VAN.l + 1.2), FREE + 0.02);
      w.passerby.waypoint = { x: 0, y: 0, z: 0 };
      expect(go()).toBeNull();
      expect(lane(w)).toMatchObject({ rejoin: expect.any(Number) });
      expect([lane(w).van, lane(w).by, w.passerby.waypoint]).toEqual([undefined, undefined, null]);
      // The first half metre of the route with room past the van's end.
      const on = (lane(w).rejoin! - AT) * dir;
      expect(on).toBeGreaterThanOrEqual(VAN.l + ROOM - 1e-6);
      expect(on).toBeLessThan(VAN.l + ROOM + 0.5);
    }
  });

  it("goes round her as well, where she is before its nose", () => {
    const end = (fwd: number, lat: number, dir: 1 | -1 = 1): number => {
      her = spot(fwd, lat);
      const { w, go } = beside(0, 1, dir, stands);
      go();
      const on = (lane(w).by!.to! - AT) * dir;
      her = undefined;
      return on;
    };
    const alone = end(-9, 0);
    expect(alone).toBeLessThan(VAN.l + ROOM + 0.5);
    expect(end(VAN.l + 1.2, 0)).toBeGreaterThanOrEqual(VAN.l + 1.2 + 0.38 + ROOM - 1e-6);
    expect(end(VAN.l + 1.98, 0)).toBeGreaterThan(VAN.l + 1.98 + ROOM);
    expect(end(VAN.l + 2.02, 0)).toBe(alone);
    // Walking the other way, she is behind it.
    expect(end(VAN.l + 1.2, 0, -1)).toBeCloseTo(alone, 6);
  });

  it("across its route it goes round the nearer end, past her where that is before her, and keeps the way it took as she walks about", () => {
    const yaw = Math.atan2(HERE.tx, HERE.tz) + Math.PI / 2;
    const v = { ...stands, yaw } as V;
    const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
    const before = { x: HERE.x + tx * (VAN.l + 1), y: 0, z: HERE.z + tz * (VAN.l + 1) };
    /** On the side its route comes from, half a metre before the van's middle: how fast it goes along the van. */
    const go = (w: Walker): number => (step(w, v), w.velocity.x * tx + w.velocity.z * tz);
    const come = (): Walker => {
      const w = walker(0, 0);
      w.position = { ...w.position, x: HERE.x + tx * 0.5 - HERE.tx * (VAN.w + 0.4), z: HERE.z + tz * 0.5 - HERE.tz * (VAN.w + 0.4) };
      return w;
    };
    const w = come();
    expect(go(w)).toBeGreaterThan(0.9);
    her = before;
    expect(go(w)).toBeGreaterThan(0.9);
    const other = come();
    expect(go(other)).toBeLessThan(-0.9);
    her = undefined;
    expect(go(other)).toBeLessThan(-0.9);
  });

  it("where its place by the clock is clear of the van, it looks for the van four metres on along its route", () => {
    const to = (off: number): number => {
      seconds = 0;
      const w = walker(0, VAN.w + 0.36);
      Object.assign(lane(w), { phase: AT - VAN.l - ROOM - off });
      step(w, stands);
      // Clear of it all along, it goes back to where it was.
      return (lane(w).by?.to ?? lane(w).rejoin!) - AT;
    };
    expect(to(3.9)).toBeGreaterThan(VAN.l + ROOM - 1e-6);
    expect(to(4.1)).toBeCloseTo(-VAN.l - ROOM - 4.1, 6);
  });

  it("goes on from where the clock had it, or from where it goes back to, as it came to the van, however long it waited there", () => {
    const place = (o: Partial<Walker["passerby"]["lane"]>, wait: number): number => {
      const w = walker(0, VAN.w + 0.36);
      Object.assign(lane(w), o);
      seconds = 0;
      step(w);
      seconds = wait;
      step(w, stands);
      seconds = 0;
      return lane(w).by!.to! - AT;
    };
    const by = place({}, 0);
    expect(place({}, 60 * GAME_SECONDS_PER_REAL_SECOND)).toBe(by);
    expect(place({ phase: AT - 50, rejoin: AT }, 0)).toBeCloseTo(by, 6);
    expect(place({ phase: AT - 50, shift: 50 }, 0)).toBeCloseTo(by, 6);
    // Two seconds on at its pace, and the other way round its route.
    seconds = 2 * GAME_SECONDS_PER_REAL_SECOND;
    for (const dir of [1, -1] as const) {
      const w = walker(0, VAN.w + 0.36, dir);
      step(w);
      expect(lane(w).by!.from - AT).toBeCloseTo(2.4 * dir, 6);
    }
    seconds = 0;
  });

  it("wedged there too it keeps close by the van past what is in its way, then goes the other way round, and close by that way", () => {
    for (const side of [1, -1]) {
      const way = (w: Walker, s: number) => {
        const { along, right } = after(w, s, stands);
        return [Math.sign(Math.round(along * 10)) + 0, Math.sign(Math.round(right * side * 10)) + 0];
      };
      // Out at the edge of the room it goes by the van with.
      const w = walker(0, side * 1.4);
      step(w, stands);
      w.position = spot(0, side * (FREE + 0.02));
      expect(way(w, 1.4)).toEqual([1, 0]);
      expect(way(w, 0.3)).toEqual([1, -1]);
      expect(way(w, 1.6)).toEqual([-1, 0]);
      expect(way(w, 1.6)).toEqual([-1, -1]);
      expect(way(w, 1.6)).toEqual([1, 0]);
    }
  });

  it("close by the van it keeps between five and ten centimetres off it", () => {
    const off = (d: number): number => {
      const w = walker(0, VAN.w + 0.4);
      step(w, stands);
      w.passerby.lane.by!.close = true;
      w.position = spot(0, VAN.w + 0.35 + d);
      return Number(step(w, stands)!.right.toFixed(2));
    };
    expect([0.04, 0.06, 0.09, 0.11].map(off)).toEqual([0.62, 0, 0, -0.62]);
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

  /*
   * Her a step before the nose, and as far as 4.5 m off the van's middle: the routes cross here before it. By the place a
   * walker goes past the van in 10 s; round it and her in some 20 s, turning back along it twice at most on the way.
   */
  it.each([
    [21, VAN.l + 1.2],
    [22, VAN.l + 1.2],
    [23, VAN.l + 1.2],
    [3, 4.5],
  ])("nobody stays by the van, standing or walking to and fro, while it stands for her (425 m, seed %i, she %f m before its middle)", (seed, before) => {
    const s = 425.5;
    const { sim, car, look, run } = scene(seed, s, s + before);
    look();
    const at = new Map<number, { x: number; z: number; still: number; by: number; way: number; turns: number }>();
    let [met, still, by, turns] = [0, 0, 0, 0];
    for (let k = 0; k < seconds(55); k++) {
      run();
      const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      for (const e of sim.world.with("passerby")) {
        const { x, z } = e.position;
        const [dx, dz] = [x - car.position.x, z - car.position.z];
        if (!e.passerby.lane || Math.abs(dx * tx + dz * tz) > VAN.l + 2.5 || Math.abs(dx * tz - dz * tx) > VAN.w + 2) continue;
        const was = at.get(e.id);
        if (!was) {
          met++;
          at.set(e.id, { x, z, still: 0, by: 0, way: 0, turns: 0 });
          continue;
        }
        was.by += SIM_DT;
        was.still += SIM_DT;
        if (Math.hypot(x - was.x, z - was.z) > 0.4) {
          const way = Math.sign((x - was.x) * tx + (z - was.z) * tz);
          if (way === -was.way) was.turns++;
          Object.assign(was, { x, z, still: 0, way });
        }
        [still, by, turns] = [Math.max(still, was.still), Math.max(by, was.by), Math.max(turns, was.turns)];
      }
    }
    // It still stands for her.
    expect(car.vehicle.v).toBe(0);
    expect(car.vehicle.s).toBeLessThan(426);
    expect(met).toBeGreaterThan(0);
    expect(still).toBeLessThan(5);
    expect({ by: Math.round(by), turns }).toEqual({ by: expect.toSatisfy((t: number) => t < 25), turns: expect.toSatisfy((t: number) => t <= 3) });
  });
});
