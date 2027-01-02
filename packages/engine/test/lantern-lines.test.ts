import { describe, expect, it } from "vitest";
import { type Span, type SpanCable, cablePoint, findSpans, offBoard, spanCables, spanLanterns } from "../src/renderer/mapcity/canyon-plan";
import { upperGlass } from "../src/renderer/mapcity/facade2077/window-grid";
import { isLandmarkFrame } from "../src/renderer/mapcity/landmarks";
import { HOOK, LANTERN, LANTERN_COLORS, LANTERN_FANS, LANTERN_MAST, LINE_SAG, STREET_CABLES, lanternSpots, lineCable, quietSpans, streetLanterns } from "../src/renderer/mapcity/lantern-lines";
import { CURTAIN_ROWS, onStretch } from "../src/renderer/mapcity/neon-curtain";
import { planNearSuper } from "../src/renderer/mapcity/superstructure";
import { MeshSink, type Vec } from "../src/renderer/mesh-sink";
import { Soup, deptakFrames, deptakThings } from "./deptak-fixture";
import { clinicCell } from "./facade2077-fixture";
import { houses } from "./superstructure-kinds";

/** The fans of lantern cables down the deptak of the full look (ADR-0143 P3b-3): laid out as in the sketch, held to the city as it is drawn. */

const { entries } = clinicCell();
const frames = deptakFrames();
const ground = entries.drawnGround;
const along = (c: SpanCable, step = 0.12): Vec[] => {
  const n = Math.ceil(Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z) / step);
  return Array.from({ length: n + 1 }, (_, i) => cablePoint(c, i / n));
};
const apart = (p: Vec, q: Vec): number => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

