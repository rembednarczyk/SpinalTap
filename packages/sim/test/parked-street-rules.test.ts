import { VEHICLE_SIZE, type VehicleModel, pointInPairRingEvenOdd } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Pt, ROAD_CHAINS, type RoadChain, surfacesAt } from "../src/content/lublin/roads";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { pairSegmentDistance, segmentsGap } from "../src/content/parked-geometry";
import { CARRIAGEWAY_REACH, STOP_OVERHANG, chunkOf, clearOfStops, clearOfZebras, inKerbPark, offMultiLaneKerbs, offOtherRoads } from "../src/content/parked-street-rules";
import { pointAt, projectOn } from "../src/content/traffic-lane";
import { roadHalfWidth } from "../src/content/traffic-reach";

/**
 * The rules of the road a parked car keeps, per chunk (ADR-0115 B3c4): each read from the chunks
 * within its reach of the car, never from a list of the whole city. Their answers must be the
 * passes over the whole map's before them (written out here as they were), at probes along every
 * car road's kerbs and across them, and the reach each listed item lies past its chunk must stay
 * within the constant the rules grow their queries by.
 */

const pairs = (flat: readonly number[]): Pt[] => Array.from({ length: flat.length / 2 }, (_, i): Pt => [flat[2 * i]!, flat[2 * i + 1]!]);
const past = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, [x, z]: Pt): number => Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ, 0);
const CARS = ROAD_CHAINS.filter((c) => c.use === "cars");
/**
 * The reference passes skip an item whose box lies farther from the probe than the rule's reach: its answer for the item
 * is then the pass's anyway (a distance to a polyline or polygon is at least the distance to its box). The passes stay
 * over the whole map; the skip keeps the test's time from growing with the map's square (ADR-0114 E5: 5 s on main,
 * 8 s with Dolina Czechówki, over the 20 s limit in CI).
 */
type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const boxOf = (pts: readonly Pt[]): Box => ({
  minX: Math.min(...pts.map((p) => p[0])),
  maxX: Math.max(...pts.map((p) => p[0])),
  minZ: Math.min(...pts.map((p) => p[1])),
  maxZ: Math.max(...pts.map((p) => p[1])),
});
const boxGap = (b: Box, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/** The passes over the whole map, as `parked-cars` made them before the rules per chunk. */
const whole = {
  zebras: MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "crossing").map((g) => pairs(g.outline))),
  stops: MAP_CHUNKS.flatMap((c) => pairs(c.busStops ?? [])).flatMap(([x, z]) => {
    const by = CARS.map((c) => ({ c, q: projectOn(c.points, x, z) })).sort((a, b) => a.q.d - b.q.d)[0];
    if (!by || by.q.d >= 20) return [];
    const t = pointAt(by.c.points, by.q.s);
    return [{ x, z, street: by.c, side: Math.sign(by.q.side), tx: t.tx, tz: t.tz }];
  }),
  multi: MAP_CHUNKS.flatMap((c) => c.multiLaneWays ?? []).flatMap((w) => pairs(w.line).slice(1).map((b, i) => [pairs(w.line)[i]!, b] as const)),
  parks: [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()],
};
const ZEBRA_BOXES = whole.zebras.map(boxOf);
const zebraClear = (x: number, z: number, yaw: number, model: VehicleModel): boolean => {
  const { width, length } = VEHICLE_SIZE[model];
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const back: Pt = [x - (fx * length) / 2, z - (fz * length) / 2];
  const reach = width / 2 + 1;
  const ahead = length / 2 + Math.max(0, 10 - reach);
  const front: Pt = [x + fx * ahead, z + fz * ahead];
  // The car's segment lies within `span` of (x, z).
  const span = Math.max(length / 2, ahead);
  return (
    !surfacesAt(x, z).includes("crossing") &&
    whole.zebras.every((pts, k) => boxGap(ZEBRA_BOXES[k]!, x, z) >= span + reach || pts.every((p, i) => segmentsGap(back, front, pts[(i + 1) % pts.length]!, p) >= reach))
  );
};
const stopsClear = (x: number, z: number, model: VehicleModel): boolean => {
  const reach = 15 + VEHICLE_SIZE[model].length / 2;
  return whole.stops.every(
    (p) =>
      Math.hypot(x - p.x, z - p.z) > reach + 7 ||
      Math.abs((x - p.x) * p.tx + (z - p.z) * p.tz) >= reach ||
      Math.abs((x - p.x) * p.tz - (z - p.z) * p.tx) >= 7 ||
      Math.sign(projectOn(p.street.points, x, z).side) !== p.side,
  );
};
const multiClear = (x: number, z: number, yaw: number): boolean =>
  whole.multi.every(([a, b]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return Math.abs(((b[0] - a[0]) / len) * Math.sin(yaw) + ((b[1] - a[1]) / len) * Math.cos(yaw)) < Math.cos(Math.PI / 9) || pairSegmentDistance(x, z, a, b) >= 12;
  }) || whole.parks.some((p) => pointInPairRingEvenOdd(x, z, pairs(p.outline)));
