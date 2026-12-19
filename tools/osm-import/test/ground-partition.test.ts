import { FillRule, type Path64, areaPaths, intersect } from "clipper2-ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type GroundSurface } from "../../../packages/core/src/world/city-geo.ts";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites.ts";
import { FILL_CLEARED } from "../src/bare-cover.ts";
import { DISTRICTS } from "../src/config.ts";
import { extractFeatures } from "../src/features.ts";
import { type Pt, clipLineToRect, pointInRing, ringBounds, selfIntersects } from "../src/geometry.ts";
import { type Band, buriedStream, underground } from "../src/ground.ts";
import { STREAM_BANDS, partitionGround } from "../src/ground-partition.ts";
import { type GroundOut } from "../src/model.ts";
import { mergeOsm, parseExtract } from "../src/osm.ts";
import { REPO } from "../src/paths.ts";
import { perKm2 } from "./map-area.ts";

/** ADR-0078 step 3 (ADR-0080 PR 6): the chunk's ground as a partition of the plane, ranked by what the picture draws on top. */

const ringOf = (g: GroundOut): Pt[] => Array.from({ length: g.outline.length / 2 }, (_, i) => ({ x: g.outline[2 * i]!, z: g.outline[2 * i + 1]! }));
const path = (r: readonly Pt[]): Path64 => r.map((p) => ({ x: Math.round(p.x * 1000), y: Math.round(p.z * 1000) }));
const m2 = (paths: Path64[]) => Math.abs(areaPaths(paths)) / 1e6;
const box = (surface: GroundSurface, x0: number, z0: number, x1: number, z1: number, extra: Partial<GroundOut> = {}): GroundOut => ({ surface, outline: [x0, z0, x1, z0, x1, z1, x0, z1], ...extra });
const under = (ground: readonly GroundOut[], x: number, z: number): string[] => ground.filter((g) => pointInRing({ x, z }, ringOf(g))).map((g) => g.surface + (g.bridge ? "(bridge)" : ""));
/** The m² two pieces of the ground off the bridges share. */
const overlap = (ground: readonly GroundOut[]): number => {
  const plane = ground.filter((g) => !g.bridge).map((g) => path(ringOf(g)));
  let sum = 0;
  for (let i = 0; i < plane.length; i++) for (let j = i + 1; j < plane.length; j++) sum += m2(intersect([plane[i]!], [plane[j]!], FillRule.NonZero));
  return sum;
};