describe("the fans of lanterns over the deptak (ADR-0143 P3b-3)", () => {
  it("stand in fifteen fans as in the sketch: three cables to each, a fourth bare one by the crossing, from one stretch of the northern fronts to southern ones ever farther along", () => {
    expect(LANTERN_FANS.map((f) => f.x)).toEqual([246, 256, 266, 276, 286, 296, 304, 313, 323, 333, 346, 357, 369, 384, 402]);
    for (const { x, cables } of LANTERN_FANS) {
      const crossing = x > 300 && x < 340;
      // At 286 the crown of a tree stands where one of the three would hang.
      expect(cables.length, `${x}`).toBe(x === 286 ? 2 : crossing ? 4 : 3);
      expect(cables.map((c) => c[6] === null), `${x}`).toEqual(cables.map((_, i) => i === 3));
      const [from, to] = [cables.map((c) => c[0]), cables.map((c) => c[3])];
      expect(Math.max(...from) - Math.min(...from), `${x}`).toBeLessThan(3.2);
      to.slice(1, 3).forEach((b, i) => expect(b - to[i]!, `${x}`).toBeGreaterThan(3));
      // Three and more colours never on two cables of a fan alike.
      const own = cables.flatMap((c) => c[6] ?? []);
      expect(new Set(own).size, `${x}`).toBe(own.length);
    }
    expect(STREET_CABLES).toHaveLength(48);
    expect(new Set(STREET_CABLES.flatMap((c) => c.lanterns ?? []))).toEqual(new Set(LANTERN_COLORS));
  });

  it("sag by 35 cm and 3.5% of their length, none longer than 34 m, tied 5.6 to 9.2 m over the street", () => {
    for (const c of STREET_CABLES) {
      const long = apart(c.a, c.b);
      expect(long).toBeLessThan(34);
      expect(c.sag).toBeCloseTo(0.35 + 0.035 * long, 9);
      for (const e of [c.a, c.b]) {
        const over = e.y - ground(e.x, e.z + (e === c.a ? -2 : 2))!;
        expect(over, `${e.x}`).toBeGreaterThan(5.6);
        expect(over, `${e.x}`).toBeLessThan(9.25);
      }
    }
    expect([LINE_SAG.least, LINE_SAG.share]).toEqual([0.35, 0.035]);
  });

  it("carry a lantern of 23 by 31 cm every 1.55 m, the first 0.8 m from the northern hook but on two cables, which hang clear of the mural and of CEBULARZ so, its middle 27 cm under the cable, and tell where each hangs and its colour", () => {
    expect([LANTERN.wide, LANTERN.high]).toEqual([0.23, 0.31]);
    expect(STREET_CABLES.flatMap((c, i) => (c.first === 0.8 ? [] : [[i, c.first]]))).toEqual([[14, 1.575], [29, 1]]);
    let all = 0;
    for (const c of STREET_CABLES) {
      const spots = lanternSpots(c);
      if (c.lanterns === null) { expect(spots).toEqual([]); continue; }
      const line = along(c, 0.01);
      const run = [0];
      line.slice(1).forEach((p, i) => run.push(run[i]! + apart(p, line[i]!)));
      const total = run.at(-1)!;
      const at = spots.map((s) => {
        let best = 0;
        line.forEach((p, i) => { if (Math.hypot(p.x - s.x, p.z - s.z) < Math.hypot(line[best]!.x - s.x, line[best]!.z - s.z)) best = i; });
        expect(line[best]!.y - s.y).toBeCloseTo(0.27, 2);
        return run[best]!;
      });
      at.forEach((s, i) => expect(s).toBeCloseTo(c.first + 1.55 * i, 1));
      const left = total - at.at(-1)!;
      expect(left).toBeGreaterThan(0.6 - 0.02);
      expect(left).toBeLessThan(0.6 + 1.55 + 0.02);
      all += spots.length;
    }
    const told = streetLanterns();
    expect(told).toHaveLength(all);
    expect(all).toBeGreaterThan(550);
    expect(told.slice(0, 2).map((l) => l.color)).toEqual([STREET_CABLES[0]!.lanterns, STREET_CABLES[0]!.lanterns]);
    expect(told[0]!.at).toEqual(lanternSpots(STREET_CABLES[0]!)[0]);
  });

  /** Where nothing is tied: a landmark, and a church, one with a recipe of its own or not. */
  const spared = (f: (typeof frames)[number]): boolean => isLandmarkFrame(f) || f.b.use === "church";

  it("are tied by hooks to the drawn fronts, on their plaster under the eaves and 30 cm off every window, none on a landmark nor a church nor within 4 m of one, but the last fan to its mast", () => {
    const walls = frames.flatMap((f) => f.walls.map((w) => ({ f, w, glass: isLandmarkFrame(f) ? [] : upperGlass(f, w) })));
    const off = ({ w }: (typeof walls)[number], e: Vec) => {
      const u = Math.max(0, Math.min(w.length, ((e.x - w.a.x) * (w.b.x - w.a.x) + (e.z - w.a.z) * (w.b.z - w.a.z)) / w.length));
      return { u, d: Math.hypot(w.a.x + ((w.b.x - w.a.x) * u) / w.length - e.x, w.a.z + ((w.b.z - w.a.z) * u) / w.length - e.z) };
    };
    expect(walls.some(({ f }) => isLandmarkFrame(f))).toBe(true);
    expect(walls.some(({ f }) => spared(f) && !isLandmarkFrame(f))).toBe(true);
    let masted = 0;
    for (const c of STREET_CABLES) for (const [i, e] of c.hooks.map((h) => h.at).entries()) {
      const { n } = c.hooks[i]!;
      const tied = i === 0 ? c.a : c.b;
      expect([tied.x - e.x, tied.y - e.y, tied.z - e.z]).toEqual([n.x * HOOK.reach, 0, n.z * HOOK.reach].map((v) => expect.closeTo(v, 9)));
      if (i === 0 && Math.abs(e.x - LANTERN_MAST.x) < 0.01) {
        expect([e.z, n.z]).toEqual([LANTERN_MAST.z - LANTERN_MAST.wide / 2, -1].map((v) => expect.closeTo(v, 6)));
        expect(e.y).toBeLessThan(LANTERN_MAST.top - 0.2);
        masted++;
        continue;
      }
      const near = walls.map((x) => ({ x, ...off(x, e) })).sort((p, q) => p.d - q.d);
      const { x: { f, w, glass }, u, d } = near[0]!;
      expect(d, `${e.x}`).toBeLessThan(0.02);
      expect([w.blind, spared(f)], `${e.x}`).toEqual([false, false]);
      expect(w.nx * n.x + w.nz * n.z, `${e.x}`).toBeGreaterThan(0.999);
      // The street's fronts: the northern end's looks south, the other's north.
      expect(i === 0 ? w.nz : -w.nz, `${e.x}`).toBeLessThan(-0.7);
      expect(e.y, `${e.x}`).toBeLessThan(f.eave - 0.55);
      const y = e.y - f.b.base;
      expect(Math.min(9, ...glass.map((g) => Math.hypot(Math.max(g.u0 - u, u - g.u1, 0), Math.max(g.y0 - y, y - g.y1, 0)))), `${e.x} ${e.y}`).toBeGreaterThan(0.3);
      expect(near.find((q) => spared(q.x.f))!.d, `${e.x}`).toBeGreaterThan(4);
    }
    expect(masted).toBe(3);
    // The mast stands on the paving, 0.5 to 1 m before the church's wall.
    const m = { x: LANTERN_MAST.x, y: 0, z: LANTERN_MAST.z };
    const wall = Math.min(...walls.filter(({ f }) => spared(f)).map((w) => off(w, m).d));
    expect(wall).toBeGreaterThan(0.5);
    expect(wall).toBeLessThan(1);
    // Its foot is in it, no deeper than its shoe is high, and its top a hand's breadth or two over the last hook.
    expect(ground(m.x, m.z)! - LANTERN_MAST.foot).toBeGreaterThan(0);
    expect(ground(m.x, m.z)! - LANTERN_MAST.foot).toBeLessThan(0.14);
    const last = Math.max(...STREET_CABLES.filter((c) => Math.abs(c.hooks[0].at.x - m.x) < 0.01).map((c) => c.a.y));
    expect(LANTERN_MAST.top - last).toBeGreaterThan(0.2);
    expect(LANTERN_MAST.top - last).toBeLessThan(0.6);
  });

  const { things, slots } = deptakThings(frames);
  const soup = new Soup(things, 3);
  /** The first thing wrong with a cable where it hangs: the street too near, or what it or its lanterns touch. */
  const fault = (c: SpanCable): string | null => {
    const spots = lanternSpots(c);
    const foot = c.lanterns === null ? 0.03 : LANTERN.hang + LANTERN.high / 2;
    const [ax, az] = [c.b.x - c.a.x, c.b.z - c.a.z];
    const by = (p: Vec, r: number) => soup.near(p, r) ?? (slots.some((s) => apart(s.at, p) < 0.5) ? "prop" : null);
    for (const p of along(c)) {
      const under = ground(p.x, p.z);
      if (under !== null && p.y - under < 3.5 + foot) return "street";
      // The first hand's breadth from either wall is its hook.
      const t = ((p.x - c.a.x) * ax + (p.z - c.a.z) * az) / Math.hypot(ax, az);
      if (Math.min(t, Math.hypot(ax, az) - t) < 0.16) continue;
      const hit = by(p, 0.08);
      if (hit) return hit;
    }
    for (const s of spots) for (const o of [-0.1, 0.1]) {
      const hit = by({ ...s, y: s.y + o }, 0.22);
      if (hit) return `lantern ${hit}`;
    }
    return null;
  };

  it("cut through nothing that stands or hangs there and keep 3.5 m over the paving: no sign, rod, bay, balcony, superstructure, crown of a tree, screen or lamp", { timeout: 20_000 }, () => {
    expect(STREET_CABLES.map(fault)).toEqual(STREET_CABLES.map(() => null));
    // Each of them is seen by the same check once a cable is moved into it.
    const first: SpanCable = STREET_CABLES[0]!;
    const moved = (c: SpanCable, x: number, y: number, z: number): SpanCable => ({ ...c, a: { x: c.a.x + x, y: c.a.y + y, z: c.a.z + z }, b: { x: c.b.x + x, y: c.b.y + y, z: c.b.z + z } });
    expect(fault(moved(first, 0, -3, 0))).toBe("street");
    const row = CURTAIN_ROWS[0]!.at;
    expect(fault({ ...first, a: { x: row.x, y: 8, z: row.z + 8 }, b: { x: row.x, y: 8, z: row.z - 8 } })).toMatch(/signs|lines/);
    const hits = new Set<string>();
    for (const c of STREET_CABLES) for (let d = -12; d <= 12; d += 3) hits.add(fault(moved(c, d, 0, 0))?.replace("lantern ", "") ?? "");
    for (const what of ["walls", "signs", "trees"]) expect(hits, what).toContain(what);
  });

  it("hang before neither the face, the throat nor the hand of the mural from fifteen metres to its east, nor before CEBULARZ from x 300 (G-2223)", () => {
    /** Which of the points an eye has behind a lantern, whose half is 14 cm wide across its corners and 20 cm high, or behind the cable itself. */
    const hidden = (c: SpanCable & { readonly first?: number }, e: Vec, points: readonly Vec[]): number =>
      points.filter((p) => Array.from({ length: 240 }, (_, i) => i / 240).some((t) => {
        const q = { x: e.x + (p.x - e.x) * t, y: e.y + (p.y - e.y) * t, z: e.z + (p.z - e.z) * t };
        return lanternSpots(c).some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 0.14 && Math.abs(s.y - q.y) < 0.2);
      })).length;
    const at = (x: number, y: number, z: number): Vec => ({ x, y, z });
    const mural = [at(324.03, 10.23, -72.5), at(323.91, 9.53, -72.5), at(325.93, 8.85, -72.5), at(326.19, 8.7, -72.5)];
    const board = [at(287.34, 12.48, -71.89), at(287.79, 12.84, -71.74), at(288.25, 13.19, -71.6), at(288.8, 13.58, -71.45)];
    for (const [eye, points] of [[at(336, 1.7, -83), mural], [at(333.5, 0.95, -84.3), mural], [at(300, 1.7, -83), board]] as const) expect(STREET_CABLES.map((c) => hidden(c, eye, points)), `${eye.x}`).toEqual(STREET_CABLES.map(() => 0));
    // Hung nearer to the hook or farther from it they would: the one the face or the hand, the other the board.
    const moved = (i: number, first: number): SpanCable & { first: number } => ({ ...STREET_CABLES[i]!, first });
    expect(hidden(moved(29, 0.8), at(336, 1.7, -83), mural)).toBeGreaterThan(0);
    expect(hidden(moved(29, 1.2), at(336, 1.7, -83), mural)).toBeGreaterThan(0);
    expect(hidden(moved(14, 1.2), at(300, 1.7, -83), board)).toBeGreaterThan(0);
  });

  it("hang no lower than 5.15 m (world y) from x 352 to 360, higher than they did", () => {
    const low = STREET_CABLES.filter((c) => c.hooks[0].at.x > 352 && c.hooks[0].at.x < 360).map((c) => Math.min(...along(c).map((p) => p.y)));
    expect(low).toHaveLength(6);
    low.forEach((y) => expect(y).toBeGreaterThan(5.15));
  });

  it("tie no cable of chance to the board over Neon Koi's windows: from there it goes up to 6.5 m (G-2214)", () => {
    const tied = (x: number, y: number, z = -94) => offBoard({ x, y, z });
    for (const [x, y, z] of [[311.3, 5.5, -94], [319, 5.5, -94], [315, 5.1, -94], [315, 6, -94], [315, 5.5, -93.8], [315, 5.5, -94.2]] as const) expect(tied(x, y, z), `${x} ${y} ${z}`).toEqual({ x, y: 6.5, z });
    for (const [x, y, z] of [[311.1, 5.5, -94], [319.2, 5.5, -94], [315, 4.9, -94], [315, 6.2, -94], [315, 5.5, -93.6], [315, 5.5, -94.4]] as const) expect(tied(x, y, z), `${x} ${y} ${z}`).toEqual({ x, y, z });
    // And so do the cables of every span of the map: none ends on it.
    const spans = frames.flatMap((f) => findSpans(f, entries.acrossAt));
    // Told from the one side of the street or from the other: either end may be the one at the board.
    const cables = [...spans, ...spans.map((s) => ({ ...s, a: s.b, b: s.a }))].flatMap((s) => spanCables(s, false, ground));
    const ends = cables.flatMap((c) => [c.a, c.b]);
    expect(ends.filter((e) => Math.abs(e.z + 94) < 0.3 && e.x > 311.2 && e.x < 319.1 && e.y > 5 && e.y < 6.1)).toEqual([]);
    for (const end of ["a", "b"] as const) expect(cables.filter((c) => c[end].y === 6.5).length, end).toBeGreaterThan(0);
  });

  it("keep off one another: no lantern in another nor on another's cable", () => {
    const lines = STREET_CABLES.map((c) => ({ spots: lanternSpots(c), line: along(c, 0.15) }));
    let [each, cord] = [Infinity, Infinity];
    lines.forEach((p, i) => lines.forEach((q, k) => {
      if (i === k) return;
      for (const s of p.spots) {
        if (k > i) for (const t of q.spots) each = Math.min(each, apart(s, t));
        for (const t of q.line) cord = Math.min(cord, apart(s, t));
      }
    }));
    expect(each).toBeGreaterThan(0.45);
    expect(cord).toBeGreaterThan(0.3);
  });

  it("stand for what chance hung over that stretch and nothing else: the spans off it keep their cables, those on it their boards and bridges", () => {
    const spans = frames.flatMap((f) => findSpans(f, entries.acrossAt));
    const quiet = quietSpans(spans);
    const cables = (s: (typeof spans)[number]) => spanCables(s, false, ground);
    let [gone, kept] = [0, 0];
    spans.forEach((s, i) => {
      if (onStretch(s)) { gone += cables(s).length; expect(cables(quiet[i]!)).toEqual([]); expect(quiet[i]).toEqual({ ...s, cableless: true }); }
      else { kept += cables(s).length; expect(quiet[i]).toBe(s); }
    });
    expect(gone).toBeGreaterThan(40);
    expect(kept).toBeGreaterThan(40);
  });

  it("take chance's cables off from x 247 to 412, within 7 m of the street's middle, and from no other span", () => {
    const quiet = (x: number, z: number) => quietSpans([{ a: { x, z: z - 9 }, b: { x, z: z + 9 } } as unknown as Span])[0]!.cableless ?? false;
    const [west, east] = [CURTAIN_ROWS[5]!.at, CURTAIN_ROWS[2]!.at];
    // The street's middle runs on past its last rows as it ran between the last two.
    const zAt = (x: number) => (x < 300 ? west.z + ((-72.1 - west.z) * (x - west.x)) / (266.3 - west.x) : east.z + ((east.z + 98) * (x - east.x)) / (east.x - 391));
    expect([246.9, 247.1, 411.9, 412.1].map((x) => quiet(x, zAt(x)))).toEqual([false, true, true, false]);
    expect([-7.1, -6.9, 6.9, 7.1].map((d) => quiet(west.x, west.z + d))).toEqual([false, true, true, false]);
  });

  it("leave the superstructures over the street in sight: less of them hidden than behind chance's cables, and no house's two points more", { timeout: 20_000 }, () => {
    const spans = frames.flatMap((f) => findSpans(f, entries.acrossAt)).filter(onStretch);
    type Hung = { readonly c: SpanCable; readonly spots: readonly Vec[]; readonly half: readonly [number, number] };
    const today: Hung[] = spans.flatMap((s) => spanCables(s, false, ground).map((c) => ({ c, spots: spanLanterns(s, c, 0.2), half: [0.12, 0.13] as const })));
    const fans: Hung[] = STREET_CABLES.map((c) => ({ c, spots: lanternSpots(c), half: [0.14, 0.17] as const }));
    const axis = [[247, -67], [266, -72], [278, -75.5], [322, -83.5], [378, -96.5], [391, -98], [412, -99]] as const;
    const zAt = (x: number) => { const i = Math.max(1, axis.findIndex((p) => p[0] >= x)); const [p, q] = [axis[i - 1]!, axis[i]!]; return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); };
    /** The share of the points a set hides from an eye: a cable 5 cm thick, or a lantern before them. */
    const hides = (set: readonly Hung[], e: Vec, p: Vec): boolean => {
      const [dx, dy, dz] = [p.x - e.x, p.y - e.y, p.z - e.z];
      const l2 = dx * dx + dz * dz;
      const on = (q: Vec) => ((q.x - e.x) * dx + (q.z - e.z) * dz) / l2;
      const side = (q: Vec) => dx * (q.z - e.z) - dz * (q.x - e.x);
      return set.some(({ c, spots, half }) => {
        const [s0, s1] = [side(c.a), side(c.b)];
        if (s0 * s1 < 0) {
          const q = cablePoint(c, s0 / (s0 - s1));
          if (on(q) > 0 && on(q) < 1 && Math.abs(e.y + dy * on(q) - q.y) < 0.025) return true;
        }
        return spots.some((q) => on(q) > 0 && on(q) < 1 && Math.abs(side(q)) / Math.sqrt(l2) < half[0] && Math.abs(e.y + dy * on(q) - q.y) < half[1]);
      });
    };
    const rows = houses().map(({ d, f }) => {
      const sink = new MeshSink();
      planNearSuper(sink, f, false);
      const step = Math.max(1, Math.floor(sink.vertexCount / 700));
      const pts = Array.from({ length: Math.floor(sink.vertexCount / step) }, (_, i) => ({ x: sink.positions[i * step * 3]!, y: sink.positions[i * step * 3 + 1]!, z: sink.positions[i * step * 3 + 2]! }));
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const share = (set: readonly Hung[]) => [-50, -20, 20, 50].reduce((sum, far) => {
        const e = { x: cx + far, y: (ground(cx + far, zAt(cx + far)) ?? 0) + 1.6, z: zAt(cx + far) };
        return sum + (25 * pts.filter((p) => hides(set, e, p)).length) / pts.length;
      }, 0);
      return { id: d.id, before: share(today), after: share(fans) };
    });
    const mean = (k: "before" | "after") => rows.reduce((s, r) => s + r[k], 0) / rows.length;
    expect(mean("before")).toBeGreaterThan(3);
    expect(mean("after")).toBeLessThan(mean("before"));
    for (const r of rows) expect(r.after - r.before, r.id).toBeLessThan(2);
  });

  it("hang chance's lanterns as they hung: every 1.6 m of the street's width, two at the least", () => {
    const c = { ...STREET_CABLES[0]!, sag: 0.4 };
    for (const [width, n] of [[4.7, 2], [4.9, 2], [6.3, 2], [6.5, 3], [15.9, 8], [16.1, 9]] as const) {
      const spots = spanLanterns({ width } as Span, c, 0.2);
      expect(spots, `${width}`).toHaveLength(n);
      spots.forEach((s, i) => { const p = cablePoint(c, (i + 1) / (n + 1)); expect(s).toEqual({ x: p.x, y: p.y - 0.2, z: p.z }); });
    }
    expect(spanLanterns({ width: 16 } as Span, { ...c, lanterns: null }, 0.2)).toEqual([]);
  });

  it("are read from the table corner for corner", () => {
    const c = lineCable([1, 2, 3, 4, 5, 15, 2, 90, 180]);
    const near = (x: number, y: number, z: number) => ({ x: expect.closeTo(x, 9), y, z: expect.closeTo(z, 9) });
    expect([c.a, c.b, c.lanterns]).toEqual([near(1, 2, 3.1), near(3.9, 5, 15), "#00d8f4"]);
    expect(c.hooks.map((h) => h.at)).toEqual([{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 15 }]);
    expect(lineCable([1, 2, 3, 4, 5, 15, null, 90, 180]).lanterns).toBeNull();
  });
});
