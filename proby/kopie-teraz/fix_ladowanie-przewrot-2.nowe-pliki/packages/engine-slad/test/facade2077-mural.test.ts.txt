import { describe, expect, it } from "vitest";
import { MURAL, MURAL_HIGH } from "../src/npr/wall-mural";
import { MURAL_MARK, MURAL_PLAIN, WORN_MARK } from "../src/npr/worn-mark";
import { cablePoint } from "../src/renderer/mapcity/canyon-plan";
import { type Wall, trimMeta } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { Front, type Block } from "../src/renderer/mapcity/facade2077/front";
import { MURAL_ARM, MURAL_HAIR, MURAL_LENS, MURAL_NEEDLE, MURAL_PATCHES, MURAL_PICTURE, MURAL_THREAD, type MuralLine } from "../src/renderer/mapcity/facade2077/mural-lines.generated";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { STREET_CABLES, lanternSpots } from "../src/renderer/mapcity/lantern-lines";
import { MeshSink, type Vec } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { wall as worn } from "./worn-wall";

/** The patron saint on the clinic's front (ADR-0143 P4): where her picture, its lines of light and its floodlight are, and that nothing hangs before her. */

const plan = (id: string, lite: boolean) => {
  const { fronts, over } = clinicCell();
  const { f } = fronts.find((c) => c.d.id === id)!;
  const sink = new MeshSink();
  const built = planFacade2077(sink, f, lite, over)!;
  const w = f.walls.find((q) => isFront(f, q) && built.has(q))!;
  return { sink, f, w, blocks: built.get(w)! as readonly Block[] };
};
const clinic = [plan("w67499277", false), plan("w67499277", true)] as const;
/** The corners of the picture's face: where it is and what it is of. */
const picture = (s: MeshSink) => Array.from({ length: s.vertexCount }, (_, i) => i).filter((i) => s.uvs2[2 * i]! < 0.5 && Math.floor(s.uvs2[2 * i + 1]!) === WORN_MARK * MURAL_MARK).map((i) => ({ x: s.positions[3 * i]!, y: s.positions[3 * i + 1]!, z: s.positions[3 * i + 2]!, u: s.uvs[2 * i]!, v: s.uvs[2 * i + 1]!, meta: [s.uvs2[2 * i]!, s.uvs2[2 * i + 1]!] }));
const worldX = (w: Wall, u: number): number => w.a.x + ((w.b.x - w.a.x) * u) / w.length;
/** A block's bounds in the world: x from and to, y from and to. */
const inWorld = (c: (typeof clinic)[number], b: Block) => { const [p, q] = [worldX(c.w, b.u0), worldX(c.w, b.u1)]; return [Math.min(p, q), Math.max(p, q), b.y0 + c.f.b.base, b.y1 + c.f.b.base] as const; };

