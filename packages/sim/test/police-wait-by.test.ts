import { VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, ground } from "../src";
import { parkedProp } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { goBy } from "../src/world/police-beside";
import { driveHeightAt } from "../src/world/drive-surface";
import { propEntity } from "../src/world/factory";
import { type Obstacle, foldNear, offWay, poseOn } from "../src/world/police-driver";
import { type LanePath, laneRoute, lanePath } from "../src/world/police-lanes";
import { embody } from "../src/systems/police-unit-body";
import { stepStage } from "../src/systems/police-stages";
import { overIsClear } from "../src/world/police-solids";
import { lanePose } from "../src/world/traffic";
import { carOn } from "./police-corner-scene";
import { ctxOf, hunted } from "./police-crew-scene";
import { HALF_W, SEDAN, driveWay, morningOnGrafa, unitOf, vehicleOn, way } from "./police-way-scene";

/*
 * A unit on a call and one of the traffic waiting beside its way (G-2203): where Słowikowskiego turns back into Szkolna one stood at the lane's
 * end till the unit drove off, 0.36 m beside the unit's way, and the unit for that one, 4 cm short of the 0.4 m it keeps: both for good.
 */

/** North 60 m from (4000, 4000), off the map: nothing stands there but what the case puts. */
const NORTH = lanePath(Array.from({ length: 61 }, (_, k): [number, number] => [4000, 4000 + k]), Array(61).fill(12));
/** A sedan facing it `at` m along that way, its side `room` m off the unit's on its line; to its left, or its `right`. */
const waiting = (room: number, at = 30, right = false): Obstacle => ({ x: 4000 + (right ? 1 : -1) * (HALF_W + SEDAN.w + room), z: 4000 + at, vx: 0, vz: 0, ...SEDAN, yaw: Math.PI });
const by = (near: readonly Obstacle[], { s = 24, v = 2, over = 0, parked = [] as Obstacle[] } = {}) => goBy(carOn(NORTH, s, v), NORTH, s, over, near, parked);

