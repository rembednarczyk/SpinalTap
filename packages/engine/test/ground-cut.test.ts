import { describe, expect, it } from "vitest";
import { terrainHeightAt } from "@seki/core";
import { METRO_CUTS, SHAPED_TERRAIN, groundY } from "@seki/sim";
import { cutGround } from "../src/renderer/mapcity/ground-cut";
import { planTerrain, planSurface } from "../src/renderer/mapcity/ground-plan";
import { MeshSink } from "../src/renderer/mesh-sink";

/** The sink's every number, bit for bit (FNV-1a over their shortest round-trip texts). */
const digest = (sink: MeshSink): string => {
  let h = 0x811c9dc5;
  for (const k of ["positions", "normals", "colors", "uvs", "uvs2", "indices"] as const) {
    const text = `${k}:${sink[k].join(",")};`;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};
const terrainOf = (id: string) => () => {
  const sink = new MeshSink();
  planTerrain(sink, SHAPED_TERRAIN.get(id)!);
  return sink;
};
/** Chunks with a shaft (the first three) and without, and a square of paving with two holes, one over its corner. */
const CASES: Readonly<Record<string, () => MeshSink>> = {
  "krakowskie-2-0": terrainOf("krakowskie-2-0"),
  "podzamcze-1-0": terrainOf("podzamcze-1-0"),
  "nabrzeze-1-1": terrainOf("nabrzeze-1-1"),
  "stare-miasto-0-0": terrainOf("stare-miasto-0-0"),
  "krakowskie-0-0": terrainOf("krakowskie-0-0"),
  square: () => {
    const sink = new MeshSink();
    planSurface(sink, "square", [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 10 }], (x, z) => 0.1 * x + 0.05 * z, null);
    return sink;
  },
};
/** What cutting each triangle of the sink in turn gave, before the boxes skipped any (G-333). */
const CUT_BEFORE: Readonly<Record<string, string>> = {
  "krakowskie-2-0": "6 7608df62",
  // Its terrain levelled at the ends of Zamkowa's deck over the tunnel (G-088), cut as before G-333;
  // the market's levelled square on Aleja Tysiąclecia gone (ADR-0063): the same cuts, its own ground.
  // Zamkowa's causeway 6.5 m wide instead of 8 (G-428): the same cuts, its terrain shaped to the band.
  // The terrain kept under the viaduct's north-east end (G-736): the same cuts, its points lower.
  // The abutment ramps at the ends of the decks' pieces with the bridge's sidewalk on its carriageway (G-737): the same cuts.
  // Its points on the seam x = 720 on podzamcze-0-0's 5 m grid (G-748): the same cuts, up to 0.1 m lower or higher there.
  // The path w202269259 by Zamkowa's tunnel laid at an even grade (G-755): the same cuts, its points lower or higher there.
  // The street graph on Podzamcze (ADR-0104 E4) and the pavilion targ A 0.2 m west: the same cuts, its ground the graph's.
  "podzamcze-1-0": "12 06dee386",
  // W-3 on the docks' ground (ADR-0082): the chunk's grid refined to 2.5 m and the public strip back
  // on the NMT round the metro's pavilion: its 2.5 m cells cut, 16 for 6. The pickup yard level to
  // the fence by the basin's ends (review round 2): the same cuts, other heights.
  "nabrzeze-1-1": "16 2745de5e",
  // Plac Katedralny's terrace (K5b, G-968, T-351): the chunk's grid refined to 1.25 m with the
  // breaklines under the walls by Królewska; no shaft in it, still no cut, its own triangles; the
  // cells the lines cross cut at the walls' faces (G-971). The cathedral's portal steps laid on the
  // 1.25 m grid itself, not on 2.5 m refined after (G-1544): still no cut, their ramp's points. Five buildings on its south
  // seam (z -240: Pałac Ordynacki w66335239, w66335142, w66335146, w66335151, w66335251) drawn in Bernardyńska since its cells
  // (ADR-0114, 20.12): still no cut, the ground under them its own.
  "stare-miasto-0-0": "0 b643b35d",
  "krakowskie-0-0": "0 0825c6ea",
  // The same cuts; the paving's colour from the orthophoto (G-721, after the curator's review).
  square: "13 c2c46b0d",
};

