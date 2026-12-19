import { describe, expect, it } from "vitest";
import { COVER } from "../../orto/src/classify.ts";
import { type Line } from "../src/features.ts";
import { type Pt, pointInRing, ringBounds, touchesItself } from "../src/geometry.ts";
import { type Band } from "../src/ground.ts";
import { graphBands, roundable } from "../src/streets/graph-bands.ts";
import { bdotMatch } from "../src/streets/widths.ts";

/** ADR-0104 E2/E3: a side's section between the kerb and a mapped sidewalk past a gap. */

const rect = (minX: number, maxX: number, minZ: number, maxZ: number): Pt[] => [{ x: minX, z: minZ }, { x: maxX, z: minZ }, { x: maxX, z: maxZ }, { x: minX, z: maxZ }];
const boxed = (b: Band) => ({ ...b, box: ringBounds(b.ring) });
// A street in Krakowskie Przedmieście's chunks where BDOT10k has no carriageway, its kerb 3 m off
// its axis, and a sidewalk mapped on its own 5 m past the kerb, 2 m wide.
const [X0, X1, Z] = [-20, 40, 10];
const axis = [{ x: X0, z: Z }, { x: X1, z: Z }];
const lines: Line[] = [
  { id: "w1", osmId: 1, tags: { highway: "residential" }, line: axis },
  { id: "w2", osmId: 2, tags: { highway: "footway", footway: "sidewalk" }, line: [{ x: X0, z: Z + 9 }, { x: X1, z: Z + 9 }] },
];
const bands = [
  boxed({ surface: "road", ring: rect(X0, X1, Z - 3, Z + 3), bridge: false, source: "w1", carriageway: true, kerb: { line: axis, half: 3 } }),
  boxed({ surface: "sidewalk", ring: rect(X0, X1, Z + 8, Z + 10), bridge: false, source: "w2" }),
];
const surfaceAt = (out: readonly Band[], p: Pt) => out.filter((b) => pointInRing(p, b.ring)).map((b) => b.surface);

describe("the gap between a kerb and a mapped sidewalk (ADR-0104)", () => {
  it("is the sidewalk where the orthophoto shows paving, a verge left bare where it shows green", () => {
    expect(bdotMatch(axis)).toBeNull();
    const gap = { x: (X0 + X1) / 2, z: Z + 5.5 };
    const paved = graphBands(bands, lines, [], () => false, () => COVER.paving, new Set(["krakowskie"]));
    expect(surfaceAt(paved, gap)).toContain("sidewalk");
    const green = graphBands(bands, lines, [], () => false, () => COVER.green, new Set(["krakowskie"]));
    expect(surfaceAt(green, gap)).not.toContain("sidewalk");
  });
});

describe("a lawn the map draws in a square beside a street (ADR-0104, grass-under-paving)", () => {
  // A square from 2 m past the kerb, a lawn 4 by 2 m in it (a hole in its paving, as Plac Litewski's):
  // the gaps' closing fills the lawn as one, and the sidewalk laid over it hid the lawn.
  const square = (ring: Pt[], k: number) => boxed({ surface: "square", ring, bridge: false, source: `r${k}` });
  const placed = [
    bands[0]!,
    square(rect(X0, X1, Z + 5, Z + 8), 1),
    square(rect(X0, X1, Z + 10, Z + 14), 2),
    square(rect(X0, 8, Z + 8, Z + 10), 3),
    square(rect(12, X1, Z + 8, Z + 10), 4),
    boxed({ surface: "grass", ring: rect(8, 12, Z + 8, Z + 10), bridge: false, source: "w9" }),
  ];
  it("lays no sidewalk over it", () => {
    const out = graphBands(placed, lines.slice(0, 1), [], () => false, () => COVER.paving, new Set(["krakowskie"]));
    expect(surfaceAt(out, { x: 10, z: Z + 9 })).toEqual(["grass"]);
  });
});