const kerbPark = (x: number, z: number): boolean => whole.parks.some((p) => (p.kind === "street_side" || p.kind === "lane" || p.kind === "half_on_kerb") && pointInPairRingEvenOdd(x, z, pairs(p.outline)));
const HALF = new Map(CARS.map((c) => [c, [roadHalfWidth(c, 1), roadHalfWidth(c, -1)] as const]));
const CAR_BOXES = new Map(CARS.map((c) => [c, boxOf(c.points)]));
const otherRoadsClear = (x: number, z: number, hw: number, own: RoadChain): boolean =>
  CARS.every((c) => {
    if (c === own) return true;
    const [left, right] = HALF.get(c)!;
    if (boxGap(CAR_BOXES.get(c)!, x, z) >= Math.max(left, right) + hw) return true;
    const q = projectOn(c.points, x, z);
    return q.d >= HALF.get(c)![q.side >= 0 ? 0 : 1] + hw;
  });

/** Probes along each car road every `step` metres, across it at `offsets`, facing its way and against it, each with its road. */
const probes = (step: number, offsets: readonly number[]): { x: number; z: number; yaw: number; own: RoadChain }[] =>
  CARS.flatMap((own) => {
    const len = own.points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - own.points[i]![0], p[1] - own.points[i]![1]), 0);
    const out: { x: number; z: number; yaw: number; own: RoadChain }[] = [];
    for (let s = step / 2; s < len; s += step) {
      const p = pointAt(own.points, s);
      for (const d of offsets) for (const turn of [0, Math.PI]) out.push({ x: p.x + p.tz * d, z: p.z - p.tx * d, yaw: Math.atan2(p.tx, p.tz) + turn, own });
    }
    return out;
  });

