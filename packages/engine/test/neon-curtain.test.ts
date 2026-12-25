import { MEMORIAL_CLEAR, WORLD_SCENERY, groundY, surfaceY, worldSceneryId } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { patrolWorldOf } from "../src/renderer/drones/patrol-world";
import { type Span, findSpans } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns, spanCurtain } from "../src/renderer/mapcity/canyon-signs";
import { CURTAIN_ROWS, NEON_CURTAIN, ROD_COLORS, ROD_SEED, curtainPoint, curtainSpans, neonCurtain, planNeonLines, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MAP_SIGNS_FRAGMENT, MAP_SIGNS_VERTEX, ROD_LOOK } from "../src/renderer/mapcity/map-signs";
import { facadeFrame } from "../src/renderer/mapcity/facade-frame";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { DUSK_LOOK } from "../src/npr/dusk-look";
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
      expect([...colors.slice(0, 4)].sort()).toEqual([...four].sort());
      colors.slice(4).forEach((c, i) => expect(c).toBe(colors[i]));
      orders.add(colors.slice(0, 4).join("|"));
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
  });

  it("are as wide as a pixel and a half from afar and as much fainter, nearer their own colours than the tubes", () => {
    const [vertex, fragment] = [MAP_SIGNS_VERTEX, MAP_SIGNS_FRAGMENT];
    expect(ROD_LOOK.least).toBeGreaterThanOrEqual(1);
    expect(ROD_LOOK.least).toBeLessThanOrEqual(2);
    // Six metres off the rod is thicker than that and stays as it is; from fifty it is not.
    const wider = (dist: number) => Math.max(1, (dist * ROD_LOOK.pixel * ROD_LOOK.least) / (2 * NEON_CURTAIN.radius));
    expect(wider(40)).toBe(1);
    expect(wider(110)).toBeGreaterThan(1.5);
    // The shader's own numbers: the mark, the rod's width, the pixel, the district's share.
    expect(vertex).toContain(`uv2.x > ${ROD_SEED - 0.5} && uv2.x < ${ROD_SEED + 0.5}`);
    expect(vertex).toContain(`* ${ROD_LOOK.pixel} * ${ROD_LOOK.least} / ${2 * NEON_CURTAIN.radius}`);
    expect(vertex).toMatch(/gl_Position = viewProjection \* vec4\(vWorld, 1\.0\)/);
    expect(fragment).toMatch(/if \(vRod > 0\.5\) a \*= mix\([\d.]+, 1\.0, clamp\(intensity \* 2\.0 - 1\.0, 0\.0, 1\.0\)\) \/ vRod;/);
    const share = Number(/vRod > 0\.5 \? mix\(col, districtNeon\(col\), ([\d.]+)\) : districtNeon\(col\)/.exec(fragment)![1]);
    expect(share * DUSK_LOOK.neon.share).toBeCloseTo(0.25, 3);
    // A corner goes out along the rod's own rim: on the triangle its three sides make.
    const sink = signs([hung[0]!], true);
    const rod = spanNeon(hung[0]!, false)!.rods[0]!;
    const mid = curtainPoint(hung[0]!, spanNeon(hung[0]!, false)!.off, rod.t, 0);
    for (const v of tubes(sink).slice(0, 12)) {
      const [nx, nz, k] = [sink.normals[v * 3]!, sink.normals[v * 3 + 2]!, sink.uvs[v * 2 + 1]! * 2 - 1];
      const out = [nx * 0.5 - nz * k * 0.8660254, nz * 0.5 + nx * k * 0.8660254];
      expect(sink.positions[v * 3]! - mid.x).toBeCloseTo(out[0]! * NEON_CURTAIN.radius, 6);
      expect(sink.positions[v * 3 + 2]! - mid.z).toBeCloseTo(out[1]! * NEON_CURTAIN.radius, 6);
    }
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
    const [today, full] = [air(false), air(true)];
    const flat = (p: (typeof today)[number]) => JSON.stringify([p.ring.map((q) => [q.x.toFixed(3), q.z.toFixed(3)]), p.bottom.toFixed(3), p.top.toFixed(3)]);
    const fresh = full.filter((p) => !new Set(today.map(flat)).has(flat(p)));
    expect(fresh.length).toBeGreaterThan(2);
    for (const p of fresh) {
      expect(p.top - p.bottom).toBeGreaterThan(1);
      expect(p.top - p.bottom).toBeLessThan(1.25 * 4.6 + 0.4);
    }
    // Over the street as it is drawn: a metre and a half higher, their lowest ends come up with it.
    const east = WORLD_SCENERY.map((s, i) => ({ s, i })).filter(({ s }) => s.view.kind === "building" && Math.hypot(s.at.x - 378, s.at.z + 97) < 60);
    const over = (rise: number) => patrolWorldOf(east.map(({ s }) => s), [[{ x: 360, z: -90 }, { x: 410, z: -98 }]], groundY, () => false, (x, z) => surfaceY(x, z) + rise, (i) => worldSceneryId(east[i]!.i), true).air.prisms;
    const at = (p: (typeof today)[number]) => [p.ring.reduce((sum, q) => sum + q.x / p.ring.length, 0), p.ring.reduce((sum, q) => sum + q.z / p.ring.length, 0)] as const;
    const rowOf = (ps: ReturnType<typeof over>) => ps.filter((p) => p.top - p.bottom > 1 && p.top - p.bottom < 7 && Math.hypot(at(p)[0] - CURTAIN_ROWS[0]!.at.x, at(p)[1] - CURTAIN_ROWS[0]!.at.z) < 3);
    const [low, high] = [rowOf(over(0)), rowOf(over(1.5))];
    expect([low.length, high.length]).toEqual([1, 1]);
    expect(high[0]!.top - low[0]!.top).toBeCloseTo(1.5, 6);
    expect(high[0]!.bottom - low[0]!.bottom).toBeCloseTo(1.5, 6);
    for (const s of hung) {
      const c = spanCurtain(s, false, true)!;
      const { rods, y } = spanNeon(s, false)!;
      expect(c.y - c.drop).toBeCloseTo(Math.min(...rods.map((r) => r.top - r.long)), 9);
      expect([c.y, c.from, c.to]).toEqual([y, rods[0]!.t, rods.at(-1)!.t]);
    }
  });
});
