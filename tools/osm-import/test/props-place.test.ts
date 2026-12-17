import { describe, expect, it } from "vitest";
import { LUBLIN_PROP_TABLE } from "../src/tile-tables.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { generateProps } from "../src/props-gen.ts";
import { type SideSpot, sideOffset, sideSpot } from "../src/props-place.ts";
import { Site } from "../src/props-site.ts";

/** A 100 x 60 m chunk: a paved causeway 6.5 m wide along z = 30 between lawns, like Zamkowa's over the Błonie. */
const causeway = (): LublinChunkData => ({
  id: "test-0-0",
  district: "kanal",
  bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 60 },
  terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 0, 0, 0, 0, 0] },
  buildings: [],
  ground: [
    { surface: "grass", outline: [0, 0, 100, 0, 100, 60, 0, 60] },
    { surface: "square", outline: [0, 26.75, 100, 26.75, 100, 33.25, 0, 33.25] },
  ],
  streets: [{ name: "Zamkowa", kind: "pedestrian", line: [0, 30, 100, 30] }],
  markings: [],
  pois: [],
});

describe("a lamp of the plan beside a pedestrian street (G-477)", () => {
  const site = new Site([causeway()]);

  it("stands 0.3 m past the paving's edge, not the fallback out on the lawn", () => {
    for (const n of [{ x: 0, z: 1 }, { x: 0, z: -1 }]) {
      const d = sideOffset(site, { x: 50, z: 30 }, n, "kerb", 5, true)!;
      expect(d).toBeGreaterThan(3.5);
      expect(d).toBeLessThan(3.6);
    }
  });

  it("keeps the fallback on a paving wider than it, for other pieces and where the axis is not paved", () => {
    const wide = new Site([{ ...causeway(), ground: [{ surface: "square", outline: [0, 10, 100, 10, 100, 50, 0, 50] }] }]);
    expect(sideOffset(wide, { x: 50, z: 30 }, { x: 0, z: 1 }, "kerb", 5, true)).toBe(5);
    expect(sideOffset(site, { x: 50, z: 30 }, { x: 0, z: 1 }, "kerb", 5)).toBe(5);
    expect(sideOffset(site, { x: 50, z: 40 }, { x: 0, z: 1 }, "kerb", 5, true)).toBe(5);
  });
});

describe("a lamp of the plan beside a pedestrian street on a bridge (G-497)", () => {
  // Zamkowa's viaduct: its paving is bridge ground, which the site does not stand things on, over
  // the lawn of the bank; the abutment's paving on the ground goes on from it at x = 60.
  const viaduct = (): LublinChunkData => ({
    ...causeway(),
    ground: [
      { surface: "grass", outline: [0, 0, 100, 0, 100, 60, 0, 60] },
      { surface: "square", outline: [60, 26.75, 100, 26.75, 100, 33.25, 60, 33.25] },
      { surface: "cobble", outline: [0, 26.75, 60, 26.75, 60, 33.25, 0, 33.25], bridge: true, deck: [0, 30, 60, 30] },
    ],
  });
  const site = new Site([viaduct()]);

  it("stands 0.3 m past the deck's paving, as past the abutment's, not the fallback out on the bank", () => {
    for (const x of [30, 59.8]) {
      for (const n of [{ x: 0, z: 1 }, { x: 0, z: -1 }]) {
        const d = sideOffset(site, { x, z: 30 }, n, "kerb", 5, true)!;
        expect(d).toBeGreaterThan(3.5);
        expect(d).toBeLessThan(3.6);
      }
    }
  });

  it("keeps the fallback for other pieces and off the deck", () => {
    expect(sideOffset(site, { x: 30, z: 30 }, { x: 0, z: 1 }, "kerb", 5)).toBe(5);
    expect(sideOffset(site, { x: 30, z: 40 }, { x: 0, z: 1 }, "kerb", 5, true)).toBe(5);
  });

  it("keeps to the bank 0.3 m past the deck's paving where the deck is low over it, at the abutment", () => {
    // The deck level with its abutments' ground (0 m) over a valley 5 m deep from x = 20 to 40, rising back by x = 60.
    const valley = new Site([{ ...viaduct(), terrain: VALLEY }]);
    const end = sideSpot(valley, { x: 57, z: 30 }, { x: 0, z: 1 }, "kerb", 5, true)!;
    expect(end.deck).toBe(false);
    expect(end.d).toBeGreaterThan(3.5);
    expect(end.d).toBeLessThan(3.6);
  });
});

/** Terrain for the viaduct: its abutments' ground level with the deck (0 m), a valley 5 m deep from x = 20 to 40 under it, rising back by x = 60. */
const VALLEY = { originX: 0, originZ: 0, cell: 20, cols: 6, rows: 1, heights: [0, -5, -5, 0, 0, 0] };

