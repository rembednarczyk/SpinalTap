import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { ownEnd } from "../src/content/traffic-lane";
import { parkedProp } from "../src/content/parked-cars";
import type { Entity } from "../src/world/components";
import { driveHeightAt } from "../src/world/drive-surface";
import { propEntity } from "../src/world/factory";
import { type Obstacle, foldNear, poseOn, progressOn, pursue } from "../src/world/police-driver";
import { laneRoute, lanePath } from "../src/world/police-lanes";
import { embody } from "../src/systems/police-unit-body";
import { stepStage } from "../src/systems/police-stages";
import { turnShort } from "../src/world/police-turn";
import { lanePose } from "../src/world/traffic";
import { attitude } from "../src/world/vehicle/frame";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { driveCar } from "../src/world/vehicle/step";
import { hitsOf } from "./crash-pace-scene";
import { teleportPlayer } from "./helpers";
import { FLAT, carOn } from "./police-corner-scene";
import { carOf, ctxOf, hunted, tenOClock, unitOf } from "./police-crew-scene";
import { SEDAN, unitOf as sent } from "./police-way-scene";

/*
 * Somebody standing where a unit's way turns back at a point (G-2202): its nose swept into her as it turned on the spot, or it stood
 * against her for as long as she did. It turns back sooner, where its car swings clear.
 */

/** North from (4000, 4000), off the map, 40 m at 12 m/s; back down a lane `apart` m to the right of it from 6 m short of its end, `out` m of it, at 9. */
const back = ({ apart = 3, out = 34 } = {}) => {
  const points = [...Array.from({ length: 41 }, (_, k): [number, number] => [0, k]), ...Array.from({ length: out + 1 }, (_, k): [number, number] => [apart, 34 - k])].map(([x, z]): [number, number] => [4000 + x, 4000 + z]);
  return lanePath(points, points.map((_, k) => (k <= 40 ? 12 : 9)), 7);
};
const PATH = back();
/** Her standing at (x, z) from the lane's start. */
const her = (x: number, z: number, o: Partial<Obstacle> = {}): Obstacle => ({ x: 4000 + x, z: 4000 + z, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true, ...o });
/** How far along the lane it turns back, `s` m along it at `v` m/s; null where its way is left as it is. */
const turned = (o: readonly Obstacle[], { s = 29, v = 0, path = PATH, parked = [] as Obstacle[], clear = (_x: number, _z: number, _room: number): boolean => true } = {}): number | null => {
  const to = turnShort(carOn(path, s, v), path, s, o, () => parked, clear);
  return to === path ? null : foldNear(to, s, 40);
};

