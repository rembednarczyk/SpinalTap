import { VEHICLE_SIZE } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { type LaneGraphData, makeLaneGraph } from "../src/content/lane-graph-make";
import { HALF_CAR, LINE_ROOM, lineClear } from "../src/content/lane-room";
import { PARKED_CARS, clearOfParked } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { polylineLength } from "../src/content/lublin/roads";

/*
 * The links the patrol cars turn off by, made here (`makeLaneGraph`), go by the map's solids and the parked cars (G-2168): the
 * shortest from route 101 into 96 ran through a parked hatchback, the one from 95 into 93 0.39 m from a lamp.
 */

/** Each link's routes, where along them it leaves and joins (m), and its arc. */
const linksOf = (g: LaneGraphData) =>
  g.nodes.flatMap((a, n) =>
    g.out[n]!.flatMap((e) => {
      const b = g.nodes[e.to]!;
      return e.arc ? [{ from: a.route, s: a.s, to: b.route, t: b.s, arc: e.arc }] : [];
    }),
  );
type Link = ReturnType<typeof linksOf>[number];
const clear = (l: Link, room: number): boolean => lineClear((s) => pointAt(l.arc, s), polylineLength(l.arc), room, clearOfParked);

describe("the patrol cars' links by the solids (G-2168)", () => {
  let links: Link[] = [];
  beforeAll(() => {
    links = linksOf(makeLaneGraph(TRAFFIC_ROUTES, clearOfParked));
  });
  const between = (from: number, to: number) => links.filter((l) => l.from === from && l.to === to);

  it("keep half a car from them all, a hand's breadth more where an arc does", () => {
    expect(links.filter((l) => !clear(l, HALF_CAR)).map((l) => `${l.from}@${l.s} to ${l.to}@${l.t}`)).toEqual([]);
    // Sieroca's into Podzamcze goes by a lamp at 1.18 m: no arc of it leaves more, and it stays a link.
    expect(between(81, 84).map((l) => clear(l, LINE_ROOM))).toEqual([false]);
    expect(links.filter((l) => !clear(l, LINE_ROOM)).length).toBeLessThan(5);
  });

  it("take a longer arc past one in the short ones' way", () => {
    for (const [from, to] of [[101, 96], [101, 97], [94, 93], [95, 93], [29, 28], [50, 103], [51, 103]] as const) expect(between(from, to).length, `${from} to ${to}`).toBeGreaterThan(0);
    // Off the roundabout into Łęczyńska: further back than the 14 m of the short cuts.
    expect(between(95, 93)[0]!.s).toBeLessThan(508);
  });

  it("is none where every arc meets one, and none more than before: 405 less the two of Podzamcze another link stands in for", () => {
    expect(between(81, 77)).toEqual([]);
    expect(between(77, 79).length).toBe(1);
    expect(links.length).toBe(403);
    expect(linksOf(makeLaneGraph(TRAFFIC_ROUTES.slice(93, 102), () => false))).toEqual([]);
  });

  it("reads a line to its ends and a parked car to its sides", () => {
    const at = (s: number) => pointAt([[90_000, 0], [90_010, 0]], s);
    const told = (x0: number) => (x: number) => x < x0;
    expect(lineClear(at, 10, LINE_ROOM, told(90_010.1))).toBe(true);
    expect(lineClear(at, 10, LINE_ROOM, told(90_010))).toBe(false);
    expect(lineClear(at, 10, LINE_ROOM, (x) => Math.abs(x - 90_004.5) > 0.1)).toBe(false);
    const c = PARKED_CARS.find((o) => PARKED_CARS.every((p) => p === o || Math.hypot(p.x - o.x, p.z - o.z) > 8))!;
    const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const nose = (d: number): [number, number] => [c.x + s * d, c.z + k * d];
    const half = VEHICLE_SIZE[c.model].length / 2;
    const side = VEHICLE_SIZE[c.model].width / 2;
    expect(clearOfParked(...nose(half + 1.21))).toBe(true);
    expect(clearOfParked(...nose(half + 1.19))).toBe(false);
    expect(clearOfParked(c.x + k * (side + 1.21), c.z - s * (side + 1.21))).toBe(true);
    expect(clearOfParked(c.x + k * (side + 1.19), c.z - s * (side + 1.19))).toBe(false);
  });
});