describe("the rules of the road a parked car keeps, per chunk (ADR-0115 B3c4)", () => {
  it("keeps each listed item within the reach its rule grows a query by", () => {
    let [zebras, stops, multi] = [0, 0, 0];
    for (const c of MAP_CHUNKS) {
      for (const g of c.ground.filter((k) => k.surface === "crossing")) for (const p of pairs(g.outline)) zebras = Math.max(zebras, past(c.bounds, p));
      for (const p of pairs(c.busStops ?? [])) stops = Math.max(stops, past(c.bounds, p));
      for (const w of c.multiLaneWays ?? []) for (const p of pairs(w.line)) multi = Math.max(multi, past(c.bounds, p));
    }
    expect([zebras, multi]).toEqual([0, 0]);
    expect(stops).toBeGreaterThan(10);
    expect(stops).toBeLessThanOrEqual(STOP_OVERHANG);
    const widest = Math.max(...CARS.flatMap((c) => [roadHalfWidth(c, 1), roadHalfWidth(c, -1)]));
    expect(widest).toBeGreaterThan(5);
    expect(widest).toBeLessThanOrEqual(CARRIAGEWAY_REACH);
  });

  it("answers as the passes over the whole map did, along and across every car road", () => {
    const at = probes(11, [-7, -4.5, -2, 0, 3, 6]);
    expect(at.length).toBeGreaterThan(2000);
    const counts = { zebra: 0, stop: 0, multi: 0, park: 0, other: 0 };
    for (const p of at) {
      const model: VehicleModel = p.x % 2 > 1 ? "van" : "sedan";
      const hw = VEHICLE_SIZE[model].width / 2;
      const want = [zebraClear(p.x, p.z, p.yaw, model), stopsClear(p.x, p.z, model), multiClear(p.x, p.z, p.yaw), kerbPark(p.x, p.z), otherRoadsClear(p.x, p.z, hw, p.own)];
      const got = [clearOfZebras(p.x, p.z, p.yaw, model), clearOfStops(p.x, p.z, model), offMultiLaneKerbs(p.x, p.z, p.yaw), inKerbPark(p.x, p.z), offOtherRoads(p.x, p.z, hw, p.own.id)];
      expect(got, `${p.x},${p.z} ${p.yaw}`).toEqual(want);
      if (!want[0]) counts.zebra++;
      if (!want[1]) counts.stop++;
      if (!want[2]) counts.multi++;
      if (want[3]) counts.park++;
      if (!want[4]) counts.other++;
    }
    // Every rule turned some probes down (or, the kerb car parks, took some in): the probes reach them all.
    for (const [rule, n] of Object.entries(counts)) expect(n, rule).toBeGreaterThan(20);
  });

  it("answers as the passes over the whole map did round every bus stop and at the edge of every carriageway", () => {
    // Round each post, along its street and across it: the stops listed in a chunk past its bounds (STOP_OVERHANG), each by its nearest street.
    const byStops = whole.stops.flatMap((p) =>
      [-20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20].flatMap((a) => [-6, -3, -1, 1, 3, 6].map((d) => ({ x: p.x + p.tx * a + p.tz * d, z: p.z + p.tz * a - p.tx * d }))),
    );
    let turned = 0;
    for (const q of byStops) {
      for (const model of ["sedan", "van"] as const) {
        const want = stopsClear(q.x, q.z, model);
        expect(clearOfStops(q.x, q.z, model), `${q.x},${q.z} ${model}`).toBe(want);
        if (!want) turned++;
      }
    }
    expect(whole.stops.length).toBeGreaterThan(10);
    expect(turned).toBeGreaterThan(byStops.length / 2);
    // Just inside each car road's carriageway reach, both sides, the car by no road of its own (a footway's chain as its own).
    const none = ROAD_CHAINS.find((c) => c.use !== "cars")!;
    let within = 0;
    for (const own of CARS) {
      const len = own.points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - own.points[i]![0], p[1] - own.points[i]![1]), 0);
      const [right, left] = HALF.get(own)!;
      for (let s = 3; s < len; s += 11) {
        const p = pointAt(own.points, s);
        for (const d of [right + 0.7, -(left + 0.7)]) {
          const [x, z] = [p.x + p.tz * d, p.z - p.tx * d];
          const want = otherRoadsClear(x, z, 1, none);
          expect(offOtherRoads(x, z, 1, none.id), `${x},${z}`).toBe(want);
          if (!want) within++;
        }
      }
    }
    expect(within).toBeGreaterThan(200);
  });

  it("finds a point's chunk by the chunks' bounds, the first of the table holding it", () => {
    for (const c of MAP_CHUNKS) {
      for (const [x, z] of [
        [c.bounds.minX, c.bounds.minZ],
        [(c.bounds.minX + c.bounds.maxX) / 2, (c.bounds.minZ + c.bounds.maxZ) / 2],
        [c.bounds.maxX, c.bounds.maxZ],
      ] as const)
        expect(chunkOf(x, z)).toBe(MAP_CHUNKS.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ)!.id);
    }
    expect(chunkOf(-99999, -99999)).toBe("");
  });
});