describe("somebody standing where a unit's way turns back at a point (G-2202)", () => {
  it("nearer than 0.5 m to its car's swing it turns back sooner, half a metre each, and back into its lane 8 m on", () => {
    expect([her(0, 43.4), her(0, 43.3), her(0, 42), her(1, 40)].map((o) => turned([o]))).toEqual([null, 39.5, 38.5, 36.5]);
    const to = turnShort(carOn(PATH, 29, 0), PATH, 29, [her(0, 43.3)], () => [], () => true);
    // Out of the lane from 39.5 m, straight in the other 8 m on from the place beside it, half a metre down the line between the two.
    const lane = to.points.filter(([x, z]) => Math.abs(x - 4003) < 1e-6 && z > 4028).map(([, z]) => z - 4000);
    expect(Math.max(...lane)).toBeCloseTo(34 - (8.5 - Math.hypot(3, 6)), 6);
    expect(to.points.slice(0, 40)).toEqual(PATH.points.slice(0, 40));
    expect(to.points.slice(-31)).toEqual(PATH.points.slice(-31));
    // At the lane's speed out to where it turns, from there at the other's.
    expect([to.cost, to.speeds.length, to.speeds.lastIndexOf(12), to.speeds.indexOf(9)]).toEqual([7, to.points.length, 39, 40]);
  });

  it("only for one standing there for good, not one walking by or a car that waits", () => {
    expect([{ vx: 0.28 }, { vx: 0.32 }, { pass: false }].map((o) => turned([her(0, 42, o)]))).toEqual([38.5, null, null]);
  });

  it("for one on its way there too, up to 8 m from the point: on its way in short of her, on its way out where the way across is clear of her", () => {
    // 1.82 m it keeps from her middle, along its way in and out.
    expect([turned([her(0, 34)]), turned([her(0, 30)], { s: 20 })]).toEqual([30.5, null]);
    // Beside her at 1.8 m its way in is read from 8 m short of the point, not from where it is: 8.5 m short she is not by its turn yet.
    expect([32, 31.5].map((z) => turned([her(-1.8, z)], { s: 28.1 }))).toEqual([29, null]);
    // 6.7 m across to the other lane from the point, then 8 m from it 1.3 m on down that.
    expect([31.2, 30.5].map((z) => turned([her(4, z)]) !== null)).toEqual([true, false]);
    // 1.82 m beside its way in: 1.8 m off it she is in its way, 1.9 m not.
    expect([1.8, 1.9].map((x) => turned([her(-x, 35)]) !== null)).toEqual([true, false]);
  });

  it("as it comes within 12 m and its braking way of the point, and where it can stop no more too, backing up to it (G-2235)", () => {
    const at = (s: number, v = 0): number | null => turned([her(0, 43.3)], { s, v });
    expect([at(27.9), at(28.1), at(39.4), at(39.6)]).toEqual([null, 39.5, 39.5, 39.5]);
    // 11.2 m to stop from 8 m/s.
    expect([at(16.7, 8), at(16.9, 8), at(28.2, 8), at(28.4, 8)]).toEqual([null, 39.5, 39.5, 39.5]);
  });

  it("where its car swings clear of what the map has, a hand's breadth off it, and of the cars parked there, and so its way across", () => {
    const swing = (room: number) => (x: number, z: number, r: number): boolean => r < 2 || z < 4035 || r < room;
    expect([2.65, 2.67].map((room) => turned([her(0, 43.3)], { clear: swing(room) }))).toEqual([34.5, 39.5]);
    // The way across asks for a lane's room, 1.2 m.
    const lane = (room: number) => (x: number, _z: number, r: number): boolean => r > 2 || x < 4001 || r < room;
    expect([1.19, 1.21].map((room) => turned([her(0, 43.3)], { clear: lane(room) }))).toEqual([null, 39.5]);
    const parked = (x: number): Obstacle => ({ x: 4000 - x, z: 4039.5, vx: 0, vz: 0, w: 0.9, l: 2.2, yaw: 0, beside: 0.05 });
    expect([3.5, 3.6].map((x) => turned([her(0, 43.3)], { parked: [parked(x)] }) === 39.5)).toEqual([false, true]);
  });

  it("the same on a lane that runs east, and with a second one standing behind it", () => {
    const flip = ([x, z]: readonly [number, number]): [number, number] => [z, x];
    const east = lanePath(PATH.points.map(flip), [...PATH.speeds], PATH.cost);
    const to = turnShort(carOn(east, 29, 0), east, 29, [her(43.3, 0)], () => [], () => true);
    const north = turnShort(carOn(PATH, 29, 0), PATH, 29, [her(0, 43.3)], () => [], () => true);
    expect(to.points.length).toBe(north.points.length);
    north.points.forEach((p, k) => expect(Math.hypot(to.points[k]![0] - p[1], to.points[k]![1] - p[0])).toBeLessThan(1e-6));
    expect(turned([her(0, 43.3), her(0, 20)])).toBe(39.5);
  });

  it("not across by a second one standing in the other lane: sooner still", () => {
    expect([her(6, 32), her(3, 32)].map((o) => turned([her(0, 43.3), o]))).toEqual([39.5, 30]);
  });

  it("only into a lane beside its own, with 8 m of its way left there", () => {
    expect([3.5, 3.7].map((apart) => turned([her(0, 34)], { path: back({ apart }), s: 28.5 }))).toEqual([30.5, null]);
    // From 39.5 m it is in the other lane 1.8 m down it.
    expect([1, 2].map((out) => turned([her(0, 43.3)], { path: back({ out }) }))).toEqual([null, 39.5]);
  });

  it("on a call its car keeps clear of the cars parked there as it turns back sooner, and so its way across", () => {
    const at = (x: number | null): number | null => {
      const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
      teleportPlayer(sim, ground(4000, 4043.3, 0.05), Math.PI);
      const ctx = ctxOf(sim);
      if (x !== null) {
        const y = driveHeightAt(ctx.streamer.ground, 4000 - x, 4039.5);
        sim.world.add(propEntity(990_000, parkedProp({ chunk: "test", x: 4000 - x, y, z: 4039.5, yaw: 0, model: "sedan", tint: 0 }, y, true), "test"));
      }
      const u = sent(0, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", 29, PATH);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(PATH, 29, 0);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      return u.path === PATH ? null : foldNear(u.path, 29, 40);
    };
    expect([at(null), at(3.8), at(3.4)]).toEqual([39.5, 39.5, 36]);
  });

  /** A call round a lane's end, `who` standing `d` m off the point at `deg`: when the unit is there (s, -1 never in 34 s), how far it pushed them (m) and its hits. */
  const drive = (route: number, x: number, z: number, deg: number, d: number, who: "her" | "walker" | "wreck", seed = 2101) => {
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "off");
    const far = lanePose(lane, ownEnd(lane) - 25, 8);
    teleportPlayer(sim, ground(far.x, far.z, 0.05), 0);
    for (let i = 0; i < 180; i++) sim.step();
    const hits = hitsOf(sim);
    const at = lanePose(lane, 20, 6);
    sim.session.police.calls.push({ at: { x: at.x, y: 0, z: at.z }, kind: "secure", seconds: 60 });
    const spot = ground(x + d * Math.sin((deg * Math.PI) / 180), z + d * Math.cos((deg * Math.PI) / 180), 0.05);
    let them = sim.world.with("player").first as Entity;
    const common = { position: { ...spot }, prevPosition: { ...spot }, yaw: 1, prevYaw: 1, pitch: 0, velocity: { x: 0, y: 0, z: 0 } };
    if (who === "walker") them = sim.world.add({ ...common, id: 9_990_002, body: { radius: 0.3, height: 1.7 }, health: { current: 100, max: 100 }, faction: "civilians" } as Entity);
    if (who === "wreck")
      them = sim.world.add({ ...common, id: nextCarId(sim.world), view: { kind: "vehicle", model: "sedan", tint: 0 }, vehicle: { route: 0, index: 0, guest: false, half: SEDAN, s: 0, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 1 } } as Entity);
    let [there, id] = [-1, -1];
    let near = false;
    for (let i = 0; i < 34 * 60 && there < 0; i++) {
      const c = carOf(sim)?.position;
      near ||= !!c && Math.hypot(c.x - x, c.z - z) < 14;
      // She stands there on her own feet from when it comes near, to be pushed; looking that way till then.
      if (who !== "her") teleportPlayer(sim, ground(far.x, far.z, 0.05), c ? Math.atan2(c.x - far.x, c.z - far.z) : 0);
      else if (!near) teleportPlayer(sim, spot, c ? Math.atan2(c.x - x, c.z - z) : 0);
      sim.step();
      const u = unitOf(sim);
      if (u) id = u.id;
      if (u && u.stage !== "respond") there = i / 60;
    }
    return { there, pushed: Math.hypot(them.position.x - spot.x, them.position.z - spot.z), hits: hits.filter((h) => h.vehicleId === id || h.other === id).length, health: them.health?.current ?? 100 };
  };

  // On Kapucyńska its lane bends by the point: the way across from there leaves it by less than a turn back, driven round wide into her.
  // The seed puts its patrol on the lane 30 m before the point, as 2101 did till the lane went on into Narutowicza (G-2288).
  it.each([
    { on: "Plac Zamkowy", route: 60, x: 735.3, z: 285.9, deg: 72, d: 2, who: "her" },
    { on: "Kapucyńska", route: 9, x: 164, z: -211.1, deg: 0, d: 3, who: "her", seed: 2173 },
    { on: "Szewska", route: 105, x: 428.4, z: 199.2, deg: 144, d: 2, who: "her" },
    { on: "Szewska", route: 105, x: 428.4, z: 199.2, deg: 324, d: 4, who: "her" },
    { on: "Szewska", route: 105, x: 428.4, z: 199.2, deg: 0, d: 2, who: "walker" },
    { on: "Szewska", route: 105, x: 428.4, z: 199.2, deg: 144, d: 3, who: "wreck" },
  ] as const)("on $on it gets to its call by $who standing $d m off its point at $deg degrees, touching nobody", ({ route, x, z, deg, d, who, ...more }) => {
    const out = drive(route, x, z, deg, d, who, "seed" in more ? more.seed : undefined);
    expect(out.there).toBeGreaterThan(0);
    expect(out).toMatchObject({ hits: 0, health: 100 });
    expect(out.pushed).toBeLessThan(0.05);
  });
});

