import { VEHICLE_SIZE, type SaveSnapshot, hm } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { ACTIVITY_SPOTS } from "../src/content/activity-spots";
import { CROWD_SPOTS } from "../src/content/crowd-spots";
import { crowdLanes } from "../src/content/crowd";
import { bodyClearance } from "../src/content/furniture-index";
import { inBuilding, nearestWall } from "../src/content/lublin/places";
import { groundY } from "../src/content/lublin/terrain";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { makeWayForVan } from "../src/systems/ai/van-way";
import { type Vehicle, clearsSeat, lookAhead } from "../src/systems/traffic-yield";
import type { SimContext } from "../src/world/context";
import { CIVIL } from "../src/world/driver-profile";
import { halfSize, lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * Delivery vans among people on the pedestrian streets (G-2283): a walker the van stands for goes out of its way, one sitting
 * beside its line holds it by nothing, and nobody's place lies on the line. Two stood for each other for good.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Walker = Parameters<typeof makeWayForVan>[1];

const VAN = halfSize("delivery");
/** The rules read here (`traffic-yield.ts`): a body, the room beside it driving by a walker, and by one at their place (m). */
const [BODY, SIDE, SEAT] = [0.38, 0.35, 0.1];
const lanes = TRAFFIC_ROUTES.map((r, i) => ({ r, i })).filter(({ r }) => r.use === "deliveries");
const KRAKOWSKIE = lanes.find(({ r }) => r.id === "Krakowskie Przedmieście#krakowskie-0-0.8:d")!;

describe("a walker in a delivery van's way", () => {
  const cars = TRAFFIC_ROUTES.findIndex((r) => r.use === "cars");
  const van = (o: Partial<V["vehicle"]> = {}): V => ({ id: 9, position: ground(0, 0), yaw: 0, vehicle: { route: KRAKOWSKIE.i, half: VAN, damage: 0, ...o } }) as unknown as V;
  // The van heads north (+z), its right is east (+x).
  const walker = (x: number, z: number, y = 0): Walker =>
    ({ id: 7, position: { x, y, z }, velocity: { x: 9, y: 9, z: 9 }, yaw: 0, body: { radius: 0.35, height: 1.7 }, passerby: { waypoint: { x: 1, y: 0, z: 1 }, lane: { lane: crowdLanes()[0]!.id, phase: 0, speed: 1.2, dir: 1, shift: 0, avoid: 0, rejoin: null } } }) as unknown as Walker;
  let tick = 0;
  const CLOCK = { domain: { clock: { seconds: 0 } } };
  const step = (w: Walker, ...vans: V[]): boolean => makeWayForVan({ tick: ++tick, world: vansWorld(vans), state: CLOCK } as unknown as SimContext, w, SIM_DT);
  let reads = 0;
  const vansWorld = (vans: V[]) => ({ with: () => (reads++, vans) });
  const touch = VAN.w + 0.35 + 0.1;
  const nose = VAN.l + 0.35 + 0.1;
  const free = VAN.w + BODY + SIDE;

  it("steps aside from the van it touches, on its own side, back along it too; one a hand off it walks on", () => {
    for (const side of [1, -1]) {
      const w = walker(side * (touch - 0.01), 1);
      expect(step(w, van())).toBe(true);
      expect(Math.sign(w.velocity.x)).toBe(side);
      expect(w.velocity.z).toBeLessThan(0);
      expect(Math.hypot(w.velocity.x, w.velocity.z)).toBeCloseTo(1.2, 6);
      // Rather more aside than back.
      expect(w.velocity.z / Math.abs(w.velocity.x)).toBeLessThan(-0.5);
      expect(w.velocity.z / Math.abs(w.velocity.x)).toBeGreaterThan(-0.7);
      expect(w.yaw).toBeCloseTo(Math.atan2(w.velocity.x, w.velocity.z), 6);
      expect(step(walker(side * (touch + 0.01), 1), van())).toBe(false);
    }
    expect(step(walker(1, nose - 0.01), van())).toBe(true);
    expect(step(walker(1, nose + 0.01), van())).toBe(false);
  });

  it("leaves alone one behind its rear, pressed against it or not: the van drives away from it (G-2325)", () => {
    for (const x of [0, 1, -1]) {
      const w = walker(x, -VAN.l - 0.01);
      expect(step(w, van())).toBe(false);
      expect(w.passerby.lane.van).toBeUndefined();
      expect(w.velocity).toEqual({ x: 9, y: 9, z: 9 });
    }
    expect(step(walker(1.2, -VAN.l + 0.01), van())).toBe(true);
  });

  it("leaves alone one no van is by: its place on its route runs on", () => {
    const w = walker(touch + 0.01, 1);
    expect(step(w, van())).toBe(false);
    expect(w.passerby.lane.rejoin).toBeNull();
    expect(w.passerby.waypoint).toEqual({ x: 1, y: 0, z: 1 });
    expect(w.velocity).toEqual({ x: 9, y: 9, z: 9 });
  });

  it("looks the vans up once a step for all walkers, and anew the next", () => {
    const world = vansWorld([van()]);
    const at = (t: number): void => void makeWayForVan({ tick: t, world, state: CLOCK } as unknown as SimContext, walker(5, 1), SIM_DT);
    reads = 0;
    at(1001);
    at(1001);
    expect(reads).toBe(1);
    at(1002);
    expect(reads).toBe(2);
  });

  it("only from a delivery van on its floor that drives on: no street car, no wreck, none a deck below", () => {
    expect(step(walker(1.4, 1), van({ route: cars }))).toBe(false);
    expect(step(walker(1.4, 1), van({ damage: 1 }))).toBe(false);
    expect(step(walker(1.4, 1), van({ damage: 0.99 }))).toBe(true);
    expect(step(walker(1.4, 1, 1.69), van())).toBe(true);
    expect(step(walker(1.4, 1, 1.71), van())).toBe(false);
  });

  it("goes on aside until the van has room to drive by, then waits there facing it", () => {
    const w = walker(1.4, 1);
    step(w, van());
    w.position = { x: free + 0.04, y: 0, z: 1 };
    expect(step(w, van())).toBe(true);
    expect(w.velocity.x).toBeGreaterThan(0);
    w.position = { x: free + 0.06, y: 0, z: 1 };
    expect(step(w, van())).toBe(true);
    expect(w.velocity).toEqual({ x: 0, y: 0, z: 0 });
    expect(w.yaw).toBeCloseTo(-Math.PI / 2, 6);
    const left = walker(-1.4, 1);
    step(left, van());
    left.position = { x: -free - 0.06, y: 0, z: 1 };
    step(left, van());
    expect(left.yaw).toBeCloseTo(Math.PI / 2, 6);
  });

  it("walks on from where it stands once the van is past it, gone, or it is itself well off it", () => {
    const at = (x: number, z: number, vans = [van()]): Walker | null => {
      const w = walker(1.4, 1);
      step(w, van());
      w.position = { x, y: 0, z };
      const waits = step(w, ...vans);
      expect(w.passerby.lane.van).toBe(waits ? 9 : undefined);
      expect(w.passerby.lane.rejoin === null).toBe(waits);
      return waits ? null : w;
    };
    expect(at(1.8, -VAN.l + 0.01)).toBeNull();
    expect(at(1.8, -VAN.l - 0.01)!.passerby.waypoint).toBeNull();
    expect(at(1.8, VAN.l + 1.99)).toBeNull();
    expect(at(1.8, VAN.l + 2.01)).not.toBeNull();
    expect(at(-VAN.w - 1.99, 0)).toBeNull();
    expect(at(-VAN.w - 2.01, 0)).not.toBeNull();
    expect(at(1.8, 1, [])).not.toBeNull();
    // Another van coming by is not the one it waits for.
    expect(at(1.8, 1, [{ ...van(), id: 11 } as V])).not.toBeNull();
  });
});

describe("a delivery van passing one at their place", () => {
  const { r, i } = KRAKOWSKIE;
  const state = (s: number, route = i, aside = 0): V["vehicle"] => ({ route, s, aside, half: VAN }) as unknown as V["vehicle"];
  /** Someone `off` m beside the line at `s`, to its right. */
  const beside = (s: number, off: number, o: Partial<Entity> = {}): Entity => {
    const p = lanePose(r, s);
    return { id: 7, position: ground(p.x + p.tz * off, p.z - p.tx * off), velocity: { x: 0, y: 0, z: 0 }, passerby: {}, ...o } as unknown as Entity;
  };
  const near = VAN.w + BODY + SEAT;

  it("drives by one a hand off its body along its own line, and not by one nearer", () => {
    for (const side of [1, -1]) {
      expect(clearsSeat(state(200), beside(203, side * (near + 0.03)), 8)).toBe(true);
      expect(clearsSeat(state(200), beside(203, side * (near - 0.03)), 8)).toBe(false);
    }
    // On its line further than it looks, and stepping aside itself.
    expect(clearsSeat(state(200), beside(214, 0), 8)).toBe(true);
    expect(clearsSeat(state(200), beside(210, 0), 8)).toBe(false);
    expect(clearsSeat(state(200, i, 0.3), beside(203, near + 0.03), 8)).toBe(false);
  });

  it("asks it for residents at their places before a delivery van alone", () => {
    const p = beside(203, near + 0.03);
    expect(clearsSeat(state(200), { ...p, passerby: undefined } as unknown as Entity, 8)).toBe(false);
    expect(clearsSeat(state(200), { ...p, passerby: { lane: {} } } as unknown as Entity, 8)).toBe(false);
    expect(clearsSeat(state(200), { ...p, velocity: { x: 0, y: 0, z: 0.1 } } as unknown as Entity, 8)).toBe(false);
    expect(clearsSeat(state(200, TRAFFIC_ROUTES.findIndex((q) => q.use === "cars")), p, 8)).toBe(false);
  });
});

describe("what a delivery van reads before it", () => {
  const { r, i } = KRAKOWSKIE;
  /** How fast it may drive at 200 m of its line with one `ahead` m before it, `off` m to its right. */
  const allowed = (ahead: number, off: number, o: Partial<Entity>): number => {
    const [p, q] = [lanePose(r, 200), lanePose(r, 200 + ahead)];
    const who = { id: 7, position: ground(q.x + q.tz * off, q.z - q.tx * off), body: { radius: 0.35, height: 1.7 }, velocity: { x: 0, y: 0, z: 0 }, ...o } as unknown as Entity;
    const v = { id: 9, position: ground(p.x, p.z), yaw: p.yaw, vehicle: { route: i, s: 200, v: 0, aside: 0, blocked: 0, half: VAN, damage: 0 } } as unknown as Vehicle;
    const world = new World<Entity>();
    world.add(who);
    return lookAhead({ world } as unknown as SimContext, v, new Map([[v.id, v]]), p).allowed;
  };
  const seat = { passerby: {} } as unknown as Partial<Entity>;
  const by = VAN.w + BODY + SEAT + 0.03;

  it("is a crawl by one at their place beside its line, a stand before one on it, and before a walker or the player as near as that", () => {
    expect(allowed(4, by, seat)).toBeCloseTo(2, 6);
    expect(allowed(VAN.l + BODY + 1, 0, seat)).toBe(0);
    expect(allowed(VAN.l + BODY + 1, by, { passerby: { lane: {} } } as unknown as Partial<Entity>)).toBe(0);
    expect(allowed(VAN.l + BODY + 1, by, { player: {} } as unknown as Partial<Entity>)).toBe(0);
  });

  it("is nobody behind its rear face, a walker or the player pressed against it, and anyone beside it still (G-2325)", () => {
    for (const who of [{ passerby: { lane: {} } }, { player: {} }] as unknown as Partial<Entity>[]) {
      for (const off of [0, by]) expect(allowed(-VAN.l - 0.01, off, who)).toBe(Infinity);
      expect(allowed(-VAN.l + 0.01, by, who)).toBe(0);
    }
  });

  it("is nobody past how far it looks, 4 m before its nose as it stands", () => {
    const who = { passerby: { lane: {} } } as unknown as Partial<Entity>;
    expect(allowed(VAN.l + 4.05, 0, who)).toBe(Infinity);
    expect(allowed(VAN.l + 3.95, 0, who)).toBeLessThan(Infinity);
  });
});

describe("the places residents stand and sit at", () => {
  it("the one by Olejna's corner stands at its wall still", () => {
    expect(ACTIVITY_SPOTS.filter((s) => Math.hypot(s.at.x - 530.4, s.at.z + 50.9) < 0.8)).toHaveLength(1);
  });

  it("none lies on a delivery van's line, nor in its room to drive by", () => {
    const spots = [...CROWD_SPOTS.filter((s) => !s.indoor), ...ACTIVITY_SPOTS].map((s) => s.at);
    const on = lanes.flatMap(({ r }) => {
      const out: string[] = [];
      for (let s = 0; s <= r.length; s += 0.5) {
        const p = lanePose(r, s);
        for (const q of spots) {
          const [dx, dz] = [q.x - p.x, q.z - p.z];
          if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
          if (Math.abs(dx * p.tx + dz * p.tz) < VAN.l + BODY + SEAT && Math.abs(dx * p.tz - dz * p.tx) < VAN.w + BODY + SEAT) out.push(`${r.id}: ${q.x}, ${q.z}`);
        }
      }
      return [...new Set(out)];
    });
    expect(lanes).toHaveLength(20);
    expect(spots.length).toBeGreaterThan(400);
    expect(on).toEqual([]);
  });

  it("the pairs before the three gardens still talk to each other there, clear of walls and furniture", () => {
    for (const [id, x] of [["krakowskie-2-0:seat-5", 333.25], ["stare-miasto-0-1:seat-3", 607.42], ["stare-miasto-0-1:seat-4", 577.91]] as const) {
      const [a, b, ...more] = CROWD_SPOTS.filter((s) => s.group === id);
      expect(more).toEqual([]);
      expect(a!.at.x).toBe(x);
      const d = Math.hypot(b!.at.x - a!.at.x, b!.at.z - a!.at.z);
      expect(d).toBeCloseTo(0.9, 1);
      expect(Math.sin(a!.yaw) * (b!.at.x - a!.at.x) + Math.cos(a!.yaw) * (b!.at.z - a!.at.z)).toBeCloseTo(d, 6);
      expect(Math.sin(b!.yaw) * (a!.at.x - b!.at.x) + Math.cos(b!.yaw) * (a!.at.z - b!.at.z)).toBeCloseTo(d, 6);
      for (const s of [a!, b!]) {
        expect(s.does).toEqual(["talk"]);
        expect(s.at.y).toBeCloseTo(groundY(s.at.x, s.at.z), 1);
        expect(inBuilding(s.at.x, s.at.z)).toBe(false);
        expect(nearestWall(s.at.x, s.at.z).d).toBeGreaterThan(0.5);
        expect(bodyClearance(s.at.x, s.at.z)).toBeGreaterThan(0.39);
      }
    }
  });
});

describe("a delivery van down the street among its people", () => {
  /** The street at 8:00, the van alone on it at `from`, driven to `to`, the player out of its way behind it: its longest stand (s), whom it ran into, its pace along the way and how far aside a walker stepped for another. */
  const drive = (seed: number, from: number, to: number, street = KRAKOWSKIE): { longest: number; hit: number; paces: [number, number][]; avoid: number; seconds: number } => {
    const start = Simulation.create({ seed, crowd: "off", traffic: "off" });
    start.enqueue({ type: "wait", minutes: (hm(8) - Math.floor((start.clock.seconds % 86400) / 60) + 1440) % 1440 });
    start.step();
    const sim = Simulation.fromSnapshot(start.snapshot(null, "t", "") as SaveSnapshot, undefined, "high", "high");
    const { r, i } = street;
    const behind = (s: number) => {
      const p = lanePose(r, Math.max(0, s - 14));
      teleportPlayer(sim, ground(p.x, p.z), p.yaw);
    };
    behind(from);
    const cars = () => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
    let car: V | undefined;
    for (let k = 0; k < 20 / SIM_DT && !car; k++) {
      sim.step();
      car = cars().find((v) => !v.vehicle.patrol);
    }
    if (!car) throw new Error("no vehicle to drive");
    const p = lanePose(r, from);
    // Index 0 and a guest: the lane's own vehicle by the hour's count, with no timetable to jump back onto.
    Object.assign(car.vehicle, { route: i, index: 0, s: from, v: 3, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, guest: true, driver: CIVIL, bend: null, half: VAN });
    car.position = car.prevPosition = ground(p.x, p.z);
    car.yaw = car.prevYaw = p.yaw;
    let [run, longest, hit, avoid] = [0, 0, 0, 0];
    const paces: [number, number][] = [];
    for (let k = 0; k < ((to - from) / 2 + 40) / SIM_DT && car.vehicle.s < to; k++) {
      if (k % 30 === 0) behind(car.vehicle.s);
      sim.step();
      for (const v of cars()) if (v !== car) sim.world.remove(v);
      paces.push([car.vehicle.s, car.vehicle.v]);
      run = car.vehicle.v < 0.02 ? run + 1 : 0;
      longest = Math.max(longest, run * SIM_DT);
      const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      for (const b of sim.world.with("body")) {
        avoid = Math.max(avoid, Math.abs(b.passerby?.lane?.avoid ?? 0));
        const [dx, dz] = [b.position.x - car.position.x, b.position.z - car.position.z];
        if (!b.player && car.vehicle.v > 0.3 && Math.abs(dx * tx + dz * tz) < VAN.l + 0.3 && Math.abs(dx * tz - dz * tx) < VAN.w + 0.3) hit++;
      }
    }
    return { longest, hit, paces, avoid, seconds: paces.length * SIM_DT };
  };

  it("goes on once the walker it stands for is out of its way (Krakowskie, before the clinic), and runs into nobody", () => {
    const { longest, hit, avoid } = drive(1, 60, 105);
    expect(longest).toBeLessThan(20);
    // The others walk as ever, aside of each other.
    expect(avoid).toBeGreaterThan(0.1);
    expect(hit).toBe(0);
  });

  it("drives away from those who walk into its rear (Grodzka): it crept 10 m in a minute and a half before them (G-2325)", () => {
    const { seconds, hit } = drive(42, 60, 72, lanes.find(({ r }) => r.street === "Grodzka")!);
    expect(seconds).toBeLessThan(30);
    expect(hit).toBe(0);
  });

  it("drives by the two on the bench of Plac Litewski's bend, at a crawl", () => {
    const { longest, hit, paces } = drive(5, 300, 325);
    expect(longest).toBeLessThan(20);
    expect(hit).toBe(0);
    const by = paces.filter(([s]) => s > 316 && s < 319).map(([, v]) => v);
    expect(Math.max(...by)).toBeLessThan(2.05);
    expect(Math.max(...by)).toBeGreaterThan(1.5);
  });
});

it("reads the bigger van", () => expect(VAN).toEqual({ w: VEHICLE_SIZE.delivery.width / 2, l: VEHICLE_SIZE.delivery.length / 2 }));