describe("a lamp of the plan on a viaduct's span (G-503)", () => {
  const span = (ground: LublinChunkData["ground"] = []): LublinChunkData => ({
    ...causeway(),
    terrain: VALLEY,
    ground: [
      { surface: "grass", outline: [0, 0, 100, 0, 100, 60, 0, 60] },
      ...ground,
      { surface: "cobble", outline: [0, 26.75, 60, 26.75, 60, 33.25, 0, 33.25], bridge: true, deck: [0, 30, 60, 30] },
    ],
  });
  const onDeck = (spot: SideSpot | null) => {
    expect(spot?.deck).toBe(true);
    // 0.3 m in from the deck's edge 3.25 m off the axis, by its parapet.
    expect(spot!.d).toBeGreaterThan(2.9);
    expect(spot!.d).toBeLessThan(2.96);
  };

  it("stands on the deck 0.3 m in from its edge on both sides, not on the valley's ground under it", () => {
    for (const n of [{ x: 0, z: 1 }, { x: 0, z: -1 }]) onDeck(sideSpot(new Site([span()]), { x: 30, z: 30 }, n, "kerb", 5, true));
  });

  it("stands on the deck at the abutment where its bank lies 1.85 m under it, the lantern over the walkers' heads (G-507)", () => {
    // Zamkowa's at (756.8; 175.7): the bank 1.85 m under the deck put the lantern 1.55 m over its paving.
    const site = new Site([span()]);
    expect(site.deckHeightAt({ x: 52.6, z: 33 })! - site.heightAt({ x: 52.6, z: 33.55 })).toBeCloseTo(1.85, 2);
    for (const n of [{ x: 0, z: 1 }, { x: 0, z: -1 }]) onDeck(sideSpot(site, { x: 52.6, z: 30 }, n, "kerb", 5, true));
  });

  it("stands on the deck over a path under the span, which is not the street's paving", () => {
    // A path crossing under the viaduct at x = 30, as Podwale's under Zamkowa's.
    const under = new Site([span([{ surface: "sidewalk", outline: [27, 0, 33, 0, 33, 60, 27, 60] }])]);
    onDeck(sideSpot(under, { x: 30, z: 30 }, { x: 0, z: 1 }, "kerb", 5, true));
  });

  it("keeps other pieces, and lamps without the paving's edge, off the deck", () => {
    const site = new Site([span()]);
    expect(sideSpot(site, { x: 30, z: 30 }, { x: 0, z: 1 }, "kerb", 5)).toEqual({ d: 5, deck: false });
    expect(sideSpot(site, { x: 30, z: 30 }, { x: 0, z: 1 }, "kerb", 5, true, false)).toEqual({ d: 5, deck: false });
  });

  it("gives the lamps on the deck the deck's height for their foot, by the abutments 2.5 m over the bank too (G-507)", () => {
    const plan = { items: [{ id: "lamps.wiadukt", kind: "lamp-pastoral", line: [0, 30, 60, 30], spacing: 20 }] };
    const lamps = generateProps(plan, [span()]).byChunk.get("test-0-0")!.filter((i) => i.prop === "lamp-pastoral");
    expect(lamps.map((i) => [i.x, i.y, i.z])).toEqual([
      [10, 0, 32.9],
      [30, 0, 32.9],
      [50, 0, 32.9],
    ]);
  });
});

describe("the traffic lights a node on the road stands for (G-825 r3)", () => {
  it("stand where they stood before G-825: by the nearest pavement, whichever side the traffic arrives on", () => {
    // A rule of round 2 took the right of the one-way streets driven up to the node when that pavement
    // lay at most 2 m farther: it moved these onto a lane before the stop line or into the junction.
    // Krakowskie's two by the pavements of the street graph (ADR-0104 E3): (-104.3; 121) 1.2 m on to
    // the graph's kerb, (-104.1; 49.7) 2.1 m off the asphalt BDOT10k's width lays there now.
    // The first moved 0.5 m from (-105.1; 120.1) with the extracts of 17.12 (ADR-0114 E5), still on the pavement: no OSM way
    // within 30 m changed, so Krakowskie's graph laid elsewhere moved its corner (a district's chunks are not local, E4 cz. 3).
    // With Niecała (ADR-0114, 17.12) it moved 0.5 m again, from (-105.4; 120.5): Cicha's graph, whose node it stands at,
    // runs on north of z 160 now; the scan has no new key in its 10 m cell.
    const before: [string, number, number][] = [
      ["krakowskie-0-1", -105.7, 120.9],
      ["krakowskie-0-1", -104, 51.8],
      // The street graph of Podzamcze and Nabrzeże (E4): 0.5 m on at Rondo Dmowskiego, and two by Rondo Cybulskiego and
      // Turystyczna onto their nodes' other corners, as far from the poles on the orthophoto as before (the curator's
      // review of E4, P8: the rule picks a corner by 0.1 m of pavement, G-993).
      ["podzamcze-2-0", 1058.4, 287.8],
      ["nabrzeze-1-0", 2541.8, 266.8],
      // Turystyczna's left kerb by the curator's measure after E4 (T-383, 10.3 m where BDOT10k had 7.1 m) lies 2.5 m
      // farther out: the light by it moved 2.1 m with it, from (2481.7; 302.3), now on the asphalt, onto the pavement,
      // 0.8 m from the kerb (0.7 m before).
      ["nabrzeze-0-1", 2479.6, 302.7],
    ];
    const moved = before.filter(([chunk, x, z]) => {
      const rows = LUBLIN_PROP_TABLE[chunk]?.["traffic-signal"] ?? [];
      return !Array.from({ length: rows.length / 5 }, (_, k) => Math.hypot(rows[5 * k]! - x, rows[5 * k + 2]! - z)).some((d) => d < 0.15);
    });
    expect(moved).toEqual([]);
  });
});