describe("the patron saint's picture on the clinic", () => {
  it("is one face there alone, on a phone too, each corner of the wall with its place in the picture", () => {
    for (const { sink, w, f } of clinic) {
      const corners = picture(sink);
      // The house's own seed under the mark.
      const [m0, m1] = trimMeta(f.style.seed);
      for (const c of corners) expect(c.meta).toEqual([m0, m1 + WORN_MARK * MURAL_MARK]);
      expect(corners).toHaveLength(4);
      for (const c of corners) {
        expect(c.u).toBeCloseTo((c.x - MURAL_PICTURE.x) / MURAL_PICTURE.wide, 2);
        expect(c.v).toBeCloseTo(MURAL_HIGH + (c.y - MURAL_PICTURE.y) / MURAL_PICTURE.high, 6);
        // Just before the wall.
        expect((c.x - w.a.x) * w.nx + (c.z - w.a.z) * w.nz).toBeCloseTo(0.013, 6);
      }
      expect(corners.map((c) => c.y).sort((a, b) => a - b).map((y) => Number(y.toFixed(3)))).toEqual([5.5, 5.5, 11.5, 11.5]);
      expect(Math.max(...corners.map((c) => c.x)) - Math.min(...corners.map((c) => c.x))).toBeCloseTo(4.1, 2);
    }
    for (const { d } of clinicCell().fronts) if (d.id !== "w67499277") expect(picture(plan(d.id, false).sink), d.id).toEqual([]);
  });

  it("keeps the wall between the windows' frames, and off the frames, the panes and the drainpipe", () => {
    for (const c of clinic) {
      const own = c.blocks.filter((b) => b.part === "mural").map((b) => inWorld(c, b));
      expect(own).toHaveLength(MURAL_PATCHES.length);
      own.forEach((b, i) => MURAL_PATCHES[i]!.forEach((v, k) => expect(b[k]).toBeCloseTo(v, 2)));
      for (const b of c.blocks.filter((q) => ["frame", "sill", "pipe"].includes(q.part)).map((q) => inWorld(c, q)).filter((q) => q[2] > 6))
        for (const [x0, x1, y0, y1] of own) expect(b[0] < x1 - 0.02 && b[1] > x0 + 0.02 && b[2] < y1 - 0.02 && b[3] > y0 + 0.02, b.map((v) => v.toFixed(2)).join(" ")).toBe(false);
    }
  });

  it("stands on plain plaster below her apron: no field of the net there, and the others as they were", () => {
    const [cx, cy, cz] = MURAL_PLAIN.at;
    const [hx, hy, hz] = MURAL_PLAIN.half;
    const look = (vWorldPos: readonly number[]) => Array.from({ length: 24 }, (_, i) => worn({ q: [3 + 0.03 * i - 0.35, 5.3], code: { rows: 7 }, globals: { vWorldPos: [...vWorldPos] } }).k[0]!);
    // The rest of her own house, whose net has tones of its own, and before its wall any other house's.
    const [off, plain, other] = [look([cx, cy + hy + 0.5, cz]), look([cx, cy, cz]), look([0, 0, 0])];
    expect(off.some((k, i) => Math.abs(k - plain[i]!) > 0.05)).toBe(true);
    for (const [i, h] of [hx, hy, hz].entries()) for (const s of [-1, 1]) {
      const at = (d: number) => look([cx, cy, cz].map((v, k) => (k === i ? v + s * (h + d) : v)));
      expect(at(-0.01)).toEqual(plain);
      expect(at(0.01)).toEqual(i === 2 ? other : off);
    }
    // Between the frames of the two windows, from the picture's foot to the storey above.
    expect([cx - hx, cx + hx, cy - hy].map((v) => Number(v.toFixed(2)))).toEqual([323.17, 324.6, 5.5]);
  });
});