describe("the ground as a partition of the plane (ADR-0078 step 3)", () => {
  // A street (6 m) with its sidewalk lapping over its edge by 0.5 m, a footway mapped across it and a lawn under all.
  const road = box("road", 0, 0, 40, 6);
  const sidewalk = box("sidewalk", 0, 5.5, 40, 8);
  const footway = box("footway", 10, -5, 12, 12);
  const lawn = box("grass", -10, -10, 50, 20);
  const ground = partitionGround([lawn, road, sidewalk, footway]);

  it("leaves one piece under every point: no two pieces lap", () => {
    expect(overlap(ground)).toBeLessThan(1e-3);
    for (const g of ground) expect(selfIntersects(ringOf(g))).toBe(false);
  });

  it("ranks the pieces as the picture draws them on top: a sidewalk over the asphalt, the asphalt over a footway across it, the paving over the lawn", () => {
    expect(under(ground, 20, 5.8)).toEqual(["sidewalk"]);
    expect(under(ground, 11, 3)).toEqual(["road"]);
    expect(under(ground, 11, 10)).toEqual(["footway"]);
    expect(under(ground, 11, -3)).toEqual(["footway"]);
    expect(under(ground, 30, 15)).toEqual(["grass"]);
    // The lawn's piece has holes where the paving is, and no bare ground is left between.
    expect(m2(ground.map((g) => path(ringOf(g))))).toBeCloseTo(60 * 30, 3);
  });

  it("keeps a piece nothing cuts to the digit, and cuts along the edges of the pieces over it", () => {
    expect(ground.find((g) => g.surface === "sidewalk")).toBe(sidewalk);
    const asphalt = ground.filter((g) => g.surface === "road");
    // Up to the sidewalk's edge, across the footway.
    expect(asphalt).toHaveLength(1);
    expect(m2(asphalt.map((g) => path(ringOf(g))))).toBeCloseTo(40 * 5.5, 3);
    // The footway either side of the street.
    expect(ground.filter((g) => g.surface === "footway")).toHaveLength(2);
  });

  it("lets a flight of steps cut what it lies on, and a zebra the asphalt under it, keeping both their rectangles", () => {
    const flight = box("steps", 2, 6, 5, 9);
    const zebra = box("crossing", 20, 0, 23, 6);
    const out = partitionGround([road, sidewalk, flight, zebra]);
    expect(out.find((g) => g.surface === "steps")).toBe(flight);
    expect(under(out, 3, 7)).toEqual(["steps"]);
    expect(under(out, 21, 3)).toEqual(["crossing"]);
    // A sidewalk's end over the zebra keeps it: the picture draws the kerb's slabs over its paint.
    expect(under(out, 21, 5.8)).toEqual(["sidewalk"]);
    expect(overlap(out)).toBeLessThan(1e-3);
  });

  it("cuts a sidewalk's lap over the carriageway instead, ranked by the carriageway", () => {
    const zebra = box("crossing", 20, 0, 23, 6);
    const out = partitionGround([lawn, road, sidewalk, footway, zebra], "carriageway");
    expect(under(out, 15, 5.8)).toEqual(["road"]);
    expect(under(out, 15, 6.2)).toEqual(["sidewalk"]);
    // The zebra's rectangle whole, the sidewalk's end cut by it.
    expect(out.find((g) => g.surface === "crossing")).toBe(zebra);
    expect(under(out, 21, 5.8)).toEqual(["crossing"]);
    expect(m2(out.filter((g) => g.surface === "road").map((g) => path(ringOf(g))))).toBeCloseTo(40 * 6 - 3 * 6, 3);
    expect(overlap(out)).toBeLessThan(1e-3);
  });

  it("opens a piece nothing lies over whose outline crosses itself: the spike of a band's end on the 0.1 m grid (nabrzeze-1-0, 2694.7; 65.4)", () => {
    // The graph's sidewalk by (2690; 64) as the tables had it: its end turns back on itself 0.1 m across.
    const spiked: GroundOut = { surface: "sidewalk", outline: [2691.7, 64.8, 2694.1, 65.2, 2694.6, 65.2, 2694.7, 65.5, 2694.7, 65.4, 2684.6, 63.6, 2681.6, 62.1, 2685.7, 63.3, 2689.3, 64.2, 2690, 64.4] };
    expect(selfIntersects(ringOf(spiked))).toBe(true);
    const out = partitionGround([spiked]);
    expect(out.length).toBeGreaterThan(0);
    for (const g of out) expect(selfIntersects(ringOf(g))).toBe(false);
    // Nothing but the spike's crumbs lost.
    expect(m2(out.map((g) => path(ringOf(g))))).toBeGreaterThan(0.9 * Math.abs(m2([path(ringOf(spiked))])));
  });

  it("leaves a bridge's deck out: it neither cuts the ground under it nor is cut", () => {
    const deck = box("road", 5, -2, 15, 10, { bridge: true, deck: [5, 4, 15, 4] });
    const out = partitionGround([lawn, road, deck]);
    expect(out).toContain(deck);
    expect(under(out, 10, 3)).toEqual(["road", "road(bridge)"]);
  });

  it("cuts a cobbled way over a plain square of one lift, and of one surface the smaller piece over the larger", () => {
    const square = box("square", 0, 0, 20, 20);
    const setts = box("cobble", 5, -5, 8, 25);
    const patch = box("square", 12, 12, 14, 14);
    const out = partitionGround([square, setts, patch]);
    expect(under(out, 6, 10)).toEqual(["cobble"]);
    expect(out).toContain(patch);
    expect(under(out, 13, 13)).toEqual(["square"]);
    expect(overlap(out)).toBeLessThan(1e-3);
  });

  it("keeps a stream's band over the lawn and the marsh it runs through, under a road and a footway over it; a pond mapped as an area stays under the lawn (G-1506)", () => {
    const meadow = box("grass", 0, 0, 100, 40);
    const brook = box("water", 0, 18.5, 100, 21.5);
    STREAM_BANDS.add(brook);
    const lane = box("road", 40, 10, 46, 30);
    const pond = box("water", 70, 2, 80, 10);
    const trail = box("footway", 60, 17, 62, 23);
    const ground = partitionGround([pond, brook, meadow, lane, trail], "carriageway");
    expect(overlap(ground)).toBeLessThan(1e-3);
    expect(under(ground, 20, 20)).toEqual(["water"]);
    expect(under(ground, 90, 19)).toEqual(["water"]);
    expect(under(ground, 43, 20)).toEqual(["road"]);
    expect(under(ground, 61, 20)).toEqual(["footway"]);
    expect(under(ground, 75, 5)).toEqual(["grass"]);
    // The same band unmarked (a river's, or a mapped water area) is cut out under the lawn, as before.
    const plain = partitionGround([{ ...brook }, meadow], "carriageway");
    expect(under(plain, 20, 20)).toEqual(["grass"]);
  });

  it("leaves a stream crossing a set piece's rectangle (W-3's ditch, T-002) ranked as the water, the lawn over it", () => {
    const band: Band = { surface: "water", ring: [], bridge: false, source: "w1", stream: true };
    const ditch = [{ x: 2581, z: 385 }, { x: 2562, z: 480 }];
    const brook = [{ x: 100, z: 0 }, { x: 140, z: 30 }];
    expect(buriedStream(band, ditch, FILL_CLEARED).stream).toBeUndefined();
    expect(buriedStream(band, brook, FILL_CLEARED).stream).toBe(true);
  });

  it("lays the city's surface streams as water over the lawns and marshes they run through (the committed tables, G-1506)", () => {
    const osm = mergeOsm(DISTRICTS.map((d) => parseExtract(readFileSync(join(REPO, "data/osm", `${d.slug}.json`), "utf8"))));
    const streams = extractFeatures(osm).lines.filter((l) => ["stream", "canal", "ditch"].includes(l.tags.waterway ?? "") && !underground(l.tags) && (l.tags.bridge ?? "no") === "no");
    // Metres of each stream's line in the chunks, by the surface on top, sampled every 2 m; W-3's ditch is buried by its set piece (T-002).
    const top = new Map<number, Record<string, number>>();
    for (const l of streams) {
      if (FILL_CLEARED.some((r) => clipLineToRect(l.line, r).length > 0)) continue;
      const tally: Record<string, number> = {};
      for (let i = 0; i + 1 < l.line.length; i++) {
        const [a, b] = [l.line[i]!, l.line[i + 1]!];
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2));
        for (let k = 0; k < n; k++) {
          const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
          const c = MAP_CHUNKS.find((m) => p.x >= m.bounds.minX && p.x < m.bounds.maxX && p.z >= m.bounds.minZ && p.z < m.bounds.maxZ);
          if (!c) continue;
          const on = c.ground.filter((g) => !g.bridge && pointInRing(p, ringOf(g))).at(-1)?.surface ?? "bare";
          tally[on] = (tally[on] ?? 0) + 2;
        }
      }
      top.set(l.osmId, tally);
    }
    // The Czechówka under the lawns w1257512566-7 (404 m, 2 m of water before), the brook under the marsh w338034666 (0 m of 50).
    expect(top.get(50733059)!.water).toBeGreaterThan(390);
    expect(top.get(173070506)!.water).toBeGreaterThan(50);
    const hidden = [...top].filter(([, t]) => (t.grass ?? 0) > 4).map(([id, t]) => `w${id}: ${t.grass} m`);
    expect(hidden).toEqual([]);
  });

  it("lays the city's ground (the committed tables) with no piece over another and no outline crossing itself", () => {
    let lapped = 0;
    let crossed = 0;
    for (const c of MAP_CHUNKS) {
      const out = c.ground.filter((g) => !g.bridge);
      crossed += out.filter((g) => selfIntersects(ringOf(g))).length;
      // Pairs of pieces whose boxes meet, their shared m² in Clipper's millimetres: 93 thousand m² laid over
      // each other before the partition, 0.94 m² after, slivers along the 0.1 m steps of slanting edges.
      const boxes = out.map((g) => ringBounds(ringOf(g)));
      const paths = out.map((g) => [path(ringOf(g))]);
      for (let i = 0; i < out.length; i++)
        for (let j = i + 1; j < out.length; j++) {
          const [a, b] = [boxes[i]!, boxes[j]!];
          if (a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ) lapped += m2(intersect(paths[i]!, paths[j]!, FillRule.NonZero));
        }
    }
    // 1 m² on the map before Chopina, per km² since (the user's decision of 19.12).
    expect(lapped).toBeLessThan(perKm2(1));
    // None: the one the map laid crossing itself uncut (Stare Miasto's square at 758.4, -101.3) is opened as a cut part is.
    expect(crossed).toBe(0);
  });

  it("gives the same pieces twice, in the order they came", () => {
    const again = partitionGround([lawn, road, sidewalk, footway]);
    expect(again).toEqual(ground);
    expect(ground.map((g) => g.surface)).toEqual(["grass", "road", "sidewalk", "footway", "footway"]);
  });
});
