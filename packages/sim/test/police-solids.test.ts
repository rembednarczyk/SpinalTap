import { BARRIER_THICKNESS, barrierLayout } from "@seki/core";
import { describe, expect, it } from "vitest";
import { ground } from "../src";
import { LANE_GRAPH, TRAFFIC_ROUTES } from "../src/content/traffic";
import { barrierPiecesNear } from "../src/content/barrier-index";
import { WORLD_BARRIERS } from "../src/content/world-barriers";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { PASS_SPEED, foldNear, offWay, poseOn, pursue } from "../src/world/police-driver";
import { type LanePath, lanePath, laneRoute } from "../src/world/police-lanes";
import { patrolBeats } from "../src/world/police-patrol";
import { type clearOfMap, overAt, overForSolids, overIsClear } from "../src/world/police-solids";
import { hitsOf } from "./crash-pace-scene";
import { carOn, corner } from "./police-corner-scene";
import { ctxOf, hunted } from "./police-crew-scene";
import { morningOnGrafa, unitOf } from "./police-way-scene";
import { teleportPlayer } from "./helpers";

/*
 * A unit on a call by what stands at a bend of its way (G-2188): its lane's line leaves it half a car and a hand's breadth, but
 * its nose's outer corner sweeps past that. On three links it brushed a lamp by the line it kept to (1-3 kJ).
 */

/** A post at (x, z), a point, and nothing else. */
const post = (x: number, z: number): typeof clearOfMap => (px, pz, room) => Math.hypot(px - x, pz - z) >= room;
/** North from (0, 0) 40 m: a car on it has its side 1.12 m off the line and its nose 2.3 m on. */
const north = (): LanePath => lanePath([[0, 0], [0, 40]], [10, 10]);

