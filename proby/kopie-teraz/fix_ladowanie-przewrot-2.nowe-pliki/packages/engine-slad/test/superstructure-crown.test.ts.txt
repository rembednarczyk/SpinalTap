import { describe, expect, it } from "vitest";
import { designOf } from "../src/renderer/mapcity/facade2077/assigned";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { type Pt, type Site, superSite } from "../src/renderer/mapcity/superstructure/frame";
import type { Tri } from "../src/renderer/mapcity/superstructure/load";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { built, houses } from "./superstructure-kinds";

/**
 * A superstructure of 2077 (ADR-0143, P3b) and the crowns of the fronts under it and beside it (P3a-2) are two plans on
 * one roof: what is drawn of the one may not run through the other. Reads the triangles of both.
 */

interface Face {
  readonly part: string;
  readonly tri: Tri;
  readonly lo: Pt;
  readonly hi: Pt;
}
const faceOf = (part: string, tri: Tri): Face => {
  const end = (f: (...n: number[]) => number): Pt => [0, 1, 2].map((k) => f(...tri.map((p) => p[k as 0]))) as unknown as Pt;
  return { part, tri, lo: end(Math.min), hi: end(Math.max) };
};

/** A front's mesh in a superstructure's own frame (u, v, w). */
const seenFrom = (site: Site, s: MeshSink): Face[] => {
  const at = (i: number): Pt => {
    const [x, y, z] = [s.positions[i * 3]! - site.x, s.positions[i * 3 + 1]! - site.roof, s.positions[i * 3 + 2]! - site.z];
    return [x * site.along.x + z * site.along.z, y, x * site.out.x + z * site.out.z];
  };
  return Array.from({ length: s.indices.length / 3 }, (_, i) => faceOf("front", [0, 1, 2].map((k) => at(s.indices[i * 3 + k]!)) as unknown as Tri));
};

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Pt, b: Pt): Pt => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Does the edge from a to b go through the triangle, more than a hundredth of its way in from either end? */
const through = (a: Pt, b: Pt, [p, q, r]: Tri): boolean => {
  const [d, e, f] = [sub(b, a), sub(q, p), sub(r, p)];
  const h = cross(d, f);
  const det = dot(e, h);
  if (Math.abs(det) < 1e-9) return false;
  const s = sub(a, p);
  const g = cross(s, e);
  const [u, v, t] = [dot(s, h) / det, dot(d, g) / det, dot(f, g) / det];
  return u > 0.001 && v > 0.001 && u + v < 0.999 && t > 0.01 && t < 0.99;
};
const meet = (a: Face, b: Face): boolean => [0, 1, 2].every((k) => a.lo[k as 0] <= b.hi[k as 0] && a.hi[k as 0] >= b.lo[k as 0])
  && [0, 1, 2].some((i) => through(a.tri[i as 0], a.tri[((i + 1) % 3) as 0], b.tri) || through(b.tri[i as 0], b.tri[((i + 1) % 3) as 0], a.tri));

/** How many of a drawing's triangles run through these, by the piece's name. */
const running = (own: readonly Face[], into: readonly Face[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const a of own) if (into.some((b) => meet(a, b))) out[a.part] = (out[a.part] ?? 0) + 1;
  return out;
};

describe("the superstructures of 2077 by the crowns under them (ADR-0143, P3b)", () => {
  it("tells a post through a plate from one that stops before it", () => {
    const plate = [faceOf("front", [[0, 0, 0], [2, 0, 0], [0, 2, 0]])];
    const post = (w: number) => [faceOf("post", [[0.5, 0.5, -1], [0.6, 0.5, -1], [0.5, 0.5, w]])];
    expect(running(post(0.1), plate)).toEqual({ post: 1 });
    expect(running(post(-0.01), plate)).toEqual({});
  });

  it("run through no front, near and on a phone: not their own house's, nor a neighbour's", { timeout: 20_000 }, () => {
    const { frames, over } = clinicCell();
    for (const lite of [false, true]) {
      const fronts = frames.filter((f) => designOf(f)).map((f) => planFronts2077([f], lite, over).sink);
      const met = houses().map((h) => {
        const site = superSite(h.f)!;
        // Of the fronts only what stands over the superstructure's foot, within its reach.
        const into = fronts.flatMap((s) => seenFrom(site, s)).filter((b) => b.hi[1] > 0 && b.hi[0] > -2 && b.lo[0] < site.length + 2);
        return [h.d.id, running(built(h, lite ? "medium" : "full").ledger.faces.map(({ part, tri }) => faceOf(part, tri)), into)] as const;
      });
      expect(Object.fromEntries(met.filter(([, m]) => Object.keys(m).length)), lite ? "phone" : "near").toEqual({});
    }
  });
});