/** XZ area of the sink's triangles that face up, and whether any lies over (x, z). */
const upArea = (sink: MeshSink): number => {
  let s = 0;
  const p = sink.positions;
  for (let t = 0; t + 2 < sink.indices.length; t += 3) {
    const [a, b, c] = [sink.indices[t]!, sink.indices[t + 1]!, sink.indices[t + 2]!];
    s += Math.abs((p[b * 3]! - p[a * 3]!) * (p[c * 3 + 2]! - p[a * 3 + 2]!) - (p[c * 3]! - p[a * 3]!) * (p[b * 3 + 2]! - p[a * 3 + 2]!)) / 2;
  }
  return s;
};
const covers = (sink: MeshSink, x: number, z: number): boolean => {
  const p = sink.positions;
  for (let t = 0; t + 2 < sink.indices.length; t += 3) {
    const v = [sink.indices[t]!, sink.indices[t + 1]!, sink.indices[t + 2]!].map((i) => ({ x: p[i * 3]!, z: p[i * 3 + 2]! }));
    const d = (a: (typeof v)[0], b: (typeof v)[0]) => (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x);
    const [d0, d1, d2] = [d(v[0]!, v[1]!), d(v[1]!, v[2]!), d(v[2]!, v[0]!)];
    if ((d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0)) return true;
  }
  return false;
};
/** Height the sink draws at (x, z), or null. */
const drawnAt = (sink: MeshSink, x: number, z: number): number | null => {
  const p = sink.positions;
  for (let t = 0; t + 2 < sink.indices.length; t += 3) {
    const [a, b, c] = [sink.indices[t]!, sink.indices[t + 1]!, sink.indices[t + 2]!].map((i) => ({ x: p[i * 3]!, y: p[i * 3 + 1]!, z: p[i * 3 + 2]! })) as [{ x: number; y: number; z: number }, { x: number; y: number; z: number }, { x: number; y: number; z: number }];
    const det = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / det;
    const w = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / det;
    if (u < -1e-9 || w < -1e-9 || u + w > 1 + 1e-9) continue;
    return a.y + u * (b.y - a.y) + w * (c.y - a.y);
  }
  return null;
};

describe("the ground cut under the metro's pavilions (ADR-0071 stage 2)", () => {
  it("takes the rectangle out of a square of paving and keeps the rest where it was", () => {
    const sink = new MeshSink();
    const ring = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 10 },
      { x: 0, z: 10 },
    ];
    const h = (x: number, z: number) => 0.1 * x + 0.05 * z;
    planSurface(sink, "square", ring, h, null);
    const before = upArea(sink);
    const heights = [
      [1, 1],
      [9, 9],
      [2.9, 5],
      [6, 7.2],
    ].map(([x, z]) => drawnAt(sink, x!, z!));
    expect(cutGround(sink, [{ minX: 3, maxX: 6, minZ: 4, maxZ: 7 }])).toBeGreaterThan(0);
    expect(upArea(sink)).toBeCloseTo(before - 9, 6);
    expect(covers(sink, 4.5, 5.5)).toBe(false);
    expect(covers(sink, 3.05, 4.05)).toBe(false);
    expect([
      [1, 1],
      [9, 9],
      [2.9, 5],
      [6, 7.2],
    ].map(([x, z]) => drawnAt(sink, x!, z!))).toEqual(heights.map((y) => expect.closeTo(y!, 6)));
  });

  it("leaves a sink with nothing over the rectangles as it is", () => {
    const sink = new MeshSink();
    planSurface(sink, "square", [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }], () => 0, null);
    const indices = [...sink.indices];
    expect(cutGround(sink, [{ minX: 10, maxX: 12, minZ: 10, maxZ: 12 }])).toBe(0);
    expect(sink.indices).toEqual(indices);
  });

  it("opens every pavilion's shaft in its chunk's terrain and nothing round it", () => {
    for (const cut of METRO_CUTS) {
      const b = cut.bounds;
      const id = [...SHAPED_TERRAIN.keys()].find((k) => {
        const g = SHAPED_TERRAIN.get(k)!;
        return b.minX >= g.originX && b.maxX <= g.originX + (g.cols - 1) * g.cell && b.minZ >= g.originZ && b.maxZ <= g.originZ + (g.rows - 1) * g.cell;
      })!;
      const grid = SHAPED_TERRAIN.get(id)!;
      const sink = new MeshSink();
      planTerrain(sink, grid);
      cutGround(sink, [b]);
      const mx = (b.minX + b.maxX) / 2;
      const mz = (b.minZ + b.maxZ) / 2;
      expect(covers(sink, mx, mz), id).toBe(false);
      // Just outside the shaft the terrain is drawn at its height.
      for (const [x, z] of [
        [b.minX - 0.05, mz],
        [b.maxX + 0.05, mz],
        [mx, b.minZ - 0.05],
        [mx, b.maxZ + 0.05],
      ] as const) {
        expect(drawnAt(sink, x, z), `${id} ${x},${z}`).toBeCloseTo(terrainHeightAt(grid, x, z), 1);
        expect(Math.abs(groundY(x, z) - terrainHeightAt(grid, x, z))).toBeLessThan(0.05);
      }
    }
  });

  it("cuts the chunks to the same numbers as before the boxes skipped any (G-333)", () => {
    const holes = [...METRO_CUTS.map((c) => c.bounds), { minX: 3, maxX: 6, minZ: 4, maxZ: 7 }, { minX: 8, maxX: 12, minZ: -2, maxZ: 1 }];
    const got = Object.fromEntries(
      Object.entries(CASES).map(([id, make]) => {
        const sink = make();
        return [id, `${cutGround(sink, holes)} ${digest(sink)}`];
      }),
    );
    expect(got).toEqual(CUT_BEFORE);
  });

  it("leaves the ground of a chunk without a shaft untouched (G-333)", () => {
    const sink = new MeshSink();
    planSurface(sink, "square", [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }], () => 0, null);
    // Rebuilding its triangles would write to the frozen list.
    Object.freeze(sink.indices);
    expect(cutGround(sink, [{ minX: 10, maxX: 12, minZ: 1, maxZ: 3 }, { minX: 1, maxX: 3, minZ: 4.5, maxZ: 6 }])).toBe(0);
  });
});