describe("one waiting beside a unit's way (G-2203)", () => {
  it.each([
    { room: 0.36, over: 0 },
    { room: 0.26, over: 0 },
    { room: 0.24, over: 0.1 },
    { room: -0.04, over: 0.3 },
    // 0.25 m nowhere up to 0.3 m aside: 0.18 m there.
    { room: -0.12, over: 0.3 },
  ])("$room m beside it on its line it goes by $over m over, slowly", ({ room, over }) => {
    const left = by([waiting(room)]);
    const right = by([waiting(room, 30, true)]);
    expect([left.over, right.over]).toEqual([expect.closeTo(over, 6), expect.closeTo(-over, 6)]);
    expect([left.near, right.near]).toEqual([[], []]);
    expect(left.most).toBeLessThan(3);
  });

  it("as ever past one 0.4 m off or driving, and short of one in its way or nearer, or one it may go round", () => {
    const asEver = (o: Obstacle): boolean => {
      const near = [o];
      const b = by(near);
      return b.over === 0 && b.most === Infinity && b.near === near;
    };
    expect([waiting(0.42), waiting(-0.15), waiting(-1.5), { ...waiting(0.3), vz: -1.1 }, { ...waiting(0.3), pass: true }, { ...waiting(0.42), vx: 0.1 }].map(asEver)).toEqual(Array(6).fill(true));
    expect(asEver({ ...waiting(0.3), vz: -0.9 })).toBe(false);
  });

  it("not into a parked one on its other side, nor off the place it keeps for the rest where that does", () => {
    // Over to its right by 0.1 m only: 0.2 m from the one waiting then.
    const parked = { ...waiting(0.2, 30, true), beside: 0.05 };
    expect(by([waiting(0.1)], { parked: [parked] })).toMatchObject({ over: expect.closeTo(0.1, 6) });
    expect(by([waiting(0.3)], { over: 0.2 })).toMatchObject({ over: 0.2, most: Infinity });
    // Over to its left for a post it would touch the one waiting there: as little to that side as does.
    expect(by([waiting(0.36)], { over: -0.3 })).toMatchObject({ over: expect.closeTo(-0.1, 6) });
  });

  it("slows down for it to 2 m/s by 2.5 m short of it, and drives so till its tail is past it", () => {
    const most = (s: number, v: number): number => by([waiting(0.3)], { s, v }).most;
    expect([most(15, 10) > 5, most(23.5, 2), most(29, 2), most(33, 2)]).toEqual([true, 2, 2, 2]);
    expect(most(36.5, 2)).toBe(Infinity);
    // 4 m/s² down to a stop 2.5 m short of where its nose would be beside it.
    expect(most(15, 10)).toBeCloseTo(5.8, 1);
  });

  it("the map's solids their room too: at Słowikowskiego's lamp it goes 0.1 m over to its left between the lamp and the one waiting", () => {
    const lane = TRAFFIC_ROUTES[82]!;
    const path = laneRoute({ route: 82, s: 200 }, { route: 82, s: 25 })!;
    const fold = foldNear(path, 0, path.length)!;
    const p = lanePose(lane, lane.length);
    const taxi = { x: p.x, z: p.z, vx: 0, vz: 0, w: 0.91, l: 2.3, yaw: p.yaw };
    const at = (d: number, over: number) => goBy(carOn(path, fold + d, 1), path, fold + d, over, [taxi], []);
    expect(at(5, -0.3)).toMatchObject({ over: expect.closeTo(-0.1, 6), most: 2 });
    expect([overIsClear(path, fold + 8, 2, 0), overIsClear(path, fold + 8, 2, -0.1), overIsClear(path, fold + 4, 2, 0)]).toEqual([false, true, true]);
    expect(poseOn(path, fold).x).toBeCloseTo(874.9, 1);
    // One waiting by the lamp on the other side, it reads the lamp there from 5 m short of it: not 0.2 m over into it.
    const by = poseOn(path, fold + 8);
    const off = HALF_W + SEDAN.w + 0.1;
    const across: Obstacle = { x: by.x - by.tz * off, z: by.z + by.tx * off, vx: 0, vz: 0, ...SEDAN, yaw: Math.atan2(by.tx, by.tz) };
    expect(goBy(carOn(path, fold + 3, 1), path, fold + 3, 0, [across], [])).toMatchObject({ over: 0, most: Infinity });
  });

  it("the rest hold it as ever: one farther on driving, somebody on foot, and a parked one farther on its way", () => {
    const her: Obstacle = { x: 4000, z: 4036, vx: 0, vz: 0, w: 0.3, l: 0.3, pass: true };
    const driving: Obstacle = { ...waiting(-HALF_W - SEDAN.w, 38), vz: 3, yaw: 0 };
    const wreck = { ...waiting(0.3, 33, true), pass: true };
    for (const o of [her, driving, wreck]) expect(by([o, waiting(0.3)])).toEqual({ over: 0, most: 2, near: [o] });
    // On the place it keeps it goes by the one waiting, up to the parked one: `gapAhead` stops it short of that.
    expect(by([waiting(0.3)], { parked: [{ ...waiting(-1, 34), beside: 0.05 }] })).toMatchObject({ over: 0, near: [] });
  });

  /** Its controls `s` m along `path` at `v` m/s after a step of its call, `put` there what `put` puts. */
  const stepped = (path: LanePath, s: number, v: number, put: (sim: Simulation) => void, side = 0, yaw = 0) => {
    const sim = morningOnGrafa();
    put(sim);
    const ctx = ctxOf(sim);
    const u = unitOf(0, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", s, path);
    const body = embody(ctx, u, 0);
    const { pos, q, vel } = carOn(path, s, v, side, yaw);
    Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
    stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
    return u.input;
  };
  /** One waiting 5 m on along Grafa's lane, `room` m beside the unit's line. */
  const besideGrafa = (sim: Simulation, room: number) => vehicleOn(sim, 190, { at: 27, lat: -(HALF_W + SEDAN.w + room), yaw: Math.PI });
  /** A sedan of the map parked beside `path`, `at` m along it, `edge` m between its side and the way's line: right of it, left with `edge` < 0. */
  const park = (sim: Simulation, path: LanePath, at: number, edge: number): void => {
    const p = offWay(path, at, Math.sign(edge) * (Math.abs(edge) + VEHICLE_SIZE.sedan.width / 2));
    const y = driveHeightAt(ctxOf(sim).streamer.ground, p.x, p.z);
    sim.world.add(propEntity(990_000, parkedProp({ chunk: "test", x: p.x, y, z: p.z, yaw: Math.atan2(p.tx, p.tz), model: "sedan", tint: 0 }, y, true), "test"));
  };

  it("on a call it steps so, slowly, and stops short of one on its way; on Tessen's hunt it stops short of the one beside it too", () => {
    const step = (room: number, v: number, hunt = false) =>
      stepped(way(190), 20, v, (sim) => {
        besideGrafa(sim, room);
        if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
      });
    expect([step(0.3, 1.5), step(0.3, 1.5, true), step(-1.5, 1.5)].map((i) => i.throttle > 0)).toEqual([true, false, false]);
    expect([step(0.3, 5), step(0.6, 5)].map((i) => i.brake > 0)).toEqual([true, false]);
  });

  it("going by it, it stops short of somebody on foot behind it on its way, and of one driving on there", () => {
    const on = (put?: (sim: Simulation) => void) => stepped(way(190), 20, 1.5, (sim) => {
      besideGrafa(sim, 0.3);
      put?.(sim);
    });
    const walker = (sim: Simulation): void => {
      const p = poseOn(way(190), 25.2);
      const g = ground(p.x, p.z, 0.05);
      sim.world.add({ id: 9_990_002, position: { ...g }, prevPosition: { ...g }, yaw: 1, prevYaw: 1, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.3, height: 1.7 }, health: { current: 100, max: 100 }, faction: "civilians" } as Entity);
    };
    const driving = (sim: Simulation): void => {
      vehicleOn(sim, 190, { at: 27, lat: 0 }).vehicle!.v = 1.2;
    };
    expect([on(), on(walker), on(driving)].map((i) => i.throttle > 0)).toEqual([true, false, false]);
  });

  it("turned towards it yet, off its line, it slows down for it sooner than its way says", () => {
    const at = (side: number, yaw: number) => stepped(way(190), 20, 3.2, (sim) => void vehicleOn(sim, 190, { at: 29, lat: -(HALF_W + SEDAN.w + 0.3), yaw: Math.PI }), side, yaw);
    expect([at(0, 0), at(-0.5, -0.3)].map((i) => i.brake > 0)).toEqual([false, true]);
  });

  it("a parked one on the other side keeps its room as it steps by: 0.1 m over for the one waiting, not 0.2 m into the parked one", () => {
    const at = (edge: number) => stepped(way(190), 20, 1.5, (sim) => {
      besideGrafa(sim, 0.1);
      park(sim, way(190), 27, edge);
    });
    // 0.2 m beside its line; nearer it has no room between the two.
    expect([HALF_W + 0.2, HALF_W + 0.1].map((edge) => at(edge).throttle > 0)).toEqual([true, false]);
  });

  it("the parked ones ahead are read from the place it goes by at: by Słowikowskiego's lamp 0.1 m to its left, not 0.3 m", () => {
    const lane = TRAFFIC_ROUTES[82]!;
    const path = laneRoute({ route: 82, s: 200 }, { route: 82, s: 25 })!;
    const s = foldNear(path, 0, path.length)! + 5;
    const p = lanePose(lane, lane.length);
    const i = stepped(path, s, 1, (sim) => {
      const taxi = vehicleOn(sim, 190, { at: 0 });
      Object.assign(taxi, { position: { ...taxi.position, x: p.x, z: p.z }, yaw: p.yaw });
      park(sim, path, s + 7, -HALF_W - 0.2);
    });
    expect(i.throttle).toBeGreaterThan(0);
  });

  it.each([{ room: 0.3 }, { room: 0.05 }, { room: -0.1 }])("on Grafa it drives by one $room m beside its line without touching it", ({ room }) => {
    const out = driveWay(190, (sim) => void vehicleOn(sim, 190, { at: 25, lat: -(HALF_W + SEDAN.w + room), yaw: Math.PI }), 25, 9);
    expect(out).toMatchObject({ hits: 0, aside: 0 });
    expect(out.passed).toBeGreaterThan(0);
    expect(out.stood).toBeLessThan(1);
  });
});