/** North from (0, 0) off the map 60 m, round to the right in an arc of `r` m by `deg` and on straight 60 m, a point each 0.25 m of the arc. */
const round = (r: number, deg = 180) => {
  const at = (a: number): [number, number] => [4000 + r - r * Math.cos(a), 4060 + r * Math.sin(a)];
  const end = (deg * Math.PI) / 180;
  const n = Math.ceil((end * r) / 0.25);
  const [x, z] = at(end);
  const points = [...Array.from({ length: 60 }, (_, k): [number, number] => [4000, 4000 + k]), ...Array.from({ length: n + 1 }, (_, k) => at((end * k) / n)), ...Array.from({ length: 60 }, (_, k): [number, number] => [x + (k + 1) * Math.sin(end), z + (k + 1) * Math.cos(end)])];
  return lanePath(points, points.map(() => 12));
};

describe("a lane that turns round in an arc tighter than a unit's car turns (G-2203)", () => {
  const all = (): boolean => true;
  /** Where a car `s` m along an arc of 1.55 m turns back at a point now; null with its way left as it is. */
  const top = (path = round(1.55), s = 54, clear: (x: number, z: number, room: number) => boolean = all): { s: number; x: number; z: number } | null => {
    const to = turnShort(carOn(path, s, 0), path, s, [], () => [], clear);
    if (to === path) return null;
    const at = foldNear(to, s, 40)!;
    const p = poseOn(to, at);
    return { s: at, x: p.x - 4000, z: p.z - 4000 };
  };

  it("it drives straight to the arc's top, turns there on the spot and drives on in the lane back from 5 m past it", () => {
    expect(top()).toMatchObject({ x: expect.closeTo(1.55, 0), z: expect.closeTo(61.5, 0) });
    const path = round(1.55);
    const to = turnShort(carOn(path, 54, 0), path, 54, [], () => [], all);
    // Its way again as it was from 4 m short of the top and from 5 m past it.
    expect(to.points.slice(0, 59)).toEqual(path.points.slice(0, 59));
    expect(to.points.slice(-57)).toEqual(path.points.slice(-57));
    expect(to.points[59]![1]).toBeCloseTo(4058.4, 0);
    // Once made it is no arc any more.
    expect(turnShort(carOn(to, 55, 0), to, 55, [], () => [], all)).toBe(to);
  });

  it("only one of a lane's end: 120 degrees within 4 m, not a wider one, nor a corner, nor one its top turns by less", () => {
    expect([1.8, 2].map((r) => top(round(r)) !== null)).toEqual([true, false]);
    expect([110, 135, 150].map((deg) => top(round(1.2, deg)) !== null)).toEqual([false, false, true]);
    // 115 degrees within 4 m, by its top 127; at 1.8 m 127 within 4.
    expect([1.8, 2].map((r) => top(round(r, 270), 60) !== null)).toEqual([true, false]);
  });

  it("with 5 m of its way left past the arc's top", () => {
    const path = round(1.55);
    const cut = (n: number) => lanePath(path.points.slice(0, n), path.points.slice(0, n).map(() => 12));
    // The top is 62.4 m along.
    expect([83, 84].map((n) => [Math.round(cut(n).length * 10) / 10, top(cut(n)) !== null])).toEqual([[66.9, false], [67.9, true]]);
  });

  /** Its way as a car drives it, read each 0.1 m: how often it changes, and how much shorter it is at the end (m). */
  const driven = (way: ReturnType<typeof lanePath>): { times: number; shorter: number } => {
    let [path, times] = [way, 0];
    for (let s = 0; s < path.length - 1; s += 0.1) {
      const to = turnShort(carOn(path, s, 0), path, s, [], () => [], all);
      if (to !== path) [path, times] = [to, times + 1];
    }
    return { times, shorter: way.length - path.length };
  };

  // The top of a wider arc turns it by less than a point it turns back at: its way was cut short there again and again, and on Bajkowskiego
  // it turned back in the middle of the street, 13 m short of its end, the second car of a squad behind it.
  it.each([
    { on: "an arc of 1.55 m", way: () => round(1.55), times: 1 },
    { on: "one of 135 degrees", way: () => round(1.2, 135), times: 0 },
    // Out of the street's far end and round its near one, (459, -154) and (442, -22).
    { on: "both ends of Bajkowskiego", way: () => laneRoute({ route: 32, s: 196 }, { route: 32, s: 176 })!, times: 0 },
  ])("its way changes once at most as it comes there: $on", ({ way, times }) => {
    const out = driven(way());
    expect(out.times).toBe(times);
    expect(out.shorter).toBeLessThan(1.5);
  });

  it("with all of it within 12 m, till 4 m short of its top, where its car swings clear there", () => {
    // The top is 62.4 m along, the last of the arc it is read by 63.7.
    expect([51.5, 52, 58.2, 58.7].map((s) => top(round(1.55), s) !== null)).toEqual([false, true, true, false]);
    const wall = (room: number) => (_x: number, z: number, r: number): boolean => z < 4061 || r < room;
    expect([2.65, 2.67].map((room) => top(round(1.55), 54, wall(room)) !== null)).toEqual([false, true]);
  });

  it("where it swings clear only beside the top, it turns as near to that as it does, a metre off it at most (G-2291)", () => {
    // Driving to its right over the top, its way in to the left of it and its way out to the right: a post off to one side or the other.
    const from = (x: number) => (px: number, _z: number, r: number): boolean => r < 2 || px > 4000 + x;
    const till = (x: number) => (px: number, _z: number, r: number): boolean => r < 2 || px < 4000 + x;
    const at = (clear: (x: number, z: number, r: number) => boolean): number | null => top(round(1.55), 54, clear)?.x ?? null;
    const x = at(all)!;
    // By 0.25 m along the arc, which runs across there: the first such place, on either side.
    expect([0.01, 0.2, 0.3, 0.7, 0.93].map((d) => at(from(x + d))! - x)).toEqual([0.25, 0.25, 0.49, 0.73, 0.94].map((d) => expect.closeTo(d, 2)));
    expect([0.01, 0.2, 0.3, 0.7, 0.91].map((d) => x - at(till(x - d))!)).toEqual([0.25, 0.25, 0.49, 0.71, 0.92].map((d) => expect.closeTo(d, 2)));
    // On both sides of it as near: short of it.
    expect(x - at((px, z, r) => from(x + 0.2)(px, z, r) || till(x - 0.2)(px, z, r))!).toBeCloseTo(0.25, 2);
    // Farther than a metre along it drives the arc round, as ever.
    expect([at(from(x + 0.96)), at(till(x - 0.94))]).toEqual([null, null]);
  });

  it("round it its car runs no more than half a metre wide of the lanes, where driving it round it ran 1.5 m", () => {
    const wide = (turns: boolean): number => {
      let path = round(1.55);
      const car = carOn(path, 40, 6);
      let [along, most] = [40, 0];
      for (let i = 0; i < 40 * 60 && along < path.length - 40; i++) {
        along = progressOn(path, car.pos.x, car.pos.z, along, undefined, undefined, attitude(car.q).yaw);
        if (turns) path = turnShort(car, path, along, [], () => [], all);
        driveCar(car, pursue(car, path, along, 11, Infinity, 0, undefined, true), FLAT, 1 / 60);
        most = Math.max(most, 4000 - car.pos.x, car.pos.x - 4003.1);
      }
      expect(along).toBeGreaterThanOrEqual(path.length - 40);
      return most;
    };
    expect(wide(false)).toBeGreaterThan(1.4);
    expect(wide(true)).toBeLessThan(0.5);
  });

  it("on a call, not on Tessen's hunt: Kapucyńska's far end is a point it turns at on a call alone", () => {
    const path = laneRoute({ route: 9, s: 95 }, { route: 9, s: 145 })!;
    const kept = (hunt: boolean): boolean => {
      const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
      if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
      const ctx = ctxOf(sim);
      const u = sent(0, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", 14, path);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(path, 14, 4);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      return u.path === path;
    };
    expect([kept(false), kept(true)]).toEqual([false, true]);
  });
});