describe("the lines of light on it", () => {
  const lines: readonly MuralLine[] = [...MURAL_ARM, ...MURAL_HAIR, ...MURAL_NEEDLE, ...MURAL_THREAD];
  it("are drawn at their widths where the picture is, a line's pieces sharing their corners, and none on a phone, whose picture has them", () => {
    const [near, phone] = clinic;
    expect(phone.blocks.filter((b) => b.part === "mural-line" || b.part === "flood")).toEqual([]);
    const lit = near.blocks.filter((b) => b.part === "mural-line" && b.lit);
    expect(lit).toHaveLength(lines.reduce((s, l) => s + l.length - 1, 12));
    // As much light as they cover: length by width.
    const cover = lines.reduce((s, l) => s + l.slice(1).reduce((a, p, i) => a + (Math.hypot(p[0] - l[i]![0], p[1] - l[i]![1]) * (p[2] + l[i]![2])) / 2, 0), 0);
    const ring = 12 * 2 * 0.092 * Math.sin(Math.PI / 12) * 0.052;
    const got = lit.reduce((s, b) => s + (b.u1 - b.u0) * (b.y1 - b.y0), 0);
    expect(got / (cover + ring)).toBeGreaterThan(0.99);
    expect(got / (cover + ring)).toBeLessThan(1.08);
    for (const b of lit.map((q) => inWorld(near, q))) expect(MURAL_PATCHES.some(([x0, x1, y0, y1]) => (b[0] + b[1]) / 2 > x0 && (b[0] + b[1]) / 2 < x1 && (b[2] + b[3]) / 2 > y0 && (b[2] + b[3]) / 2 < y1), b.join()).toBe(true);
    // Three centimetres out, two corners to a point.
    const { sink: s, w } = near;
    const out = Array.from({ length: s.vertexCount }, (_, i) => i).filter((i) => s.colors[4 * i + 3] === 0 && Math.abs((s.positions[3 * i]! - w.a.x) * w.nx + (s.positions[3 * i + 2]! - w.a.z) * w.nz - 0.03) < 1e-6 && s.positions[3 * i]! > 322 && s.positions[3 * i]! < 326.7);
    expect(out).toHaveLength(2 * lines.reduce((k, l) => k + l.length, 12));
    // The lens is the brightest of her, over its paint.
    const ringed = out.filter((i) => Math.abs(Math.hypot(s.positions[3 * i]! - MURAL_LENS.x, s.positions[3 * i + 1]! - MURAL_LENS.y) - 0.092) < 0.05 && s.colors[4 * i]! > 0.55 && s.colors[4 * i]! < 0.62);
    expect(ringed).toHaveLength(24);
    for (const i of ringed) expect(s.colors[4 * i + 1]).toBeCloseTo(1.2, 6);
    // And the thread, the only red: two corners at each of its points.
    expect(out.filter((i) => Math.abs(s.colors[4 * i]! - 1.2) < 1e-6)).toHaveLength(2 * MURAL_THREAD.reduce((k, l) => k + l.length, 0));
  });

  it("follow the hair from nothing by her temple in at least twenty four pieces, and the arm widest at the shoulder and the elbow", () => {
    const [hair] = MURAL_HAIR;
    expect(hair!.length).toBeGreaterThan(24);
    expect(hair![0]![2]).toBeLessThan(0.005);
    let way = 0;
    for (const [i, p] of hair!.entries()) {
      if (i) way += Math.hypot(p[0] - hair![i - 1]![0], p[1] - hair![i - 1]![1]);
      if (way < 0.25) expect(p[2]).toBeCloseTo(Math.max(0.002, (0.032 * way) / 0.28), 2);
      else expect(p[2]).toBeCloseTo(0.032, 3);
    }
    for (const p of MURAL_ARM.flat()) expect(p[2]).toBe(p[0] > 324.95 ? 0.06 : p[0] < 324.49 ? 0.026 : p[2]);
    expect(MURAL_ARM.flat().filter((p) => p[0] > 324.95).length).toBeGreaterThan(4);
  });

  it("lead the needle to the crack a hand's breadth off the fingers, and the first stitch ten centimetres under the lowest", () => {
    const fingers = MURAL_ARM.flat().filter((p) => p[0] < 324.5 && p[1] < 8);
    const point = MURAL_NEEDLE[0]!.at(-1)!;
    const off = Math.min(...fingers.map((p) => Math.hypot(p[0] - point[0], p[1] - point[1])));
    expect(off).toBeGreaterThan(0.04);
    expect(off).toBeLessThan(0.08);
    const lowest = Math.min(...fingers.map((p) => p[1]));
    const stitches = MURAL_THREAD.filter((l) => l.length === 2);
    expect(stitches).toHaveLength(12);
    for (const l of stitches) for (const p of l) expect(p[1]).toBeLessThan(lowest - 0.1);
    // The thread ends where the crack begins, by the needle's point.
    const end = MURAL_THREAD.filter((l) => l.length > 2).at(-1)!.at(-1)!;
    expect(Math.hypot(end[0] - point[0], end[1] - point[1])).toBeLessThan(0.2);
  });
});

describe("a ribbon of a front", () => {
  it("shares its corners between its pieces, faces the street, and closes on itself when asked", () => {
    // A wall that looks askew, unlike the clinic's.
    const { f, w } = clinicCell().fronts.flatMap((c) => c.f.walls.filter((q) => isFront(c.f, q) && Math.abs(q.nx) > 0.05 && Math.abs(q.nz) > 0.05).map((q) => ({ f: c.f, w: q })))[0]!;
    const pairs = [[[1, 1, 0.1], [1, 1.2, 0.1]], [[2, 1, 0.1], [2, 1.2, 0.1]], [[2, 3, 0.1], [2.2, 3, 0.1]]] as const;
    for (const [closed, pieces] of [[false, 2], [true, 3]] as const) {
      const s = new MeshSink();
      s.quad([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }], { x: 0, y: 0, z: 1 }, [1, 1, 1, 1]);
      const fr = new Front(s, f, w, { free: () => true, all: [] } as never);
      fr.ribbon(pairs, [0.1, 0.2, 0.3, 0], closed);
      expect([s.vertexCount, s.indices.length], String(closed)).toEqual([4 + 6, 6 + 6 * pieces]);
      expect(s.colors.slice(-4)).toEqual([0.1, 0.2, 0.3, 0]);
      expect([s.uvs.length, s.uvs2.length, s.normals.length]).toEqual([20, 20, 30]);
      expect(s.uvs.slice(-2)).toEqual([2.2, 3]);
      expect(s.normals.slice(-3)).toEqual([w.nx, 0, w.nz]);
      const p = (i: number): Vec => ({ x: s.positions[3 * i]!, y: s.positions[3 * i + 1]!, z: s.positions[3 * i + 2]! });
      expect(p(4).y).toBeCloseTo(f.b.base + 1, 9);
      expect((p(4).x - w.a.x) * w.nx + (p(4).z - w.a.z) * w.nz).toBeCloseTo(0.1, 9);
      for (let i = 6; i < s.indices.length; i += 3) {
        const [a, b, c] = [p(s.indices[i]!), p(s.indices[i + 1]!), p(s.indices[i + 2]!)];
        const cross = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
        const cz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        // Clockwise from the front, as Babylon has it.
        if (!closed) expect(cross * w.nx + cz * w.nz, String(i)).toBeLessThan(-0.01);
      }
    }
  });
});

