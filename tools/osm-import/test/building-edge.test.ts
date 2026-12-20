import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { MIN_EDGE_DEPTH, edgeDepth, edgeOutlines, piecesInRect } from "../src/building-edge.ts";
import { ALL_CHUNKS } from "../src/config.ts";
import { generate } from "../src/generate.ts";
import { type Pt, signedArea } from "../src/geometry.ts";
import { parseOsmXml } from "../src/osm.ts";
import { worldToGeo } from "../src/project.ts";

const pts = (xz: readonly number[]): Pt[] => Array.from({ length: xz.length / 2 }, (_, k) => ({ x: xz[2 * k]!, z: xz[2 * k + 1]! }));

/** A building of the map from x0 to x1 (the map's west edge, Chopina's, is x = -500 since ADR-0114 18.12), z from 100 to z1. */
const edgeMap = (x0: number, x1: number, z1: number, tags: string) => {
  const ring = [
    [x0, 100],
    [x1, 100],
    [x1, z1],
    [x0, z1],
  ];
  const nodes = ring.map(([x, z], k) => {
    const g = worldToGeo({ x: x!, z: z! });
    return ` <node id="${k + 1}" lat="${g.lat}" lon="${g.lon}"/>`;
  });
  return parseOsmXml(["<osm>", ...nodes, ` <way id="100"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>${tags}</way>`, "</osm>"].join("\n"));
};
const chopina01 = () => [ALL_CHUNKS.find((c) => c.id === "chopina-0-1")!];