describe("a piece of the graph's ground the rounding to 0.1 m would make cross itself (ground-ring-self-cross)", () => {
  it("is opened at its neck, and a piece that rounds well stays as it is", () => {
    // Two 2 m squares joined by a slanting neck 0.02-0.03 m wide: rounded to 0.1 m, its two sides cross.
    const necked: Pt[] = [
      { x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2.04, z: 0.9 }, { x: 2.96, z: 0.95 }, { x: 3, z: 0 }, { x: 5, z: 0 },
      { x: 5, z: 2 }, { x: 3, z: 2 }, { x: 2.96, z: 0.97 }, { x: 2.09, z: 0.93 }, { x: 2, z: 2 }, { x: 0, z: 2 },
    ];
    const opened = roundable(necked);
    expect(opened).toHaveLength(2);
    for (const r of opened) expect(Math.abs(r.reduce((a, p, i) => a + p.x * r[(i + 1) % r.length]!.z - r[(i + 1) % r.length]!.x * p.z, 0)) / 2).toBeGreaterThan(3.5);
    const square = rect(0, 2, 0, 2);
    expect(roundable(square)).toEqual([square]);
  });

  it("is opened where a hole touches its edge at a corner, and a hole by its seam stays as it is (G-1605)", () => {
    // A 4 m square less a lawn of 1 m whose corner (2; 0) is on the square's edge: one ring visiting (2; 0) twice.
    const pinched: Pt[] = [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 1.5, z: 1 }, { x: 2.5, z: 1 }, { x: 2, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }];
    expect(touchesItself(pinched)).toBe(true);
    const opened = roundable(pinched);
    expect(opened.length).toBeGreaterThan(0);
    expect(opened.every((r) => !touchesItself(r))).toBe(true);
    // A hole joined by a seam (`cutHoles`): out to it and back the same way.
    const seamed: Pt[] = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }, { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 1, z: 3 }, { x: 3, z: 3 }, { x: 3, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 2 }, { x: 0, z: 2 }];
    expect(touchesItself(seamed)).toBe(false);
    expect(roundable(seamed)).toEqual([seamed]);
  });
});

describe("a street's sidewalk at a facade with a doorway's niche (door-floating)", () => {
  it("reaches into the niche, 0.25 m deep", () => {
    // A tenement 5.5 m past the axis (2.5 m past the kerb), a doorway's niche 0.8 m wide, 0.25 m deep in its front:
    // the gap closed to the facade took the niche for a hair and the chunks dropped it.
    const f = Z + 5.5;
    const building: Pt[] = [
      { x: X0, z: f }, { x: 9.6, z: f }, { x: 9.6, z: f + 0.25 }, { x: 10.4, z: f + 0.25 }, { x: 10.4, z: f },
      { x: X1, z: f }, { x: X1, z: Z + 20 }, { x: X0, z: Z + 20 },
    ];
    const out = graphBands([bands[0]!], lines.slice(0, 1), [building], () => false, () => COVER.paving, new Set(["krakowskie"]));
    expect(surfaceAt(out, { x: 5, z: f - 0.2 })).toContain("sidewalk");
    expect(surfaceAt(out, { x: 10, z: f + 0.12 })).toContain("sidewalk");
  });
});

describe("a lawn by the kerb with its path past it (the curator's review of E4, P5 and round 2)", () => {
  // Andersa's link w40051729: `sidewalk:right=separate`, its path winding 2 m and more past the kerb beyond a lawn.
  const sep: Line[] = [
    { id: "w1", osmId: 1, tags: { highway: "residential", "sidewalk:left": "separate", "sidewalk:right": "no" }, line: axis },
    { id: "w2", osmId: 2, tags: { highway: "footway" }, line: [{ x: X0, z: Z + 9 }, { x: X1, z: Z + 9 }] },
  ];
  const own = [bands[0]!, boxed({ surface: "footway", ring: rect(X0, X1, Z + 8, Z + 10), bridge: false, source: "w2" })];
  it("lays no sidewalk by type at the kerb over the lawn, and leaves the path its own", () => {
    const out = graphBands(own, sep, [], () => false, () => COVER.green, new Set(["krakowskie"]));
    // Before, a sidewalk by type past the lawn's verge lay 6.5-9 m off the axis, over the path.
    for (const d of [3.5, 4.5, 5.5, 6.5, 7.5, 9]) expect(surfaceAt(out, { x: 10, z: Z + d }), `${d} m`).not.toContain("sidewalk");
    expect(surfaceAt(out, { x: 10, z: Z + 9 })).toEqual(["footway"]);
  });
});