describe("what hangs by the picture", () => {
  it("has the floodlight's glass where the shader's light comes from, on an arm of less than a metre", () => {
    const [near] = clinic;
    const flood = near.blocks.filter((b) => b.part === "flood");
    expect(flood).toHaveLength(3);
    const lamp = flood.reduce((a, b) => (b.to > a.to ? b : a));
    expect(lamp.to).toBeLessThan(1);
    const [x0, x1, y0] = inWorld(near, lamp);
    const { w } = near;
    const out = (lamp.from + lamp.to) / 2;
    const at = [(x0 + x1) / 2 + w.nx * out, y0, w.a.z + ((w.b.z - w.a.z) * (lamp.u0 + lamp.u1)) / 2 / w.length + w.nz * out];
    MURAL.lamp.at.forEach((v, i) => expect(Math.abs(at[i]! - v), String(i)).toBeLessThan(0.2));
    // The lit pane is under the lamp and faces the street: its normal down, its corners clockwise from below.
    type Point = [number, number, number];
    const { sink } = near;
    const v = (i: number) => [0, 1, 2].map((k) => sink.positions[3 * i + k]!) as Point;
    const pane = Array.from({ length: sink.indices.length / 3 }, (_, t) => [0, 1, 2].map((k) => sink.indices[3 * t + k]!)).filter((t) => t.every((i) => sink.colors[4 * i + 3] === 0 && v(i).every((c, k) => Math.abs(c - MURAL.lamp.at[k]!) < 0.3)));
    expect(pane).toHaveLength(2);
    for (const t of pane) {
      const [a, b, c] = t.map(v) as [Point, Point, Point];
      for (const i of t) expect([sink.normals[3 * i + 1], v(i)[1] < y0]).toEqual([-1, true]);
      // The way the front's own faces are wound: (b - a) x (c - a) against the normal.
      expect((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])).toBeGreaterThan(0.001);
    }
  });

  it("is no cable and no lantern before her face, her lens or her arm from ten metres, from the pavement and from forty", () => {
    const wallZ = -72.6;
    /** Where a point is seen on the wall from an eye; null behind it. */
    const seen = (eye: Vec, p: Vec): readonly [number, number] | null => { const t = (wallZ - eye.z) / (p.z - eye.z); return t < 0.999 ? null : [eye.x + (p.x - eye.x) * t, eye.y + (p.y - eye.y) * t]; };
    const face = [323.5, 324.6, 9.5, 11.05];
    const lens = [MURAL_LENS.x - 0.15, MURAL_LENS.x + 0.15, MURAL_LENS.y - 0.15, MURAL_LENS.y + 0.15];
    const arm = MURAL_ARM.map((l) => [Math.min(...l.map((p) => p[0])), Math.max(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[1]))]);
    const inside = (q: readonly [number, number] | null, r: readonly number[], by: number) => q !== null && q[0] > r[0]! - by && q[0] < r[1]! + by && q[1] > r[2]! - by && q[1] < r[3]! + by;
    for (const eye of [{ x: 326.6, y: 0.95, z: -82.6 }, { x: 325.6, y: 0.95, z: -77.2 }, { x: 364, y: 0.95, z: -90 }]) {
      for (const c of STREET_CABLES) {
        for (const r of [face, lens, ...arm]) {
          for (let i = 0; i <= 200; i++) expect(inside(seen(eye, cablePoint(c, i / 200)), r, 0), `cable ${c.a.x.toFixed(2)} from ${eye.x}`).toBe(false);
          for (const at of lanternSpots(c)) expect(inside(seen(eye, at), r, 0.1), `lantern ${at.x.toFixed(2)} ${at.y.toFixed(2)} from ${eye.x}`).toBe(false);
        }
      }
    }
    // Straight before it at seven metres the nearest lantern is off her hand.
    const hand = [323.25, 324.5, 7.17, 8.7];
    for (const c of STREET_CABLES) for (const at of lanternSpots(c)) expect(inside(seen({ x: 324.2, y: 0.95, z: -79.6 }, at), hand, 0.3), `${at.x} ${at.y}`).toBe(false);
  });
});
