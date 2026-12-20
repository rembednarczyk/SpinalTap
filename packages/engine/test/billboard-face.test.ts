import { describe, expect, it } from "vitest";
import { type Span, planNearCanyon, spanBillboard } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MeshSink } from "../src/renderer/mesh-sink";

/**
 * A billboard hung over the street (ADR-0051) shows its ad in front of its dark frame (G-1824): the
 * frame is a box `BILLBOARD_DEPTH` deep through the board's middle, and the ad's faces, once drawn
 * through that middle too, sat inside it, so the board read as a black slab day and night.
 */

/** A main span over an 18 m street along x (its face normal), the first seed that hangs a billboard. */
const span = (): Span => {
  for (let k = 0; k < 400; k++) {
    const s: Span = { a: { x: 0, z: 0 }, b: { x: 0, z: 18 }, along: { x: 1, z: 0 }, width: 18, base: 0, top: 30, clutter: 1, main: true, seed: k / 400 };
    if (spanBillboard(s)) return s;
  }
  throw new Error("no billboard");
};

/** The x of each vertex of a sink (the street runs along x, so x is off the board's middle plane). */
const xs = (sink: MeshSink, keep: (v: number) => boolean = () => true): number[] => {
  const out: number[] = [];
  for (let v = 0; v < sink.vertexCount; v++) if (keep(v)) out.push(sink.positions[v * 3]!);
  return out;
};

describe("a billboard's ad in front of its frame (G-1824)", () => {
  const s = span();
  const bb = spanBillboard(s)!;
  const signs = new MeshSink();
  planCanyonSigns(signs, [], [s], true);
  const ad = xs(signs, (v) => signs.uvs2[v * 2 + 1] === MAP_SIGN_KIND.ad).map((x) => x - bb.c.x);

  it("draws the frame 0.16 m (BILLBOARD_DEPTH) deep through the board's middle", () => {
    const frame = new MeshSink();
    planNearCanyon(frame, [{ ...s, main: true }], true, () => 0);
    // The frame's box (0.15 m past the face all round): the vertices round the board within half a metre of its middle.
    const near = xs(frame, (v) => Math.abs(frame.positions[v * 3 + 1]! - bb.c.y) <= bb.h / 2 + 0.2 && Math.abs(frame.positions[v * 3 + 2]! - bb.c.z) <= bb.w / 2 + 0.2)
      .map((x) => x - bb.c.x)
      .filter((x) => Math.abs(x) < 0.5);
    expect(Math.max(...near)).toBeCloseTo(0.08, 6);
    expect(Math.min(...near)).toBeCloseTo(-0.08, 6);
  });

  it("hangs one face on either side 6 to 12 cm (AD_PROUD) in front of the frame: clear of its depth far off, not floating off it", () => {
    expect(ad).toHaveLength(8);
    const planes = [...new Set(ad.map((x) => +x.toFixed(6)))].sort((p, q) => p - q);
    expect(planes).toHaveLength(2);
    expect(planes[0]).toBeCloseTo(-planes[1]!, 6);
    const proud = planes[1]! - 0.08;
    expect(proud).toBeGreaterThanOrEqual(0.06);
    expect(proud).toBeLessThanOrEqual(0.12);
  });

  it("turns each face out its own way, readable from the street on both sides", () => {
    for (let v = 0; v < signs.vertexCount; v++) {
      if (signs.uvs2[v * 2 + 1] !== MAP_SIGN_KIND.ad) continue;
      expect(Math.sign(signs.normals[v * 3]!)).toBe(Math.sign(signs.positions[v * 3]! - bb.c.x));
    }
  });
});