describe("the room a unit's car keeps from what stands by its way (G-2188)", () => {
  it("goes by one 0.15 m off its side on its line, keeps over for one nearer: as little as leaves it 0.3 m", () => {
    expect(overAt(north(), 20, post(1.12 + 0.16, 20))).toBe(0);
    // 0.14 m off: 0.2 m over to the other side.
    expect(overAt(north(), 20, post(1.12 + 0.14, 20))).toBeCloseTo(-0.2, 6);
    expect(overAt(north(), 20, post(-1.12 - 0.14, 20))).toBeCloseTo(0.2, 6);
    expect(overAt(north(), 20, post(1.12 + 0.01, 20))).toBeCloseTo(-0.3, 6);
    expect(overAt(north(), 20, post(1.12 + 0.07, 20))).toBeCloseTo(-0.3, 6);
  });

  it("over by 0.7 m at most, with less room where 0.3 m are not to be had, on its line where nothing does", () => {
    expect(overAt(north(), 20, post(1.12 + 0.3 - 0.69, 20))).toBeCloseTo(-0.7, 6);
    expect(overAt(north(), 20, post(1.12 + 0.3 - 0.75, 20))).toBeCloseTo(-0.6, 6);
    expect(overAt(north(), 20, post(1.12 + 0.15 - 0.75, 20))).toBe(0);
    // Between two posts 2.68 m apart, 0.1 m nearer the right one: 0.22 m to each side is all there is.
    const gate: typeof clearOfMap = (x, z, room) => post(1.24, 20)(x, z, room) && post(-1.44, 20)(x, z, room);
    expect(overAt(north(), 20, gate)).toBeCloseTo(-0.1, 6);
  });

  it("reads the whole of its outline: a post before its nose or by its tail, none past them", () => {
    for (const z of [2.3 + 0.14, -2.3 - 0.14]) expect(overAt(north(), 20, post(1.1, 20 + z))).not.toBe(0);
    for (const z of [2.3 + 0.17, -2.3 - 0.17]) expect(overAt(north(), 20, post(1.1, 20 + z))).toBe(0);
    // Between two of the places it is read at, 0.2 m apart at most: along its side, across its nose.
    expect(overAt(north(), 20, post(1.12 + 0.02, 20.2))).not.toBe(0);
    for (const x of [0.93, 0.84, 0.75, 0.65]) expect(overAt(north(), 20, post(x, 20 + 2.3 + 0.1))).not.toBe(0);
  });

  it("round a corner it keeps over for a lamp its line leaves 1.5 m", () => {
    const path = corner(4);
    const at = 40 + Math.PI;
    const on = poseOn(path, at);
    // Outside of the bend, by its nose's corner.
    const lamp = { x: on.x + on.tx * 2.2 - on.tz * 1.2, z: on.z + on.tz * 2.2 + on.tx * 1.2 };
    const line = Math.min(...Array.from({ length: 200 }, (_, k) => poseOn(path, 35 + k / 10)).map((p) => Math.hypot(p.x - lamp.x, p.z - lamp.z)));
    expect(line).toBeGreaterThan(1.5);
    expect(overForSolids(path, at, post(lamp.x, lamp.z))).toBeGreaterThan(0.1);
  });

  it("holds it from 5 m before to 1 m past the last place that asks for it", () => {
    // Its nose and its tail read, a post at 20 m asks from 17.7 to 22.3 m, and 0.14 m further.
    const over = (along: number): number => overForSolids(north(), along, post(1.2, 20));
    expect([over(12), over(13), over(23), over(23.6)].map((o) => o < 0)).toEqual([false, true, true, false]);
  });

  it("goes as far over as the place that asks for most, whichever comes first", () => {
    const two = (near: number, far: number): typeof clearOfMap => (x, z, room) => post(1.12 + near, 17)(x, z, room) && post(1.12 + far, 23)(x, z, room);
    expect([overForSolids(north(), 18, two(0.14, 0.01)), overForSolids(north(), 18, two(0.01, 0.14))].map((o) => Math.round(o * 10))).toEqual([-3, -3]);
  });

  it("reads each half metre: round a corner its nose's corner goes by a lamp between two whole ones", () => {
    const path = corner(4);
    const nose = offWay(path, 42.5, 0);
    const [w, l] = [-1.12 - 0.13, 2.3 + 0.06];
    const lamp = post(nose.x + nose.tz * w + nose.tx * l, nose.z - nose.tx * w + nose.tz * l);
    expect([42, 42.5, 43].map((s) => overAt(path, s, lamp) !== 0)).toEqual([false, true, false]);
    expect(overForSolids(path, 42, lamp)).not.toBe(0);
  });

  it("knows the fences by the map's index, a cell off too, as many as stand there", () => {
    const near = (x: number, z: number): boolean => barrierPiecesNear(x, z).some((b) => Math.hypot(b.x - 882.64, b.z - 626.9) < 0.1);
    expect([near(882.6, 627), near(882.6 + 1.3 + 2.9, 627), near(882.6, 627 + 2.9), near(940, 627)]).toEqual([true, true, true, false]);
  });

  it("knows each one 3 m off its face, the thickest too", () => {
    const walls = Object.values(WORLD_BARRIERS).flat().filter((b) => ["city-wall", "hedge"].includes(barrierLayout(b.variant).kind));
    const thickest = Math.max(...walls.map((b) => BARRIER_THICKNESS[barrierLayout(b.variant).kind])) / 2;
    expect(thickest).toBeCloseTo(0.45, 6);
    const missed = walls.filter((b) => {
      const off = BARRIER_THICKNESS[barrierLayout(b.variant).kind] / 2 + 2.98;
      return [-off, off].some((d) => !barrierPiecesNear(b.x + d * Math.cos(b.yaw), b.z - d * Math.sin(b.yaw)).some((p) => p.item.x === b.x && p.item.z === b.z));
    });
    expect(missed).toEqual([]);
  });
});