describe("buildings across the map's edge (G-556)", () => {
  it("cuts a building centred off the map at its edge instead of dropping it, as tall as it is", () => {
    // Centred off the map, 6 m of its 16 on it.
    const [c] = generate(edgeMap(-510, -494, 110, '<tag k="building" v="house"/><tag k="building:levels" v="2"/>'), () => 200, chopina01()).chunks;
    const b = c!.buildings.find((x) => x.id === "w100");
    expect(b).toBeDefined();
    const world = pts(b!.outline).map((p) => ({ x: p.x + b!.x, z: p.z + b!.z }));
    expect(Math.min(...world.map((p) => p.x))).toBeCloseTo(-500, 1);
    expect(Math.max(...world.map((p) => p.x))).toBeCloseTo(-494, 1);
    expect(signedArea(world)).toBeCloseTo(60, 0);
    expect(b!.levels).toBe(2);
  });

  it("gives a building cut at the edge the storeys of the whole building, not of its piece on the map", () => {
    // 128 m² in all, 16 m² on the map: a house of three or four storeys by Chopina's default, not a shed.
    const [c] = generate(edgeMap(-528, -496, 104, '<tag k="building" v="yes"/>'), () => 200, chopina01()).chunks;
    const b = c!.buildings.find((x) => x.id === "w100");
    expect(b?.levels).toBeGreaterThanOrEqual(3);
  });

  it("leaves a building whose piece on the map is a slab under 3 m deep off it, with the rest of it (decision 8.11)", () => {
    // 2 m of 16 on the map: Probostwo 7 and Pałac Morskich were such slabs.
    const [c] = generate(edgeMap(-514, -498, 110, '<tag k="building" v="house"/>'), () => 200, chopina01()).chunks;
    expect(c!.buildings.find((x) => x.id === "w100")).toBeUndefined();
    const ring = pts([-514, 100, -498, 100, -498, 110, -514, 110]);
    const rect = { minX: -500, minZ: -270, maxX: -200, maxZ: 160 };
    expect(edgeDepth(ring, piecesInRect(ring, rect)[0]!, rect)).toBeCloseTo(2, 5);
    expect(MIN_EDGE_DEPTH).toBe(3);
  });

  it("closes each piece of a ring leaving the rectangle and coming back on its own, without a corridor along the edge", () => {
    // A U open to the south over the edge z = 0: its two legs are on the rectangle, the bottom off it.
    const u = pts([0, -10, 30, -10, 30, 10, 20, 10, 20, -5, 10, -5, 10, 10, 0, 10]);
    const pieces = piecesInRect(u, { minX: -100, minZ: 0, maxX: 100, maxZ: 100 });
    expect(pieces).toHaveLength(2);
    expect(pieces.map((p) => signedArea(p)).sort()).toEqual([100, 100]);
    for (const p of pieces) for (const q of p) expect(q.x <= 10 || q.x >= 20).toBe(true);
    expect(piecesInRect(u, { minX: 100, minZ: 0, maxX: 200, maxZ: 100 })).toEqual([]);
    expect(piecesInRect(u, { minX: -100, minZ: -100, maxX: 100, maxZ: 100 })).toHaveLength(1);
  });

  it("cuts a building off the map's edge across two districts into a piece in each, the larger keeping its id (T-395)", () => {
    // Two districts meeting at z 160, the map's edge at x 1120: a building from z 70 to 240, x 1080 to 1200, centred off it.
    const south = { minX: 760, minZ: -240, maxX: 1120, maxZ: 160 };
    const north = { minX: 520, minZ: 160, maxX: 1120, maxZ: 790 };
    const ring = pts([1080, 70, 1200, 70, 1200, 240, 1080, 240]);
    const cut = edgeOutlines([{ id: "w1", ring }], [south, north]).get("w1")!;
    expect(cut.rect).toEqual(south);
    expect(signedArea([...cut.ring])).toBeCloseTo(40 * 90, 6);
    expect(cut.more?.map((m) => [m.rect, signedArea([...m.ring])])).toEqual([[north, 40 * 80]]);
    // A piece under MIN_EDGE_DEPTH deep from the seam stays off, as at the map's edge.
    const sliver = pts([1080, 70, 1200, 70, 1200, 162, 1080, 162]);
    expect(edgeOutlines([{ id: "w2", ring: sliver }], [south, north]).get("w2")!.more).toBeUndefined();
  });

  it("draws VIVO r5601275 whole on the map, its piece in Podzamcze as r5601275/1 with the same look and roof (T-395)", () => {
    const all = LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ chunk: c.id, b })));
    const main = all.find((x) => x.b.id === "r5601275")!;
    const north = all.find((x) => x.b.id === "r5601275/1")!;
    expect([main.chunk, north.chunk]).toEqual(["podwale-1-1", "podzamcze-2-0"]);
    const zs = [main, north].flatMap(({ b }) => pts(b.outline).map((p) => p.z + b.z));
    // OSM's outline from z 67.8 to 239.7 east to the map's edge x 1120.
    expect(Math.min(...zs)).toBeLessThan(70);
    expect(Math.max(...zs)).toBeGreaterThan(239);
    expect(north.b.look).toBe(main.b.look);
    expect(north.b.y + north.b.height).toBeCloseTo(main.b.y + main.b.height, 1);
  });

  // Cicha 3 and 5 (w55897062, w55897063) lie mostly north of z 160: whole in Niecała's niecala-0-0 since
  // that district (ADR-0114, 17.12), no longer cut at Krakowskie's north edge. Cicha 6 and 8 were cut at Krakowskie's
  // west edge (x -200) until Chopina took them in whole (ADR-0114, 18.12).
  it("keeps Cicha 6 and 8 in chopina-1-1 and Cicha 3 and 5 in niecala-0-0, once in the city, inside the map", () => {
    for (const [chunkId, id] of [["chopina-1-1", "w55897094"], ["chopina-1-1", "w55897093"], ["niecala-0-0", "w55897062"], ["niecala-0-0", "w55897063"]] as const) {
      const chunk = LUBLIN_CHUNKS.find((c) => c.id === chunkId)!;
      const b = chunk.buildings.find((x) => x.id === id);
      expect(b, id).toBeDefined();
      expect(LUBLIN_CHUNKS.flatMap((c) => c.buildings).filter((x) => x.id === id)).toHaveLength(1);
      for (const p of pts(b!.outline)) expect(p.x + b!.x, id).toBeGreaterThanOrEqual(chunk.bounds.minX - 0.05);
    }
  });
});
