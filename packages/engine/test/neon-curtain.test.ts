import { WORLD_SCENERY, groundY, surfaceY, worldSceneryId } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { patrolWorldOf } from "../src/renderer/drones/patrol-world";
import { type Span, findSpans } from "../src/renderer/mapcity/canyon-plan";
import { CURTAIN_DROP, planCanyonSigns, spanCurtain } from "../src/renderer/mapcity/canyon-signs";
import { NEON_CURTAIN, curtainPoint, neonCurtain, planNeonLines, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";

/** The close curtains of neon of the full look (ADR-0143 P3b-2, G-2086): rods under a sagging line, short over the middle of the street and long by its sides. */

const span = (more: Partial<Span> = {}): Span => ({ a: { x: 0, z: 0 }, b: { x: 0, z: 17 }, along: { x: 1, z: 0 }, width: 17, base: 0, top: 14, clutter: 1, main: true, remembrance: [], seed: 0.3, ...more }) as unknown as Span;
/** A stream that draws the middle of every range. */
const middling = (): number => 0.5;
const signs = (spans: readonly Span[], facades: boolean, lite = false): MeshSink => {
  const sink = new MeshSink();
  planCanyonSigns(sink, [], spans, lite, facades);
  return sink;
};
const tubes = (s: MeshSink): number[] => Array.from({ length: s.vertexCount }, (_, v) => v).filter((v) => s.uvs2[v * 2 + 1] === MAP_SIGN_KIND.tube);

describe("the curtains of neon of the full look (G-2086)", () => {
  const { spans, frames, entries } = clinicCell();
  const hung = spans.filter((s) => spanNeon(s, false));

  it("hang where today's do, under the cornices of the higher streets, and none on a phone", () => {
    expect(hung.length).toBeGreaterThan(5);
    for (const s of hung) {
      const c = spanNeon(s, false)!;
      expect(c.y).toBeLessThanOrEqual(s.foot! + NEON_CURTAIN.high[1]);
      expect(c.y).toBeLessThanOrEqual(s.top - NEON_CURTAIN.cornice);
      expect(spanNeon(s, true)).toBeNull();
      expect(spanCurtain(s, true, true)).toBeNull();
    }
    expect(neonCurtain(span(), () => 0)!.y).toBeCloseTo(9.4, 9);
    expect(neonCurtain(span(), () => 1)!.y).toBeCloseTo(9.8, 9);
    // A lower house ties it 0.6 m under its cornice; between cottages, whose cornice is under 5.6 m, there is none.
    expect(neonCurtain(span({ top: 8 }), middling)!.y).toBeCloseTo(7.4, 9);
    expect(neonCurtain(span({ top: 5.61 }), middling)!.y).toBeCloseTo(5.01, 9);
    expect(neonCurtain(span({ top: 5.59 }), middling)).toBeNull();
    expect(neonCurtain(span({ top: 5.61, foot: 0.03 }), middling)).toBeNull();
  });

  it("are a rod every 0.45 m from wall to wall, a metre off both, on a line that sags by 0.4", () => {
    const { rods, y } = neonCurtain(span(), middling)!;
    rods.slice(1).forEach((r, i) => expect(r.t - rods[i]!.t).toBeCloseTo(0.45, 9));
    const [first, last] = [rods[0]!, rods.at(-1)!];
    for (const gap of [first.t, 17 - last.t]) {
      expect(gap).toBeGreaterThanOrEqual(1);
      expect(gap).toBeLessThan(1.45);
    }
    const middle = rods[(rods.length - 1) / 2]!;
    expect(middle.t).toBeCloseTo(8.5, 9);
    expect(y - middle.top).toBeCloseTo(0.42, 9);
    // The rods' tops follow the line: 0.4 of a parabola.
    for (const r of rods) expect(y - r.top).toBeCloseTo(0.02 + 0.4 * (1 - ((r.t - 8.5) / 8.5) ** 2), 9);
  });

  it("are a metre long over the middle and a metre and up to 3.6 more by the walls, give or take a quarter", () => {
    const { rods } = neonCurtain(span(), middling)!;
    for (const r of rods) expect(r.long).toBeCloseTo(1 + 3.4 * (Math.abs(r.t - 8.5) / 8.5) ** 1.7, 9);
    // The draws after the line's: a rod's own length alone.
    const of = (own: number, slope: number) => {
      let k = 0;
      return neonCurtain(span({ top: 30 }), () => (++k <= 2 ? 0.5 : k === 3 ? slope : own))!.rods;
    };
    const mid = (rods.length - 1) / 2;
    expect(of(0, 0.5)[mid]!.long).toBeCloseTo(0.75, 9);
    expect(of(1, 0.5)[mid]!.long).toBeCloseTo(1.25, 9);
    const q = (Math.abs(rods[0]!.t - 8.5) / 8.5) ** 1.7;
    expect(of(0.5, 0)[0]!.long).toBeCloseTo(1 + 3.2 * q, 9);
    expect(of(0.5, 1)[0]!.long).toBeCloseTo(1 + 3.6 * q, 9);
  });

  it("leave 3.4 m of air under every rod, shortened or left out where a house is low", () => {
    for (const s of hung) for (const r of spanNeon(s, false)!.rods) {
      expect(r.top - r.long).toBeGreaterThanOrEqual(s.base + 3.4 - 1e-9);
      const at = curtainPoint(s, spanNeon(s, false)!.off, r.t, 0);
      const ground = entries.drawnGround(at.x, at.z);
      if (ground !== null) expect(r.top - r.long - ground).toBeGreaterThanOrEqual(3.4 - 1e-9);
    }
    const low = neonCurtain(span({ top: 6.2 }), middling)!.rods;
    expect(Math.min(...low.map((r) => r.top - r.long))).toBeCloseTo(3.4, 9);
    expect(Math.max(...low.map((r) => r.long))).toBeLessThan(2.2);
    // Half a metre is worth hanging, less is not: over a bank under the middle of the street the rods stop.
    const over = (bank: number) => neonCurtain(span({ groundAt: (_x: number, z: number) => (Math.abs(z - 8.5) < 1 ? bank : null) }), middling)!.rods.filter((r) => Math.abs(r.t - 8.5) < 0.9);
    // The line's middle is at 9.6 - 0.42: 0.52 m of air is left over 3.4 m, then 0.48.
    expect(over(5.26).every((r) => r.long >= 0.5)).toBe(true);
    expect(over(5.26)).toHaveLength(3);
    expect(over(5.3).filter((r) => Math.abs(r.t - 8.5) < 0.1)).toHaveLength(0);
  });

  it("hang over the street as it lies: from the higher house's ground floor, and shorter over an embankment", () => {
    const long = (more: Partial<Span>) => neonCurtain(span({ top: 30, ...more }), middling)!;
    expect(long({ foot: 2 }).y).toBeCloseTo(long({}).y + 2, 9);
    const lows = (c: NonNullable<ReturnType<typeof neonCurtain>>) => c.rods.map((r) => r.top - r.long);
    // A bank four metres high under one half of the street.
    const bank = long({ groundAt: (_x, z) => (z > 8.6 ? 4 : null) });
    bank.rods.forEach((r, i) => expect(lows(bank)[i]!, `${r.t}`).toBeGreaterThanOrEqual((r.t > 8.6 ? 4 : 0) + 3.4 - 1e-9));
    expect(Math.min(...lows(bank).slice(-3))).toBeCloseTo(7.4, 9);
    expect(lows(bank).slice(0, 5)).toEqual(lows(long({})).slice(0, 5));
    // The game's own spans know it: a house across a slope, and the drawn ground.
    const f = frames.find((x) => findSpans(x, entries.acrossAt).length)!;
    const higher = findSpans(f, (x, z, self) => {
      const hit = entries.acrossAt(x, z, self);
      return hit && { ...hit, base: f.b.base + 1.7 };
    });
    expect(higher.map((s) => [s.base, s.foot, s.groundAt])).toEqual(higher.map(() => [f.b.base, f.b.base + 1.7, undefined]));
    for (const s of spans) expect([s.foot! >= s.base, s.groundAt]).toEqual([true, entries.drawnGround]);
  });

  it("are drawn as round rods ten centimetres through in three colours by turns, bright along their middles", () => {
    const sink = signs(hung, true);
    const all = tubes(sink);
    const rods = hung.flatMap((s) => spanNeon(s, false)!.rods);
    expect(all).toHaveLength(rods.length * 12);
    const corner = (v: number) => [0, 1, 2].map((k) => sink.positions[v * 3 + k]!) as [number, number, number];
    rods.forEach((r, i) => {
      const pts = all.slice(i * 12, i * 12 + 12);
      const ys = pts.map((v) => corner(v)[1]);
      expect(Math.max(...ys)).toBeCloseTo(r.top, 6);
      expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(r.long, 6);
      const [cx, cz] = [0, 2].map((k) => pts.reduce((sum, v) => sum + corner(v)[k]!, 0) / 12) as [number, number];
      for (const v of pts) {
        expect(Math.hypot(corner(v)[0] - cx, corner(v)[2] - cz)).toBeCloseTo(0.05, 6);
        // A side faces out of the rod.
        expect((corner(v)[0] - cx) * sink.normals[v * 3]! + (corner(v)[2] - cz) * sink.normals[v * 3 + 2]!).toBeGreaterThan(0.02);
      }
      // The shader's light runs across a side, not up it.
      for (const v of pts) expect(pts.filter((w) => Math.abs(corner(w)[1] - corner(v)[1]) < 1e-9).map((w) => sink.uvs[w * 2 + 1]).sort()).toEqual([0, 0, 0, 1, 1, 1]);
    });
    let more = 0;
    for (const s of hung) {
      const one = signs([s], true);
      const colors = tubes(one).filter((_, i) => i % 12 === 0).map((v) => one.colors.slice(v * 4, v * 4 + 3).map((x) => x.toFixed(2)).join());
      expect(new Set(colors).size).toBeLessThanOrEqual(3);
      colors.slice(3).forEach((c, i) => expect(c).toBe(colors[i]));
      if (new Set(colors).size > 1) more++;
    }
    expect(more).toBeGreaterThan(hung.length * 0.7);
  });

  it("hang from a dark line of their own in the near mesh, tied to both walls", () => {
    const [near, lite] = [new MeshSink(), new MeshSink()];
    planNeonLines(near, hung.slice(0, 1), false);
    planNeonLines(lite, hung, true);
    expect(lite.vertexCount).toBe(0);
    const [s, c] = [hung[0]!, spanNeon(hung[0]!, false)!];
    const ends = [0, s.width].map((t) => curtainPoint(s, c.off, t, c.y));
    for (const e of ends) expect(Math.min(...Array.from({ length: near.vertexCount }, (_, v) => Math.hypot(near.positions[v * 3]! - e.x, near.positions[v * 3 + 1]! - e.y, near.positions[v * 3 + 2]! - e.z)))).toBeLessThan(0.05);
    for (let v = 0; v < near.vertexCount; v++) expect(Math.max(near.colors[v * 4]!, near.colors[v * 4 + 1]!, near.colors[v * 4 + 2]!)).toBeLessThan(0.1);
    // Four centimetres thick, in six pieces seen from both ends of the street.
    expect(near.vertexCount).toBe(48);
    const corners = Array.from({ length: near.vertexCount }, (_, v) => [0, 1, 2].map((k) => near.positions[v * 3 + k]!) as [number, number, number]);
    const tied = corners.filter((p) => Math.hypot(p[0] - ends[0]!.x, p[2] - ends[0]!.z) < 1e-6).map((p) => p[1]);
    expect(Math.max(...tied) - Math.min(...tied)).toBeCloseTo(0.04, 9);
    // Every rod's top is on it: 2 cm under its middle, its chords no more than another two off the bow.
    for (const r of c.rods) {
      const at = curtainPoint(s, c.off, r.t, 0);
      const tops = [0, 1, 2, 3, 4, 5].map((i) => corners.slice(i * 8, i * 8 + 4)).filter((q) => {
        const [a, b] = [q[0]!, q[1]!];
        const u = ((at.x - a[0]) * (b[0] - a[0]) + (at.z - a[2]) * (b[2] - a[2])) / ((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2);
        return u >= -1e-6 && u <= 1 + 1e-6 && Math.abs(a[1] + (b[1] - a[1]) * u + 0.02 - 0.02 - r.top) < 0.022;
      });
      expect(tops.length, `${r.t}`).toBeGreaterThan(0);
    }
  });

  it("keep off a place of remembrance as every neon does", () => {
    const s = hung[0]!;
    const at = curtainPoint(s, spanNeon(s, false)!.off, s.width * 0.95, 0);
    expect(spanNeon({ ...s, remembrance: [{ name: "a stone", x0: at.x, x1: at.x, z0: at.z, z1: at.z }] } as unknown as Span, false)).toBeNull();
  });

  it("are not in the game without the parameter: today's curtain is as it was", () => {
    let n = 0;
    for (const s of spans) {
      const line = spanCurtain(s, false);
      const now = tubes(signs([s], false));
      expect(now.length).toBe(line ? 8 * Math.ceil((line.to - line.from) / 0.45 - 1e-9) : 0);
      if (line) n++;
      if (line) expect(line.drop).toBe(CURTAIN_DROP);
    }
    expect(n).toBeGreaterThan(5);
  });

  it("are in the low patrols' air as they are drawn: the box from the first rod to the last, down to the lowest", () => {
    const near = WORLD_SCENERY.map((s, i) => ({ s, i })).filter(({ s }) => s.view.kind === "building" && Math.hypot(s.at.x - 320, s.at.z + 82) < 60);
    const air = (facades: boolean) => patrolWorldOf(near.map(({ s }) => s), [[{ x: 280, z: -82 }, { x: 360, z: -84 }]], groundY, () => false, surfaceY, (i) => worldSceneryId(near[i]!.i), facades).air.prisms;
    const [today, full] = [air(false), air(true)];
    const flat = (p: (typeof today)[number]) => JSON.stringify([p.ring.map((q) => [q.x.toFixed(3), q.z.toFixed(3)]), p.bottom.toFixed(3), p.top.toFixed(3)]);
    const fresh = full.filter((p) => !new Set(today.map(flat)).has(flat(p)));
    expect(fresh.length).toBeGreaterThan(2);
    for (const p of fresh) {
      expect(p.top - p.bottom).toBeGreaterThan(1);
      expect(p.top - p.bottom).toBeLessThan(1.25 * 4.6 + 0.4);
    }
    for (const s of hung) {
      const c = spanCurtain(s, false, true)!;
      const { rods, y } = spanNeon(s, false)!;
      expect(c.y - c.drop).toBeCloseTo(Math.min(...rods.map((r) => r.top - r.long)), 9);
      expect([c.y, c.from, c.to]).toEqual([y, rods[0]!.t, rods.at(-1)!.t]);
    }
  });
});
