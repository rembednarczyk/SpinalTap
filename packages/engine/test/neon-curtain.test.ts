import { MEMORIAL_CLEAR, WORLD_SCENERY, groundY, surfaceY, worldSceneryId } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { lineBoxes, patrolWorldOf } from "../src/renderer/drones/patrol-world";
import { type Span, cablePoint, findSpans, spanCables } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns, spanCurtain } from "../src/renderer/mapcity/canyon-signs";
import { CURTAIN_ROWS, NEON_CURTAIN, ROD_COLORS, ROD_SEED, curtainPoint, curtainSpans, neonCurtain, planNeonLines, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MAP_SIGNS_FRAGMENT, MAP_SIGNS_VERTEX, ROD_LOOK } from "../src/renderer/mapcity/map-signs";
import { facadeFrame } from "../src/renderer/mapcity/facade-frame";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { DUSK, DUSK_LOOK } from "../src/npr/dusk-look";
import { type Value, glslProgram } from "./glsl-functions";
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
    // What stands across is told with its own ground floor, not with this house's.
    let seen = 0;
    for (const [id, e] of entries.buildings) {
      const q = e.ring.reduce((sum, r) => ({ x: sum.x + r.x / e.ring.length, z: sum.z + r.z / e.ring.length }), { x: 0, z: 0 });
      const hit = entries.acrossAt(q.x, q.z, -1);
      if (hit?.id !== id) continue;
      expect([hit.base, hit.top]).toEqual([e.base, e.base + e.view.height]);
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
    // The game's own spans know it: a house across a slope, and the drawn ground.
    const f = frames.find((x) => findSpans(x, entries.acrossAt).length)!;
    const higher = findSpans(f, (x, z, self) => {
      const hit = entries.acrossAt(x, z, self);
      return hit && { ...hit, base: f.b.base + 1.7 };
    });
    expect(higher.map((s) => [s.base, s.foot, s.groundAt])).toEqual(higher.map(() => [f.b.base, f.b.base + 1.7, undefined]));
    for (const s of spans) expect([s.foot! >= s.base, s.groundAt]).toEqual([true, entries.drawnGround]);
  });

  it("are drawn as round rods ten centimetres through in four colours by turns, bright along their middles", () => {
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
    const orders = new Set<string>();
    for (const s of hung) {
      const one = signs([s], true);
      const colors = tubes(one).filter((_, i) => i % 12 === 0).map((v) => one.colors.slice(v * 4, v * 4 + 3).map((x) => x.toFixed(2)).join());
      // The four of the sketch, each once before the first comes again.
      const four = [...ROD_COLORS].map((h) => hexColor(h).slice(0, 3).map((x) => x.toFixed(2)).join());
      if (s.row === undefined) {
        expect([...colors.slice(0, 4)].sort()).toEqual([...four].sort());
        colors.slice(4).forEach((c, i) => expect(c).toBe(colors[i]));
        orders.add(colors.slice(0, 4).join("|"));
      }
      for (const v of tubes(one)) expect([one.colors[v * 4 + 3], one.uvs2[v * 2]]).toEqual([1.2, ROD_SEED]);
    }
    expect(orders.size).toBeGreaterThan(3);
    expect(ROD_COLORS).toEqual(["#00e5ff", "#b46cff", "#ff2e88", "#39ff8a"]);
    // No tube but a rod carries its mark: neither a sign's nor a superstructure's.
    const others = new MeshSink();
    planCanyonSigns(others, frames, spans, false, true, []);
    expect(tubes(others).length).toBeGreaterThan(100);
    for (const v of tubes(others)) expect(Math.abs(others.uvs2[v * 2]! - ROD_SEED)).toBeGreaterThan(1);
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
    // Of the two faces of a piece one looks up the street and the other down it, each lit from its own side.
    for (let i = 0; i < 48; i += 8) {
      const [up, down] = [i, i + 4].map((v) => [0, 1, 2].map((k) => near.normals[v * 3 + k]!)) as [number[], number[]];
      up.forEach((x, k) => expect(x).toBeCloseTo(-down[k]!, 9));
      expect(Math.abs(up[0]! * s.along.x + up[2]! * s.along.z)).toBeGreaterThan(0.95);
    }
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

  // Every building along the deptak, not the cell's alone.
  const deptak = [...entries.buildings.entries()].filter(([, e]) => e.at.x > 215 && e.at.x < 440 && e.at.z > -125 && e.at.z < -40).map(([id, e]) => facadeFrame(entries.building(id, e), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt));
  const alongIt = () => deptak.map((f) => ({ f, own: findSpans(f, entries.acrossAt, entries.drawnGround) }));

  it("hang down the deptak in two threes, 12 to 13 m apart, a line under ten metres and over nine from walls that are higher, and none by chance between them", () => {
    const all = alongIt().map(({ f, own }) => ({ f, own, got: curtainSpans(f, own, entries.acrossAt, entries.drawnGround) }));
    const rows = all.flatMap(({ got }) => got.filter((s) => s.row !== undefined));
    // Nothing hangs over a square wider than 34 m, and the widest street of these comes near it.
    const widest = Math.max(...all.flatMap(({ own }) => own.map((s) => s.width)));
    expect(widest).toBeLessThanOrEqual(34);
    expect(widest).toBeGreaterThan(20);
    expect(rows).toHaveLength(CURTAIN_ROWS.length);
    for (const { at, high } of CURTAIN_ROWS) {
      const s = rows.find((x) => Math.hypot((x.a.x + x.b.x) / 2 - at.x, (x.a.z + x.b.z) / 2 - at.z) < 3)!;
      expect(s, `${at.x}`).toBeDefined();
      const c = spanNeon(s, false)!;
      const street = entries.drawnGround((s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2)!;
      expect(c.y - street).toBeCloseTo(high, 9);
      expect(high).toBeGreaterThanOrEqual(9.4);
      expect(high).toBeLessThanOrEqual(9.8);
      expect(c.off).toBe(0);
      // The first of a three has all four colours, the second turquoise and violet, the third violet and magenta: the rows stand apart in depth.
      const nth = CURTAIN_ROWS.findIndex((r) => r.at === at) % 3;
      expect(c.colors).toEqual([[...ROD_COLORS], ["#00e5ff", "#b46cff"], ["#b46cff", "#ff2e88"]][nth]);
      // No rod nearer than 1.75 m to a wall, and none as far as a step more off it.
      for (const left of [c.rods[0]!.t, s.width - c.rods.at(-1)!.t]) {
        expect(left, `${at.x}`).toBeGreaterThanOrEqual(1.75 - 1e-9);
        expect(left, `${at.x}`).toBeLessThan(1.75 + 0.45);
      }
      // Both houses' walls are there for its ends.
      expect(c.y, `${at.x}`).toBeLessThan(s.top - 0.2);
      expect(c.rods.length).toBeGreaterThan(20);
      expect(spanNeon(s, true)).toBeNull();
    }
    for (const k of [0, 1, 3, 4]) {
      const [p, q] = [CURTAIN_ROWS[k]!.at, CURTAIN_ROWS[k + 1]!.at];
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(12);
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(13.6);
    }
    // Neither over the clinic's crossing nor anywhere else on that stretch does chance hang one; past it it does, as before.
    const chance = all.flatMap(({ own, got }) => own.map((s) => ({ s, kept: got.includes(s) }))).filter(({ s }) => spanNeon(s, false));
    const over = ({ s }: (typeof chance)[number], x0: number, x1: number) => { const [x, z] = [(s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2]; return x > x0 && x < x1 && z < -60 && z > -104; };
    expect(chance.filter((c) => over(c, 250, 410)).length).toBeGreaterThan(3);
    for (const c of chance.filter((x) => over(x, 250, 410))) expect(c.kept, `${c.s.a.x} ${c.s.a.z}`).toBe(false);
    expect(chance.filter((c) => c.kept).length).toBeGreaterThan(2);
    // The rows stand for their own street alone: in the lane twenty metres south of them chance hangs what it hung.
    const lane = chance.filter(({ s }) => Math.hypot((s.a.x + s.b.x) / 2 - 363, (s.a.z + s.b.z) / 2 + 114) < 4);
    expect(lane.map((c) => c.kept)).toEqual([true]);
    // Seven metres to either side of the line through them, and no further: a span of its own moved across it.
    const { f, own } = all.find(({ got }) => got.some((s) => s.row !== undefined))!;
    const { at } = CURTAIN_ROWS[1]!;
    const moved = (aside: number): boolean => {
      const s = { ...own[0]!, a: { x: at.x, z: at.z + aside - 5 }, b: { x: at.x, z: at.z + aside + 5 } };
      return curtainSpans(f, [s], entries.acrossAt, entries.drawnGround).includes(s);
    };
    expect([-7.3, -6.7, 0, 6.7, 7.3].map(moved)).toEqual([true, false, false, false, true]);
  });

  const rowsOf = () => alongIt().flatMap(({ f, own }) => curtainSpans(f, own, entries.acrossAt, entries.drawnGround)).filter((s) => s.row !== undefined);
  /** A span's point across it and along the street (m). */
  const flat = (s: Span, p: { readonly x: number; readonly z: number }) => {
    const [ex, ez] = [(s.b.x - s.a.x) / s.width, (s.b.z - s.a.z) / s.width];
    return { t: (p.x - s.a.x) * ex + (p.z - s.a.z) * ez, along: (p.x - s.a.x) * -ez + (p.z - s.a.z) * ex };
  };

  it("cut through no sign on the deptak's walls: every row's rods clear of the blades and the banners by it", () => {
    const sink = new MeshSink();
    planCanyonSigns(sink, deptak, alongIt().flatMap(({ own }) => own), false, true, []);
    let by = 0;
    for (const s of rowsOf()) {
      const { rods } = spanNeon(s, false)!;
      for (let q = 0; q + 3 < sink.vertexCount; q += 4) {
        const kind = sink.uvs2[q * 2 + 1]!;
        if (kind !== MAP_SIGN_KIND.ad && kind !== MAP_SIGN_KIND.blade) continue;
        const pts = [0, 1, 2, 3].map((k) => ({ ...flat(s, { x: sink.positions[(q + k) * 3]!, z: sink.positions[(q + k) * 3 + 2]! }), y: sink.positions[(q + k) * 3 + 1]! }));
        const [t0, t1] = [Math.min(...pts.map((p) => p.t)), Math.max(...pts.map((p) => p.t))];
        const [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
        // A sign on a wall by this row, a metre and a half before or behind it; the wide screens over the shops are none.
        if (t1 - t0 > 2 || t1 < 0 || t0 > s.width || Math.min(...pts.map((p) => Math.abs(p.along))) > 1.5) continue;
        by++;
        for (const r of rods) if (r.top > y0 && r.top - r.long < y1) expect(r.t < t0 - 0.1 || r.t > t1 + 0.1, `${s.a.x} ${r.t} ${t0} ${t1}`).toBe(true);
      }
    }
    expect(by).toBeGreaterThan(2);
  });

  it("are not cut near their ends by the street's lantern cables, seen from the crossing: the first western row hangs before them", () => {
    const row = rowsOf().find((s) => Math.abs((s.a.x + s.b.x) / 2 - 279.2) < 3)!;
    const cables = alongIt().flatMap(({ own }) => own.flatMap((s) => spanCables(s, false, entries.drawnGround)));
    /** Of the rods seen from so far up the street, how many a cable before them cuts within 45 cm of their lower end; the row moved `dx` metres along x. */
    const cut = (dx: number): number => {
      const s = { ...row, a: { x: row.a.x + dx, z: row.a.z - dx * 0.3 }, b: { x: row.b.x + dx, z: row.b.z - dx * 0.3 } };
      const { rods } = spanNeon(s, false)!;
      let [tails, all] = [0, 0];
      for (const d of [8, 10, 13, 16, 20, 25]) {
        const eye = { x: 278 + d * 0.95, y: 1.3, z: -75.5 - d * 0.35 };
        for (const r of rods) {
          all++;
          const e = curtainPoint(s, 0, r.t, 0);
          const side = (q: { x: number; z: number }) => (e.x - eye.x) * (q.z - eye.z) - (e.z - eye.z) * (q.x - eye.x);
          const over = cables.some((c) => {
            const [s0, s1] = [side(c.a), side(c.b)];
            if (s0 * s1 > 0) return false;
            const q = cablePoint(c, s0 / (s0 - s1));
            const k = ((q.x - eye.x) * (e.x - eye.x) + (q.z - eye.z) * (e.z - eye.z)) / ((e.x - eye.x) ** 2 + (e.z - eye.z) ** 2);
            const tail = eye.y + (q.y - eye.y) / k - (r.top - r.long);
            return k > 0 && k < 1 && tail > 0 && tail < Math.min(0.45, r.long);
          });
          if (over) tails++;
        }
      }
      return tails / all;
    };
    expect(cut(0)).toBeLessThan(0.22);
    // Where it hung before, 1.2 m further off, half of them were.
    expect(cut(-1.2)).toBeGreaterThan(0.4);
  });

  /** A rod's pixel: as the vertex stage puts its corner out, and as the fragment stage lights it, both run from the shaders' own text. */
  const stage = {
    corner: (position: readonly number[], normal: readonly number[], up: number, eye: readonly number[], meta: readonly number[] = [ROD_SEED, MAP_SIGN_KIND.tube]) => {
      const { out } = glslProgram(MAP_SIGNS_VERTEX).call("main", [], {
        position: [...position], normal: [...normal], color: [1, 1, 1, 1], uv: [0, up], uv2: [...meta], uv3: [0, 0], cameraPosition: [...eye], viewProjection: 1,
        gl_Position: [0, 0, 0, 0], vUV: [0, 0], vColor: [0, 0, 0, 0], vMeta: [0, 0], vWorld: [0, 0, 0], vFacing: 0, vRod: 0, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0],
      });
      return { at: out["gl_Position"] as number[], rod: out["vRod"] as number, across: out["vAcross"] as number };
    },
    light: (color: readonly number[], rod: number, over: Record<string, Value> = {}, defines: readonly string[] = []) => glslProgram(MAP_SIGNS_FRAGMENT, defines, { texture2D: () => [0, 0, 0, 0] }).call("main", [], {
      vUV: [0.5, 0.5], vColor: [...color, 1.2], vMeta: [ROD_SEED, 3], vWorld: [0, 5, 0], vFacing: 1, vRod: rod, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 1.6, 8], time: 0, intensity: 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0,
      gl_FragColor: [0, 0, 0, 0], neonA: [1, 0.31, 0.66], neonB: [0.63, 0.42, 1], neonShare: DUSK_LOOK.neon.share, neonGain: DUSK_LOOK.neon.gain, ...over,
    }).out["gl_FragColor"] as number[],
  };

  it("are two pixels wide from afar, put out along the rod's own rim by the shader itself", () => {
    const sink = signs([hung[0]!], true);
    const rod = spanNeon(hung[0]!, false)!.rods[0]!;
    const mid = curtainPoint(hung[0]!, spanNeon(hung[0]!, false)!.off, rod.t, 0);
    const pixel = 0.0014;
    const twelve = tubes(sink).slice(0, 12);
    /** The rod as it is drawn from `dist` metres: how far each corner stands from its middle over the 5 cm it is built with. */
    const seen = (dist: number) => twelve.map((v) => {
      const p = [0, 1, 2].map((k) => sink.positions[v * 3 + k]!);
      const { at, rod: wide, across } = stage.corner(p, [0, 1, 2].map((k) => sink.normals[v * 3 + k]!), sink.uvs[v * 2 + 1]!, [p[0]! + dist * 0.6, p[1]!, p[2]! + dist * 0.8]);
      const [bx, bz] = [p[0]! - mid.x, p[2]! - mid.z];
      const [dx, dz] = [at[0]! - mid.x, at[2]! - mid.z];
      return { wide, across, lean: (bz * 0.6 - bx * 0.8) / 0.05, times: Math.hypot(dx, dz) / Math.hypot(bx, bz), aside: Math.abs(dx * bz - dz * bx) / Math.hypot(bx, bz), rise: at[1]! - p[1]! };
    });
    // Closer than three pixels wide it gets a rim of light round it, half its radius out where it is four and more.
    for (const c of seen(19)) expect(c.wide).toBe(1);
    for (const [dist, rim] of [[24, 1], [34, 1], [38, 1], [50, 1], [80, 1], [150, 1]] as const) for (const c of seen(dist)) {
      // Two pixels across, or its own ten centimetres; every corner straight out from the rod's middle, not a hair aside.
      expect(c.wide, `${dist}`).toBeCloseTo(Math.max(1, (dist * pixel * 2) / 0.1), 6);
      expect(c.times, `${dist}`).toBeCloseTo(c.wide * rim, 2);
      // The fragment stage is told how far aside of the rod's middle the eye sees the corner, in the rod's own radii as drawn.
      expect(c.across, `${dist}`).toBeCloseTo(c.lean * rim, 1);
      expect(c.aside).toBeLessThan(1e-7);
      expect(c.rise).toBe(0);
    }
    expect(seen(34).every((c) => c.times === 1 || Math.abs(c.times - 1) < 1e-9)).toBe(true);
    // Close by the outer two of its three corners go out to its full width on both hands, whichever way it is seen, its third stays between them.
    const mids = { x: 4, z: -7 };
    for (let turn = 0; turn < 360; turn += 15) for (const [dist, rim] of [[6, 1.5], [17.5, 1.5], [18.4, 1.481], [0.1 / 0.0014 / 3.5, 1.25]] as const) {
      const [ex, ez] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
      const across = [0, 1, 2].map((i) => {
        const [a, n] = [(i / 3) * Math.PI * 2, ((i + 0.5) / 3) * Math.PI * 2];
        const at = [mids.x + Math.cos(a) * 0.05, 3, mids.z + Math.sin(a) * 0.05];
        // The first corner of the side it begins: that side's normal, and the lower end of its light's run across.
        const c = stage.corner(at, [Math.cos(n), 0, Math.sin(n)], 0, [mids.x + ex * dist, 3, mids.z + ez * dist]);
        const drawn = ((c.at[2]! - mids.z) * ex - (c.at[0]! - mids.x) * ez) / 0.05;
        expect(drawn, `${turn} ${dist} ${i}`).toBeCloseTo(c.across, 1);
        return c.across;
      }).sort((p, q) => p - q);
      if (rim < 1.3) continue;
      expect(across[0]!, `${turn} ${dist}`).toBeCloseTo(-rim, 1);
      expect(across[2]!, `${turn} ${dist}`).toBeCloseTo(rim, 1);
      expect(Math.abs(across[1]!), `${turn} ${dist}`).toBeLessThan(rim * 0.6);
    }
    // Any other tube stays where it is built, whichever of the two numbers is not a rod's.
    for (const meta of [[ROD_SEED - 1, MAP_SIGN_KIND.tube], [ROD_SEED + 1, MAP_SIGN_KIND.tube], [ROD_SEED, MAP_SIGN_KIND.tube - 1], [ROD_SEED, MAP_SIGN_KIND.tube + 1], [0, MAP_SIGN_KIND.tube]]) {
      const { at, rod: wide } = stage.corner([1, 2, 3], [0, 0, 1], 1, [1, 2, 200], meta);
      expect([at.slice(0, 3), wide]).toEqual([[1, 2, 3], 0]);
    }
  });

  it("are told to the card in its own numbers: a whole one without its point stops the program, and the game with it", () => {
    const bare = /(?<![\w.])\d+(?![\w.])/g;
    expect("a * 2 / 0.1".match(bare)).toEqual(["2"]);
    expect(MAP_SIGNS_VERTEX.replace(/\/\/.*|\/\*[^]*?\*\//g, "").match(bare)).toBeNull();
    const rods = MAP_SIGNS_FRAGMENT.split("\n").filter((l) => /vRod|vAcross|\bown\b|\bnow\b|\boff\b|\bfull\b|\blamp\b/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    expect(MAP_SIGNS_FRAGMENT).toContain("min(a, 1.0)");
    expect(rods.split("\n").length).toBeGreaterThan(8);
    expect(rods.match(bare)).toBeNull();
  });

  /** Far enough for a rod to be a stripe of its own colour, and close enough for it to be a tube of light with a white core. */
  const [AFAR, CLOSE] = [{ cameraPosition: [0, 5, 30] }, { cameraPosition: [0, 5, 8] }];

  it("burn in their own four colours at night, no part of them past white, and fainter as they are drawn wider", () => {
    const four = ROD_COLORS.map((h) => hexColor(h).slice(0, 3) as number[]);
    const [least, most] = [(c: readonly number[]) => Math.min(...c.slice(0, 3)), (c: readonly number[]) => Math.max(...c.slice(0, 3))];
    for (const c of four) {
      const now = stage.light(c, 1, AFAR, [DUSK]);
      expect(most(now)).toBeLessThanOrEqual(1);
      expect(most(now)).toBeGreaterThan(0.93);
      // As clear a hue as its own: the grey in it does not grow over the grey it has.
      expect(least(now)).toBeCloseTo(least(c), 6);
      // Green stays the green it is: with a little of the violet it was turquoise, and the row all pink and turquoise.
      if (c[1]! > c[0]! && c[1]! > c[2]!) {
        now.slice(0, 3).forEach((x, k) => expect(x).toBeCloseTo(c[k]!, 6));
        continue;
      }
      // A quarter of the way to the nearer of its district's two, then as clear as it was.
      const to = [[1, 0.31, 0.66], [0.63, 0.42, 1]].sort((p, q) => Math.hypot(...p.map((x, k) => x - c[k]!)) - Math.hypot(...q.map((x, k) => x - c[k]!)))[0]!;
      const leant = c.map((x, k) => x + (to[k]! - x) * 0.25);
      leant.forEach((x, k) => expect(now[k]!).toBeCloseTo(least(c) + ((x - least(leant)) * (most(c) - least(c))) / (most(leant) - least(leant)), 4));
      expect(Math.hypot(...now.slice(0, 3).map((x, k) => x - c[k]!))).toBeGreaterThan(0.01);
    }
    // No two of them are one colour from the street.
    const lit = four.map((c) => stage.light(c, 1, AFAR, [DUSK]).slice(0, 3));
    lit.forEach((a, i) => lit.slice(i + 1).forEach((b) => expect(Math.hypot(...a.map((x, k) => x - b[k]!))).toBeGreaterThan(0.45)));
    // Full while the gain is over what the widening takes, then as much fainter as it is wider.
    const cyan = four[0]!;
    const [at1, at2, at4] = [1, 2, 4].map((rod) => most(stage.light(cyan, rod, AFAR, [DUSK]))) as [number, number, number];
    expect(at1).toBeCloseTo(1, 6);
    expect(at2 / at4).toBeCloseTo(2, 6);
    expect(at2).toBeGreaterThan(0.75);
    expect(at2).toBeLessThan(1);
    expect(most(stage.light(cyan, 2, AFAR)) * 2).toBeCloseTo(most(stage.light(cyan, 0, AFAR)), 6);
    expect(ROD_LOOK.most).toBe(1);
    // A tube that is no rod is not held down.
    expect(most(stage.light(cyan, 0, AFAR, [DUSK]))).toBeGreaterThan(1.5);
  });

  it("have a white core in a soft rim of their colour where they are wider than three pixels, and one clean colour where they are not", () => {
    const green = hexColor(ROD_COLORS[3]).slice(0, 3) as number[];
    const at = (across: number, over: Record<string, Value>, more: Record<string, Value> = {}) => stage.light(green, 1, { vAcross: across, ...over, ...more }, [DUSK]).slice(0, 3);
    // Three fifths of the way to white along the middle, its own colour from seven tenths of its radius out.
    at(0, CLOSE).forEach((x, k) => expect(x).toBeCloseTo(green[k]! + (1 - green[k]!) * 0.6, 6));
    for (const s of [-1, 1]) {
      at(s * 0.7, CLOSE).forEach((x, k) => expect(x).toBeCloseTo(green[k]!, 6));
      expect(at(s * 0.45, CLOSE)[0]!).toBeCloseTo(green[0]! + (1 - green[0]!) * 0.3, 2);
      // The rim dies softly, of one colour: full at 0.7, half at 1.1, nothing at a radius and a half.
      const rim = [0.75, 0.9, 1.1, 1.3, 1.5].map((r) => at(s * r, CLOSE));
      rim.forEach((c, i) => i && expect(c[1]!).toBeLessThan(rim[i - 1]![1]!));
      expect(rim[2]![1]! / green[1]!).toBeCloseTo(0.5, 6);
      expect(rim[2]![0]! / rim[2]![1]!).toBeCloseTo(green[0]! / green[1]!, 6);
      expect(rim[4]![1]!).toBeCloseTo(0, 6);
    }
    // By its width in pixels: from three on, in full from four.
    const white = (px: number) => at(0, { cameraPosition: [0, 5, 0.1 / 0.0014 / px] })[0]!;
    expect(white(2.95)).toBeCloseTo(green[0]!, 6);
    expect(white(3.5)).toBeCloseTo((white(2.95) + white(4.1)) / 2, 2);
    expect(white(4.1)).toBeCloseTo(white(9), 6);
    expect(at(1, AFAR)[1]!).toBeCloseTo(green[1]!, 6);
    // By day no core: the glass of one colour from edge to edge, and nothing past it.
    const noon = { intensity: 0.5, neonGain: 1 };
    const [mid, edge, past] = [0, 0.9, 1.1].map((r) => at(r, CLOSE, noon));
    edge!.forEach((x, k) => expect(x).toBeCloseTo(mid![k]!, 6));
    expect(mid![0]! / mid![1]!).toBeCloseTo(green[0]! / green[1]!, 6);
    expect(past![1]!).toBeCloseTo(0, 6);
  });

  it("are tubes of coloured glass by day: a third over a tube that is out, and no brighter than at night", () => {
    const day = { intensity: 0.5, neonGain: 1, ...AFAR };
    const cyan = hexColor(ROD_COLORS[0]).slice(0, 3);
    const [rod, tube] = [stage.light(cyan, 1, day)[2]!, stage.light(cyan, 0, day)[2]!];
    expect(rod / tube).toBeGreaterThan(1.2);
    expect(rod / tube).toBeLessThan(1.4);
    // By night the glass adds nothing of its own, and between the two it goes by degrees.
    expect(stage.light(cyan, 4, { neonGain: 1, ...AFAR })[2]! * 4).toBeCloseTo(stage.light(cyan, 0, { neonGain: 1, ...AFAR })[2]!, 6);
    const dusk = stage.light(cyan, 4, { intensity: 0.75, neonGain: 1, ...AFAR })[2]! * 4 / stage.light(cyan, 0, { intensity: 0.75, neonGain: 1, ...AFAR })[2]!;
    expect(dusk).toBeCloseTo(1.15, 6);
  });

  it("keep off a place of remembrance as every neon does", () => {
    const s = hung[0]!;
    const at = curtainPoint(s, spanNeon(s, false)!.off, s.width * 0.95, 0);
    const by = (p: { x: number; z: number }) => spanNeon({ ...s, remembrance: [{ name: "a stone", x0: p.x, x1: p.x, z0: p.z, z1: p.z }] } as unknown as Span, false);
    expect(by(at)).toBeNull();
    // By either wall as over the middle of the street: the whole line keeps off it. A street away it hangs.
    for (const t of [0, 0.5, 1]) expect(by(curtainPoint(s, spanNeon(s, false)!.off, s.width * t, 0)), `${t}`).toBeNull();
    // Behind either house, near its own wall and over the clearance from the middle of the street, it is still in the line's way; past the clearance from the wall it is not.
    const off = spanNeon(s, false)!.off;
    for (const [near, far] of [[-MEMORIAL_CLEAR + 1, -MEMORIAL_CLEAR - 1], [s.width + MEMORIAL_CLEAR - 1, s.width + MEMORIAL_CLEAR + 1]] as const) expect([by(curtainPoint(s, off, near, 0)), by(curtainPoint(s, off, far, 0)) === null]).toEqual([null, false]);
    expect(by(curtainPoint(s, 200, 0, 0))).not.toBeNull();
  });

  it("are not in the game without the parameter: today's curtain is as it was", () => {
    let n = 0;
    for (const s of spans) {
      const line = spanCurtain(s, false);
      const now = tubes(signs([s], false));
      expect(now.length).toBe(line ? 8 * Math.ceil((line.to - line.from) / 0.45 - 1e-9) : 0);
      if (line) n++;
      if (line) expect(line.drop).toBe(4.4);
    }
    expect(n).toBeGreaterThan(5);
  });

  it("are in the low patrols' air as they are drawn: the box from the first rod to the last, down to the lowest", () => {
    const near = WORLD_SCENERY.map((s, i) => ({ s, i })).filter(({ s }) => s.view.kind === "building" && Math.hypot(s.at.x - 320, s.at.z + 82) < 60);
    const air = (facades: boolean) => patrolWorldOf(near.map(({ s }) => s), [[{ x: 280, z: -82 }, { x: 360, z: -84 }]], groundY, () => false, surfaceY, (i) => worldSceneryId(near[i]!.i), facades).air.prisms;
    // Without the boxes of the fixed lantern cables (P3b-3), which have a test of their own (`lantern-look.test.ts`).
    const lines = new Set(lineBoxes(() => true).map((p) => JSON.stringify(p)));
    const [today, full] = [air(false), air(true).filter((p) => !lines.has(JSON.stringify(p)))];
    const flat = (p: (typeof today)[number]) => JSON.stringify([p.ring.map((q) => [q.x.toFixed(3), q.z.toFixed(3)]), p.bottom.toFixed(3), p.top.toFixed(3)]);
    const fresh = full.filter((p) => !new Set(today.map(flat)).has(flat(p)));
    expect(fresh.length).toBeGreaterThan(2);
    for (const p of fresh) {
      expect(p.top - p.bottom).toBeGreaterThan(1);
      expect(p.top - p.bottom).toBeLessThan(1.25 * 4.6 + 0.4);
    }
    // Over the street as it is drawn: a metre and a half higher, their lowest ends come up with it.
    const east = WORLD_SCENERY.map((s, i) => ({ s, i })).filter(({ s }) => s.view.kind === "building" && Math.hypot(s.at.x - 378, s.at.z + 97) < 60);
    const over = (rise: number) => patrolWorldOf(east.map(({ s }) => s), [[{ x: 360, z: -90 }, { x: 410, z: -98 }]], groundY, () => false, (x, z) => surfaceY(x, z) + rise, (i) => worldSceneryId(east[i]!.i), true).air.prisms.filter((p) => !lines.has(JSON.stringify(p)));
    const at = (p: (typeof today)[number]) => [p.ring.reduce((sum, q) => sum + q.x / p.ring.length, 0), p.ring.reduce((sum, q) => sum + q.z / p.ring.length, 0)] as const;
    const rowOf = (ps: ReturnType<typeof over>) => ps.filter((p) => p.top - p.bottom > 1 && p.top - p.bottom < 7 && Math.hypot(at(p)[0] - CURTAIN_ROWS[0]!.at.x, at(p)[1] - CURTAIN_ROWS[0]!.at.z) < 3);
    const [low, high] = [rowOf(over(0)), rowOf(over(1.5))];
    expect([low.length, high.length]).toEqual([1, 1]);
    expect(high[0]!.top - low[0]!.top).toBeCloseTo(1.5, 6);
    // As long as from its first rod to its last and ten centimetres past both, twenty thick: the rods' five and the line's sway.
    const [r0, r1, r2] = low[0]!.ring as [{ x: number; z: number }, { x: number; z: number }, { x: number; z: number }];
    const [long, thick] = [Math.hypot(r1.x - r0.x, r1.z - r0.z), Math.hypot(r2.x - r1.x, r2.z - r1.z)];
    expect(thick).toBeCloseTo(0.2, 6);
    const row = alongIt().flatMap(({ f, own }) => curtainSpans(f, own, entries.acrossAt, entries.drawnGround)).find((s) => s.row !== undefined && Math.abs((s.a.x + s.b.x) / 2 - CURTAIN_ROWS[0]!.at.x) < 3)!;
    const { rods: its } = spanNeon(row, false)!;
    expect(long).toBeCloseTo(its.at(-1)!.t - its[0]!.t + 0.2, 1);
    // Every curtain about, a row or chance's, is there where its rods hang: its middle, its line and its lowest end.
    const told = alongIt().flatMap(({ f, own }) => curtainSpans(f, own, entries.acrossAt, entries.drawnGround)).flatMap((s) => { const c = spanNeon(s, false); return c && [[370, -104, 16], [309.6, -53.8, 3]].some(([x, z, d]) => Math.hypot((s.a.x + s.b.x) / 2 - x!, (s.a.z + s.b.z) / 2 - z!) < d!) ? [{ s, c }] : []; });
    // Off its span's middle along a street to the south and along one to the west: neither share of the way is lost.
    for (const k of ["x", "z"] as const) expect(told.some(({ s, c }) => s.row === undefined && Math.abs(s.along[k] * c.off) > 0.5), k).toBe(true);
    expect(told.some(({ s }) => s.row !== undefined)).toBe(true);
    const boxes = [...over(0), ...full].filter((p) => p.top - p.bottom > 1 && p.top - p.bottom < 7);
    for (const { s, c } of told) {
      const mid = curtainPoint(s, c.off, (c.rods[0]!.t + c.rods.at(-1)!.t) / 2, c.y);
      const box = [...boxes].sort((p, q) => Math.hypot(at(p)[0] - mid.x, at(p)[1] - mid.z) - Math.hypot(at(q)[0] - mid.x, at(q)[1] - mid.z))[0]!;
      expect(Math.hypot(at(box)[0] - mid.x, at(box)[1] - mid.z), `${mid.x} ${mid.z}`).toBeLessThan(0.25);
      expect(Math.abs(box.top - c.y)).toBeLessThan(0.1);
      expect(Math.abs(box.bottom - Math.min(...c.rods.map((r) => r.top - r.long)))).toBeLessThan(0.1);
    }
    expect(high[0]!.bottom - low[0]!.bottom).toBeCloseTo(1.5, 6);
    for (const s of hung) {
      const c = spanCurtain(s, false, true)!;
      const { rods, y } = spanNeon(s, false)!;
      expect(c.y - c.drop).toBeCloseTo(Math.min(...rods.map((r) => r.top - r.long)), 9);
      expect([c.y, c.from, c.to]).toEqual([y, rods[0]!.t, rods.at(-1)!.t]);
    }
  });
});