/** The way of a unit over the link from route `a` to route `b`: 25 m short of it, or from `a`'s start, to 35 m past it. */
const over = (a: number, b: number): LanePath => {
  const link = LANE_GRAPH.along(a).flatMap((n) => LANE_GRAPH.out(n).filter((e) => e.arc && LANE_GRAPH.node(e.to).route === b).map((e) => ({ s: LANE_GRAPH.node(n).s, t: LANE_GRAPH.node(e.to).s })))[0]!;
  return laneRoute({ route: a, s: Math.max(0, link.s - 25) }, { route: b, s: Math.min(TRAFFIC_ROUTES[b]!.length, link.t + 35) })!;
};

describe("a unit on a call over the links by a lamp (G-2188)", () => {
  it("kept aside it goes by what stands from where it is to `ahead` m on, both ends read, and not by what is behind it", () => {
    const path = over(51, 104);
    const halves = Array.from({ length: Math.floor(path.length * 2) }, (_, k) => k / 2);
    const first = halves.find((s) => !overIsClear(path, s, 0, 0))!;
    const past = halves.find((s) => s > first && overIsClear(path, s, 5, 0))!;
    expect([2, 1.9].map((ahead) => overIsClear(path, first - 2, ahead, 0))).toEqual([false, true]);
    expect([overIsClear(path, past - 0.5, 5, 0), overIsClear(path, past, 5, 0)]).toEqual([false, true]);
    expect(past - first).toBeLessThan(10);
  });

  it("reads each place by the room asked for, whichever is asked for first (G-2203)", () => {
    // Where Słowikowskiego turns back, 0.05 m over to its left: 0.14 m to the lamp there.
    const reads = (rooms: readonly number[]): boolean[] => {
      const path = laneRoute({ route: 82, s: 200 }, { route: 82, s: 25 })!;
      return rooms.map((room) => overIsClear(path, foldNear(path, 0, path.length)! + 9, 0.4, -0.05, room));
    };
    expect([reads([0.15, 0.12]), reads([0.12, 0.15])]).toEqual([[false, true], [true, false]]);
  });

  it("on Tessen's hunt, or on its way round something, it steers as ever", () => {
    const path = over(51, 104);
    const at = Array.from({ length: Math.floor(path.length) }, (_, s) => s).find((s) => overForSolids(path, s) !== 0)! + 1;
    const steers = (hunt: boolean, aside: number): { got: number; ever: number; by: number } => {
      const sim = morningOnGrafa();
      if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
      const ctx = ctxOf(sim);
      const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", at, path);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(path, at, 4, aside);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      u.aside = aside;
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      // On its way back into its lane it goes at `PASS_SPEED` (`goRound`).
      const as = (off: number): number => pursue(body.car, path, u.along, aside === 0 ? 14 : PASS_SPEED, Infinity, u.aside + off, undefined, false).steer;
      return { got: u.input.steer, ever: as(0), by: as(overForSolids(path, u.along)) };
    };
    for (const { got, ever, by } of [steers(true, 0), steers(false, 0.5)]) {
      expect(Math.abs(by - ever)).toBeGreaterThan(0.01);
      expect(got).toBeCloseTo(ever, 9);
    }
  });

  it.each([[51, 104], [81, 84], [74, 82]] as const)("from route %d into %d it brushes nothing", (a, b) => {
    const path = over(a, b);
    const sim = morningOnGrafa();
    const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", 0, path);
    const mid = poseOn(path, path.length / 2);
    const spot = ground(mid.x + 20 * mid.tz, mid.z - 20 * mid.tx, 0.05);
    const away = Math.atan2(spot.x - path.points[0]![0], spot.z - path.points[0]![1]);
    teleportPlayer(sim, spot, away);
    for (let i = 0; i < 30; i++) sim.step();
    sim.session.police.units.push(u);
    const hits = hitsOf(sim);
    for (let i = 0; i < 20 * 60 && u.along < path.length - 12; i++) {
      teleportPlayer(sim, spot, away);
      sim.step();
    }
    expect(u.along).toBeGreaterThan(path.length - 13);
    expect(hits.filter((h) => h.vehicleId === u.id || h.other === u.id)).toEqual([]);
  });
});
