import { describe, expect, it } from "vitest";
import type { StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import type { Pt } from "../src/geometry.ts";
import { type PropsPlan, generateProps } from "../src/props-gen.ts";
import { Site } from "../src/props-site.ts";
import { type Pavement, ZoneRule, bandsOf, intoZone, inZone, pavementAt, zoneOf } from "../src/props-zones.ts";
import { KRAKOWSKIE_CHUNKS, LUBLIN_PROP_TABLE } from "../src/tile-tables.ts";

/*
 * The pavement's zones (ADR-0094 stage 5): the facade's band, the walking way of 1.8 m and the kerb's band of
 * 0.5 to 1.5 m; a rule's piece in the walking way moves across the pavement into its zone, or goes.
 */

/** A pavement `facade` m from a wall and `kerb` m from the road (Infinity: none in reach). */
const pave = (facade: number, kerb: number): Pavement => ({ onWalk: true, facade, kerb, fromFacade: null, fromKerb: null });
const zone = (facade: number, kerb: number, kind: StreetPropKind = "bench") => zoneOf(pave(facade, kerb), kind);

/**
 * A wall along x = 0 (buildings at x < 0), a pavement `width` m wide east of it and the road past it south of z = 50;
 * north of it a square with no road. The ways out of the wall and the kerb as `Site.awayFromWall` gives them.
 */
const street = (width: number): Site =>
  ({
    surfaceAt: (p: Pt) => (p.x < 0 ? "building" : p.z < 50 && p.x > width ? "road" : "walk"),
    awayFromWall: (p: Pt, reach = 2, surface = "building") => {
      const d = surface === "building" ? p.x : p.z < 50 ? width - p.x : Infinity;
      return d > 0 && d <= reach ? { x: surface === "building" ? 1 : -1, z: 0, d } : null;
    },
  }) as unknown as Site;

describe("the pavement's zones (ADR-0094 stage 5)", () => {
  it("keeps the facade's band to 1.5 m, the walking way 1.8 m past it, then open ground", () => {
    expect(zone(1.4, 6.6, "a-frame-sign")).toBe("facade");
    expect(zone(1.6, 6.4, "a-frame-sign")).toBe("walk");
    expect(zone(3.2, 4.8)).toBe("walk");
    expect(zone(3.4, 4.6)).toBe("open");
    // Off the paving (a lawn behind a narrow pavement): no walking way there.
    expect(zoneOf({ ...pave(3.2, 4.8), onWalk: false }, "bench")).toBe("open");
  });

  it("keeps the kerb's band to 1.5 m, and 1 m on a pavement too narrow for both", () => {
    expect(zone(3.1, 1.4)).toBe("kerb");
    expect(zone(2.9, 1.6)).toBe("walk");
    expect(zone(1.1, 0.9)).toBe("kerb");
    expect(zone(0.9, 1.1)).toBe("walk");
  });

  it("widens a garden's band to 3 m on a pavement of 5 m and more", () => {
    expect(zone(2.9, 5.1, "cafe-garden")).toBe("facade");
    expect(zone(3.1, 4.9, "cafe-garden")).toBe("walk");
    expect(zone(1.55, 3.35, "cafe-garden")).toBe("walk");
    expect(zone(1.55, 3.55, "cafe-garden")).toBe("facade");
    expect(bandsOf(pave(1, 9), "a-frame-sign").facade).toBeCloseTo(1.5);
  });

  it("lets the kerb's kinds stand by the facades where no kerb is in reach, never in the walking way", () => {
    expect(inZone(pave(1, 3), "bench")).toBe(false);
    expect(inZone(pave(1, Infinity), "bench")).toBe(true);
    expect(inZone(pave(2, Infinity), "bench")).toBe(false);
    expect(inZone(pave(0.5, 4), "a-frame-sign")).toBe(true);
    expect(inZone(pave(2, 3), "monument")).toBe(true);
  });

  it("moves a piece across the pavement into its band: the kerb's, or past the walking way", () => {
    // 3 m: the kerb's band is 1.2 m, the facade's none; to 0.8 m from the kerb, nearer than past the way.
    expect(intoZone(street(3), { x: 0.5, z: 0 }, "bench")).toEqual({ x: 2.2, z: 0 });
    // 8 m, the kerb out of reach: 0.8 m past the walking way, 4.1 m out from the wall, nearer than back to the facade's band.
    expect(intoZone(street(8), { x: 3, z: 0 }, "bench")).toEqual({ x: 4.1, z: 0 });
    // A piece in its zone stays; one of the facade's band off it goes.
    const p = { x: 7, z: 0 };
    expect(intoZone(street(8), p, "bench")).toBe(p);
    expect(intoZone(street(8), { x: 2, z: 0 }, "a-frame-sign")).toBeNull();
    // No spot `ok` takes: it goes.
    expect(intoZone(street(8), { x: 3, z: 0 }, "bench", () => false)).toBeNull();
    // Never into the road: on a 2.5 m pavement past the walking way is the carriageway, so no nearer the kerb than 0.8 m.
    expect(intoZone(street(2.5), { x: 0.2, z: 0 }, "bench")).toEqual({ x: 1.7, z: 0 });
    expect(intoZone(street(2.5), { x: 0.2, z: 0 }, "bench", (q) => q.x !== 1.7)).toBeNull();
  });

  it("moves a piece by 3 m at most", () => {
    // A square: out past the walking way, or back to 0.7 m from the wall, whichever is nearer.
    expect(intoZone(street(8), { x: 2.9, z: 60 }, "bench")).toEqual({ x: 4.1, z: 60 });
    expect(intoZone(street(8), { x: 2, z: 60 }, "bench")).toEqual({ x: 0.7, z: 60 });
    // A 5 m pavement's facade's band, 1.2 m out: 2.9 m to past the walking way; 1 m out: 3.1 m, and the kerb further.
    expect(intoZone(street(5), { x: 1.2, z: 0 }, "bench")).toEqual({ x: 4.1, z: 0 });
    expect(intoZone(street(5), { x: 1, z: 0 }, "bench")).toBeNull();
  });

  it("stands the rule's pieces in their zones, the map's where the map has them, the same in two passes", () => {
    const XS = [0.6, 0.9, 2, 3, 4.5];
    const plan: PropsPlan = { items: [{ id: "osm", kind: "bench", points: [] }, { id: "row", kind: "bench", lines: [] }] };
    const pass = () => {
      const rule = new ZoneRule(street(5), plan);
      const at = XS.flatMap((x) => [0, 60].flatMap((z) => ["osm", "row"].map((from) => rule.start({ prop: "bench", p: { x, z }, from }, () => true))));
      return { at, stats: rule.stats };
    };
    const first = pass();
    expect(first).toEqual(pass());
    expect(first.at.filter((_, k) => k % 2 === 0)).toEqual(XS.flatMap((x) => [0, 60].map((z) => ({ x, z }))));
    expect(first.stats).toEqual({ moved: { bench: 4 }, dropped: { bench: 2 } });
    expect(new ZoneRule(street(8), plan).fits({ prop: "bench", p: { x: 0, z: 0 }, from: "row" }, { x: 2, z: 0 })).toBe(false);
  });

  it("measures the kerb on the map: the road lamps of Krakowskie stand by it", () => {
    const site = new Site(KRAKOWSKIE_CHUNKS);
    const lamps = KRAKOWSKIE_CHUNKS.flatMap((c) => {
      const a = LUBLIN_PROP_TABLE[c.id]?.["lamp-road"] ?? [];
      return Array.from({ length: a.length / 5 }, (_, i) => ({ x: a[i * 5]!, z: a[i * 5 + 2]! }));
    });
    const kerbs = lamps.map((p) => pavementAt(site, p).kerb).sort((a, b) => a - b);
    expect(lamps.length).toBeGreaterThan(20);
    expect(kerbs[Math.floor(kerbs.length / 2)]).toBeLessThan(1.5);
    expect(kerbs.filter((d) => d < Infinity).length).toBeGreaterThan(lamps.length * 0.8);
  });

  it("moves the rule's benches on a 4 m pavement out of the walking way, the map's stay; two passes the same", () => {
    // An east-west road on z 26-34, a 4 m pavement north of it to a row of houses from z = 38.
    const chunk: LublinChunkData = {
      id: "test-0-0",
      district: "doki",
      bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 60 },
      terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 0, 0, 0, 0, 0] },
      buildings: [{ id: "w", x: 50, z: 45, y: 0, outline: [-50, -7, 50, -7, 50, 7, -50, 7], parts: [], height: 12, plinth: 0, levels: 3, use: "residential", look: 1, source: "default" }],
      ground: [
        { surface: "sidewalk", outline: [0, 34, 100, 34, 100, 38, 0, 38] },
        { surface: "road", outline: [0, 26, 100, 26, 100, 34, 0, 34] },
      ],
      streets: [{ name: "Tutejsza", kind: "residential", line: [0, 30, 100, 30] }],
      markings: [],
      pois: [],
    };
    const plan: PropsPlan = {
      items: [
        { id: "osm.bench", kind: "bench", points: [[20, 36.5], [60, 36.5]] },
        { id: "area.bench", kind: "bench", count: 8, polygon: [2, 34.2, 98, 34.2, 98, 37.8, 2, 37.8] },
      ],
    };
    const pass = () => generateProps(plan, [chunk]);
    const out = pass();
    expect(out).toEqual(pass());
    const site = new Site([chunk]);
    const benches = out.byChunk.get(chunk.id)!.filter((i) => i.prop === "bench");
    const mapped = benches.filter((b) => b.z === 36.5 && (b.x === 20 || b.x === 60));
    expect(mapped).toHaveLength(2);
    const ruled = benches.filter((b) => !mapped.includes(b));
    expect(ruled.length).toBeGreaterThan(3);
    for (const b of ruled) expect(inZone(pavementAt(site, b), "bench"), `${b.x},${b.z}`).toBe(true);
    expect(out.stats.zones.moved.bench).toBeGreaterThan(0);
  });
});
