import { STEP_NORM, mulberry32 } from "@seki/core";
import { SHAPED_TERRAIN } from "@seki/sim";
import { type LublinChunkData, LUBLIN_CHUNKS, groundView } from "@seki/sim/lublin";
import { CASTLE_LANDINGS } from "../../sim/src/content/lublin/castle-stairs";
import { describe, expect, it } from "vitest";
import { GROUND_GLSL, STEP_LOOK } from "../src/npr/toon-city";
import { TOON_VERTEX } from "../src/npr/toon-shader";
import { planGround } from "../src/renderer/mapcity/cell-ground";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { SURFACE_COLOR } from "../src/renderer/mapcity/ground-plan";
import { type P2, boundsOf, cleanRing, orientedBox } from "../src/renderer/mapcity/polygon";
import { stepRunOf } from "../src/renderer/mapcity/steps-osm";
import { type FlightRun, flightBox, planSteps } from "../src/renderer/mapcity/steps-plan";
import { MeshSink } from "../src/renderer/mesh-sink";

/** The frame a band's flight is drawn in (G-2277): along its way's run on the map, by its own box in the tests' bands. */
const RUN_OF = new WeakMap<readonly P2[], FlightRun>();
const frameOf = (ring: readonly P2[]) => flightBox(ring, RUN_OF.get(ring));

/**
 * The one norm of a step (G-840): every flight the map city lays keeps it, and from far lies on
 * one ramp the line art draws no riser on. Before it, a flight was cut into treads 0.33 m deep
 * with risers of whatever the smoothed terrain fell on each, from 4.5 cm up, and its dark risers
 * every 0.33 m read from afar as a black patch (Plac Zamkowy, 15.11).
 */

type Q = { readonly ys: readonly number[]; readonly u: number; readonly from: number; readonly to: number; readonly up: boolean; readonly along: boolean; readonly side: boolean };

/** A sink's quads in the frame of the band `ring`: whether each looks up, faces along the run, its heights and where along the run. */
const quads = (s: MeshSink, ring: readonly P2[], lifted = false): Q[] => {
  const box = frameOf(ring);
  const out: Q[] = [];
  for (let q = 0; q + 3 < s.vertexCount; q += 4) {
    const y = (k: number) => (s.positions[(q + k) * 3 + 1] ?? 0) + (lifted && (s.uvs2[(q + k) * 2] ?? 0) >= STEP_LOOK.code.tread ? (s.uvs2[(q + k) * 2 + 1] ?? 0) : 0);
    const p = [0, 1, 2].map((k) => [s.positions[(q + k) * 3] ?? 0, y(k), s.positions[(q + k) * 3 + 2] ?? 0]) as [number[], number[], number[]];
    const e1 = p[1].map((v, c) => v - (p[0][c] ?? 0));
    const e2 = p[2].map((v, c) => v - (p[0][c] ?? 0));
    const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const l = Math.hypot(...n);
    const us = [0, 1, 2, 3].map((k) => ((s.positions[(q + k) * 3] ?? 0) - box.cx) * box.ux + ((s.positions[(q + k) * 3 + 2] ?? 0) - box.cz) * box.uz);
    const u = us.reduce((a, v) => a + v, 0) / 4;
    out.push({ ys: [0, 1, 2, 3].map(y), u, from: Math.min(...us), to: Math.max(...us), up: l > 0 && Math.abs(n[1]!) > 0.5 * l, along: l > 0 && Math.abs(n[0]! * box.ux + n[2]! * box.uz) > Math.SQRT1_2 * l, side: s.uvs2[q * 2] === STEP_LOOK.code.cheek });
  }
  return out;
};

const height = (q: Q) => Math.max(...q.ys) - Math.min(...q.ys);

/** What of the flight on `ring` breaks the norm, read off its risers (not the kerbs at its ends), or null. */
const offNorm = (s: MeshSink, ring: readonly P2[], counted = false): string | null => {
  const half = frameOf(ring).halfLong;
  const risers = quads(s, ring)
    .filter((q) => !q.up && q.along && height(q) > 1e-6 && half - Math.abs(q.u) > 0.02)
    .sort((a, b) => a.u - b.u);
  if (risers.length === 0) return null;
  const hs = risers.map(height);
  if (Math.min(...hs) < STEP_NORM.riserMin - 1e-6 || Math.max(...hs) > STEP_NORM.riserMax + 1e-6) return `risers ${Math.min(...hs).toFixed(3)}-${Math.max(...hs).toFixed(3)}`;
  if (Math.max(...hs) - Math.min(...hs) > 1e-6) return "unequal risers";
  let run = 1;
  for (let i = 0; i + 1 < risers.length; i++) {
    const tread = risers[i + 1]!.u - risers[i]!.u;
    const stride = 2 * hs[i]! + tread;
    if (tread >= STEP_NORM.landingMin - 1e-6) run = 1;
    else if (stride < STEP_NORM.strideMin - 1e-6 || stride > STEP_NORM.strideMax + 1e-6) return `tread ${tread.toFixed(3)}, stride ${stride.toFixed(3)}`;
    else if (++run > STEP_NORM.maxRun && !counted) return `${run} risers with no landing`;
  }
  return null;
};

/** The risers of the flight on `ring`, a step at either end too: not the kerbs there, the treads' lift of 0.05 m. */
const risersOf = (s: MeshSink, ring: readonly P2[]): Q[] => quads(s, ring).filter((q) => !q.up && q.along && !q.side && height(q) > 0.06);

/** How far the treads of the flight on `ring` lie under the ground `h` along its axis at most, less their lift of 0.05 m. */
const sunkUnder = (s: MeshSink, ring: readonly P2[], h: (x: number, z: number) => number): number => {
  const box = frameOf(ring);
  let worst = 0;
  for (let q = 0; q + 3 < s.vertexCount; q += 4) {
    const ys = [0, 1, 2, 3].map((k) => s.positions[(q + k) * 3 + 1] ?? 0);
    if (Math.max(...ys) - Math.min(...ys) > 1e-9) continue;
    const us = [0, 1, 2, 3].map((k) => ((s.positions[(q + k) * 3] ?? 0) - box.cx) * box.ux + ((s.positions[(q + k) * 3 + 2] ?? 0) - box.cz) * box.uz);
    for (let u = Math.min(...us); u <= Math.max(...us); u += 0.02) worst = Math.max(worst, h(box.cx + box.ux * u, box.cz + box.uz * u) - (ys[0]! - 0.05));
  }
  return worst;
};

/** How far each tread stands over the ground `h` on the band's axis, at its most. */
const treadOver = (s: MeshSink, ring: readonly P2[], h: (x: number, z: number) => number): number[] => {
  const box = frameOf(ring);
  return quads(s, ring)
    .filter((q) => q.up)
    .map((q) => Math.max(...q.ys) - Math.min(...[q.from, q.to].map((u) => h(box.cx + box.ux * u, box.cz + box.uz * u))));
};

/** The landings of the flight on `ring`: level stretches between two risers at least `landingMin` long. */
const landings = (s: MeshSink, ring: readonly P2[]): number => {
  const half = frameOf(ring).halfLong;
  const us = quads(s, ring)
    .filter((q) => !q.up && q.along && height(q) > 1e-6 && half - Math.abs(q.u) > 0.02)
    .map((q) => q.u)
    .sort((a, b) => a - b);
  return us.slice(1).filter((u, i) => u - us[i]! >= STEP_NORM.landingMin - 1e-6).length;
};

/** The steps of the map's chunk `chunk` laid the way the map city lays them, every chunk's terrain under them: the import's, or `grid`'s. */
const mapFlights = (chunk: string, at: (box: ReturnType<typeof orientedBox>) => boolean, grid = (c: LublinChunkData) => c.terrain): { ring: P2[]; sink: MeshSink; h: (x: number, z: number) => number }[] => {
  const e = new MapEntries();
  let id = 1;
  for (const c of LUBLIN_CHUNKS) {
    const g = grid(c);
    e.terrains.set(id++, { grid: g, open: undefined, bounds: { minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell }, mesh: null });
  }
  const c = LUBLIN_CHUNKS.find((k) => k.id === chunk);
  if (!c) throw new Error(chunk);
  const out: { ring: P2[]; sink: MeshSink; h: (x: number, z: number) => number }[] = [];
  for (const g of c.ground) {
    const view = groundView(g);
    if (g.surface !== "steps" || view.kind !== "ground") continue;
    const ring = cleanRing(view.outline.map((p) => ({ x: p.x, z: p.z })));
    if (ring.length < 3 || !at(orientedBox(ring))) continue;
    e.addGround(++id, { surface: "steps", ring, y: 0, bounds: boundsOf(ring), cell: "" });
    const run = stepRunOf(ring);
    if (run) RUN_OF.set(ring, run);
    const sink = new MeshSink();
    planGround(sink, new MeshSink(), e, id);
    const entry = e.grounds.get(id)!;
    out.push({ ring, sink, h: e.groundHeight(entry, e.terrainOf(entry)) });
  }
  return out;
};

describe("the flight from Plac Zamkowy up to the castle (G-840, T-113)", () => {
  // The main run w1305889408 between the balustrades, 15.7 m long, 5.3 m up.
  const [main] = mapFlights("podzamcze-1-0", (b) => Math.hypot(b.cx - 792.5, b.cz - 243) < 1);

  it("climbs its 40 mapped steps (step_count) in one flight of the norm's stride, no landing (round 2)", () => {
    expect(main).toBeDefined();
    const { ring, sink } = main!;
    expect(risersOf(sink, ring)).toHaveLength(40);
    // 5.25 m by 40 is 0.131, a tread 15.73 / 40 = 0.39: 2h + s 0.65, in the norm with no landing.
    expect(offNorm(sink, ring, true)).toBeNull();
    expect(landings(sink, ring)).toBe(0);
  });

  it("keeps every tread on the ground, at most 0.02 m (less its lift) under it on the axis (round 2)", () => {
    const { ring, sink } = main!;
    expect(sunkUnder(sink, ring, main!.h)).toBeLessThanOrEqual(0.02 + 1e-6);
  });

  it("lies from far on one ramp: no upright face, no crease the line art inks", () => {
    const { ring, sink } = main!;
    const far = quads(sink, ring, true).filter((q) => q.along && !q.up);
    // Every riser shrinks to nothing on the ramp through the nosings.
    const near = quads(sink, ring);
    quads(sink, ring, true).forEach((q, i) => {
      if (!near[i]!.up && near[i]!.along && frameOf(ring).halfLong - Math.abs(q.u) > 0.02) expect(height(q), `riser at ${q.u.toFixed(3)}`).toBeLessThan(1e-6);
    });
    expect(far.length).toBeGreaterThan(0);
    // The geometry buffer's normals: the ramp's on tread and riser alike, no crease between them
    // (the line art inks one where 1 - n·n' passes 0.35).
    let worst = 0;
    for (let v = 0; v + 1 < sink.vertexCount; v++) {
      if ((sink.uvs2[v * 2] ?? 0) < STEP_LOOK.code.tread || (sink.uvs2[(v + 1) * 2] ?? 0) < STEP_LOOK.code.tread) continue;
      const d = [0, 1, 2].reduce((a, k) => a + (sink.normals[v * 3 + k] ?? 0) * (sink.normals[(v + 1) * 3 + k] ?? 0), 0);
      worst = Math.max(worst, 1 - d);
    }
    expect(worst).toBeLessThan(0.35);
    // The vertex stage lays it so (`STEPS_VERTEX_GLSL`).
    expect(TOON_VERTEX).toContain("stepsMorph(onRamp, nw, uv2)");
  });
});

describe("the castle's stairs on the game's ground (G-849)", () => {
  const flights = mapFlights("podzamcze-1-0", (b) => b.cx > 764 && b.cx < 812 && b.cz > 235 && b.cz < 252, (c) => SHAPED_TERRAIN.get(c.id)!);
  /** The strips a way's flight is cut into, by where its middle lies along x. */
  const strips = (x0: number, x1: number) => flights.filter(({ ring }) => orientedBox(ring).cx > x0 && orientedBox(ring).cx < x1);

  it.each([
    ["the low steps on the square", 764, 770, 10, 2],
    ["w1305940836", 776, 782, 3, 12],
    ["w1305889408", 786, 798, 1, 40],
    ["w1305940837", 802, 808, 4, 13],
  ])("climbs %s in risers of the norm, alike in all its strips", (_, x0, x1, n, steps) => {
    const drawn = strips(x0, x1);
    expect(drawn).toHaveLength(n);
    const rows = drawn.map(({ sink, ring }) => risersOf(sink, ring));
    const hs = rows.flat().map(height);
    expect(rows.map((q) => q.length)).toEqual(drawn.map(() => steps));
    expect(Math.min(...hs)).toBeGreaterThanOrEqual(STEP_NORM.riserMin - 1e-6);
    expect(Math.max(...hs)).toBeLessThan(STEP_NORM.riserMax);
    expect(Math.max(...hs) - Math.min(...hs)).toBeLessThan(0.02);
    // Treads all alike in a strip: no riser put where the ground happened to rise.
    for (const row of rows) {
      const us = row.map((q) => q.u).sort((a, b) => a - b);
      const treads = us.slice(1).map((u, i) => u - us[i]!);
      expect(Math.max(...treads) - Math.min(...treads)).toBeLessThan(0.001);
    }
  });

  it.each([
    ["the low steps on the square", 764, 770, null, CASTLE_LANDINGS.square],
    ["w1305940836", 776, 782, CASTLE_LANDINGS.square, CASTLE_LANDINGS.lower],
    ["w1305889408", 786, 798, CASTLE_LANDINGS.lower, CASTLE_LANDINGS.upper],
    ["w1305940837", 802, 808, CASTLE_LANDINGS.upper, CASTLE_LANDINGS.top],
  ])("ends %s on its landing: no slope left past the last step or before the first, over its whole width", (_, x0, x1, from, to) => {
    for (const { ring, sink, h } of strips(x0, x1)) {
      const { cx, cz, ux, uz, halfLong, halfShort } = frameOf(ring);
      const up = ux > 0 ? 1 : -1;
      const last = Math.max(...quads(sink, ring).filter((q) => q.up).flatMap((q) => q.ys));
      expect(Math.abs(last - to)).toBeLessThan(0.08);
      for (let v = -halfShort; v <= halfShort; v += halfShort / 5) {
        const g = (u: number) => h(cx + up * ux * u - uz * v, cz + up * uz * u + ux * v);
        for (let past = 0; past < 1.5; past += 0.1) expect(g(halfLong + past) - last, `${cx.toFixed(1)} ${v.toFixed(1)} ${past.toFixed(1)}`).toBeLessThan(0.08);
        if (from !== null) expect(g(-halfLong) - from, `${cx.toFixed(1)} ${v.toFixed(1)}`).toBeLessThan(STEP_NORM.riserMin);
      }
    }
  });
});

describe("the sides of a flight (G-847)", () => {
  type P3 = { readonly x: number; readonly y: number; readonly z: number };
  interface Quad {
    readonly code: number;
    readonly c: readonly P3[];
    readonly n: P3;
    readonly lift: readonly number[];
  }
  const quadsOf = (s: MeshSink): Quad[] =>
    Array.from({ length: s.vertexCount / 4 }, (_, q) => {
      const at = (a: readonly number[], v: number): P3 => ({ x: a[v * 3]!, y: a[v * 3 + 1]!, z: a[v * 3 + 2]! });
      const ids = [0, 1, 2, 3].map((k) => q * 4 + k);
      return { code: s.uvs2[q * 8]!, c: ids.map((v) => at(s.positions, v)), n: at(s.normals, q * 4), lift: ids.map((v) => s.uvs2[v * 2 + 1]!) };
    });
  const sides = (s: MeshSink) => quadsOf(s).filter((q) => q.code === STEP_LOOK.code.cheek);
  /** The most a tread of the flight stands open over the ground along its two edges (m): no side there from the ground up to it. */
  const open = (s: MeshSink, h: (x: number, z: number) => number): number => {
    let worst = 0;
    const walls = sides(s);
    for (const t of quadsOf(s).filter((q) => q.code === STEP_LOOK.code.tread)) {
      // The corners go front to back along one edge, then back to front along the other.
      for (const [a, b] of [[t.c[0]!, t.c[1]!], [t.c[3]!, t.c[2]!]] as const) {
        for (let i = 0; i <= 8; i++) {
          const p = { x: a.x + ((b.x - a.x) * (i + 0.5)) / 9, z: a.z + ((b.z - a.z) * (i + 0.5)) / 9 };
          const g = h(p.x, p.z);
          const closed = walls.some(({ c }) => {
            const [dx, dz] = [c[1]!.x - c[0]!.x, c[1]!.z - c[0]!.z];
            const f = ((p.x - c[0]!.x) * dx + (p.z - c[0]!.z) * dz) / (dx * dx + dz * dz);
            const foot = c[0]!.y + (c[1]!.y - c[0]!.y) * f;
            return f > -1e-6 && f < 1 + 1e-6 && Math.hypot(c[0]!.x + dx * f - p.x, c[0]!.z + dz * f - p.z) < 1e-4 && Math.abs(c[2]!.y - a.y) < 1e-6 && foot <= g;
          });
          if (!closed) worst = Math.max(worst, a.y - g);
        }
      }
    }
    return worst;
  };
  const rect = (length: number, half = 1): P2[] => [{ x: 0, z: -half }, { x: length, z: -half }, { x: length, z: half }, { x: 0, z: half }];
  const lay = (ring: readonly P2[], h: (x: number, z: number) => number) => {
    const sink = new MeshSink();
    planSteps(sink, ring, h);
    return sink;
  };

  it("closes every tread of the castle's flights down into the ground, the map's own flights beside them too", () => {
    const flights = mapFlights("podzamcze-1-0", () => true);
    expect(flights.length).toBeGreaterThan(5);
    for (const { sink, h } of flights) expect(open(sink, h)).toBeLessThanOrEqual(0.06 + 1e-6);
  });

  it("closes a flight across a slope on its low side, and stands no side over the tread on its high one", () => {
    const h = (x: number, z: number) => x * 0.45 - z * 0.3;
    const sink = lay(rect(4), h);
    expect(open(sink, h)).toBeLessThanOrEqual(0.06 + 1e-6);
    for (const q of sides(sink)) expect(Math.max(q.c[0]!.y, q.c[1]!.y)).toBeLessThanOrEqual(q.c[2]!.y);
    // Low at z = 1, where the ground is 0.3 m under the flight's axis; high at z = -1.
    const at = (z: number) => sides(sink).filter((q) => Math.abs(q.c[0]!.z - z) < 1e-6).length;
    expect(at(1)).toBeGreaterThan(at(-1));
  });

  it("follows the ground under a long level stretch, not a line between its ends", () => {
    // Up 1.5 m over 4 m, then 8 m level whose edges alone fall away by 0.4 m in the middle.
    const h = (x: number, z: number) => Math.min(1.5, (x / 4) * 1.5) - (Math.abs(z) > 0.5 && x > 6 && x < 10 ? 0.4 * Math.sin((Math.PI * (x - 6)) / 4) : 0);
    expect(open(lay(rect(12), h), h)).toBeLessThanOrEqual(0.1);
  });

  it("faces out of the flight, inks no edge against its treads, and rises from far with the tread it closes", () => {
    const sink = lay(rect(4), (x) => x * 0.45);
    const treads = quadsOf(sink).filter((q) => q.code === STEP_LOOK.code.tread);
    expect(sides(sink).length).toBeGreaterThan(10);
    for (const q of sides(sink)) {
      // Wound outwards: along z by its corners, off the flight's axis.
      const [e, f] = [q.c[1]!.x - q.c[0]!.x, q.c[2]!.y - q.c[1]!.y];
      expect(Math.abs(e * f)).toBeGreaterThan(0);
      // Its normal leans down the flight and creases with no tread (1 - n·n' under the line art's 0.35).
      expect(q.n.x).toBeLessThan(0);
      expect(q.n.z).toBeCloseTo(0, 6);
      for (const t of treads) expect(1 - (q.n.x * t.n.x + q.n.y * t.n.y + q.n.z * t.n.z)).toBeLessThan(0.35);
      const t = treads.find((k) => Math.abs(k.c[0]!.y - q.c[2]!.y) < 1e-6)!;
      const top = [q.c[3]!, q.c[2]!].map((p, k) => p.y + q.lift[3 - k]!);
      const over = (x: number) => t.c[0]!.y + (Math.max(...t.lift) * (x - Math.min(...t.c.map((p) => p.x)))) / (Math.max(...t.c.map((p) => p.x)) - Math.min(...t.c.map((p) => p.x)));
      expect(top[0]).toBeCloseTo(over(q.c[3]!.x), 5);
      expect(top[1]).toBeCloseTo(over(q.c[2]!.x), 5);
      expect([q.lift[0], q.lift[1]]).toEqual([0, 0]);
    }
  });

  it("is drawn from outside on both edges, whichever way the flight runs and wherever it stands", () => {
    const along: P2[] = rect(4);
    const across: P2[] = along.map((p) => ({ x: p.z, z: p.x }));
    for (const ring of [along, across]) {
      for (const [dx, dz] of [[0, 0], [50, 80], [-50, -80]] as const) {
        const sink = lay(ring.map((p) => ({ x: p.x + dx, z: p.z + dz })), (x, z) => (ring === along ? x - dx : z - dz) * 0.45);
        const [mx, mz] = ring === along ? [dx + 2, dz] : [dx, dz + 2];
        const pos = (v: number): P3 => ({ x: sink.positions[v * 3]!, y: sink.positions[v * 3 + 1]!, z: sink.positions[v * 3 + 2]! });
        /** Per triangle of a code, its winding's normal towards `to`: below 0 it is drawn from there (`face`). */
        const wound = (code: number, to: (p: P3) => P3): number[] => {
          const out: number[] = [];
          for (let t = 0; t < sink.indices.length; t += 3) {
            const ids = sink.indices.slice(t, t + 3);
            if (sink.uvs2[ids[0]! * 2] !== code) continue;
            const [a, b, c] = ids.map(pos) as [P3, P3, P3];
            const [e, f] = [{ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z }];
            const n = { x: e.y * f.z - e.z * f.y, y: e.z * f.x - e.x * f.z, z: e.x * f.y - e.y * f.x };
            const d = to(a);
            // A corner of a foot may lie on its edge: no area, no side of its own.
            if (Math.hypot(n.x, n.y, n.z) > 1e-9) out.push(n.x * d.x + n.y * d.y + n.z * d.z);
          }
          return out;
        };
        const treads = wound(STEP_LOOK.code.tread, () => ({ x: 0, y: 1, z: 0 }));
        const cheeks = wound(STEP_LOOK.code.cheek, (p) => (ring === along ? { x: 0, y: 0, z: p.z - mz } : { x: p.x - mx, y: 0, z: 0 }));
        expect(cheeks.length).toBeGreaterThan(20);
        expect(Math.max(...treads)).toBeLessThan(0);
        expect(Math.max(...cheeks)).toBeLessThan(0);
      }
    }
  });

  it("cuts a side no finer than a metre: a short tread's in one piece, a level stretch's in as many as its metres", () => {
    // Up 1.5 m over 4 m, then level, the edges 0.3 m under the axis: a side along every tread.
    const sink = lay(rect(12), (x, z) => Math.min(1.5, (x / 4) * 1.5) - 0.3 * Math.abs(z));
    const treads = quadsOf(sink).filter((q) => q.code === STEP_LOOK.code.tread);
    const lengths = treads.map((t) => Math.abs(t.c[1]!.x - t.c[0]!.x));
    expect(Math.max(...lengths)).toBeGreaterThan(5);
    treads.forEach((t, k) => {
      const pieces = sides(sink).filter((q) => Math.abs(q.c[2]!.y - t.c[0]!.y) < 1e-6);
      expect(pieces).toHaveLength(2 * Math.ceil(lengths[k]! - 1e-6));
    });
  });

  it("leans the side of a level stretch down the flight, enough for its shade and as good as level for the line art", () => {
    // Up along z, across the nudge the vertex stage gives the face's x (`STEPS_VERTEX_GLSL`).
    const sink = lay(rect(12).map((p) => ({ x: p.z, z: p.x })), (x, z) => Math.min(1.5, (z / 4) * 1.5) - 0.3 * Math.abs(x));
    // Not the ones under the kerbs at its ends: upright, facing along the flight as a kerb.
    const top = sides(sink).filter((q) => q.lift.every((l) => l === 0) && q.n.y !== 0);
    expect(top.length).toBeGreaterThan(0);
    const deg = 180 / Math.PI;
    for (const { n } of top) {
      expect(n.z).toBeLessThan(0);
      expect(Math.atan2(1e-5, -n.z) * deg).toBeLessThan(0.05);
      expect(Math.acos(n.y) * deg).toBeLessThan(2);
    }
    expect(TOON_VERTEX).toContain("vec3(n.x, 0.0, n.z) + vec3(1e-5, 0.0, 0.0)");
  });

  it("leaves a tread open that lies on the ground as a paving does, and closes one a little higher", () => {
    // Level along the axis, the edges `by` under it: the tread's lift of 0.05 m and that.
    const n = (by: number) => sides(lay(rect(3), (_, z) => -by * Math.abs(z))).length;
    expect(n(0.005)).toBe(0);
    expect(n(0.015)).toBeGreaterThan(0);
  });
});

describe("the stone of a flight (G-850)", () => {
  const luma = (c: readonly number[]) => 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
  /** The colours laid on a flight 1.5 m up over 4 m: of its treads and of its risers. */
  const laid = () => {
    const sink = new MeshSink();
    planSteps(sink, [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 2 }, { x: 0, z: 2 }], (x) => (x / 4) * 1.5);
    const of = (code: number) => {
      const v = sink.uvs2.findIndex((c, i) => i % 2 === 0 && c === code) / 2;
      return sink.colors.slice(v * 4, v * 4 + 3);
    };
    return { tread: of(STEP_LOOK.code.tread), riser: of(STEP_LOOK.code.riser) };
  };

  it("lays the treads in the squares' granite", () => {
    laid().tread.forEach((c, k) => expect(c).toBeCloseTo(SURFACE_COLOR.square[k]!, 2));
  });

  it("lays the risers in the same stone a fifth darker: an edge where both take the same light, no black rows", () => {
    const { tread, riser } = laid();
    expect(luma(riser) / luma(tread)).toBeGreaterThan(0.75);
    expect(luma(riser) / luma(tread)).toBeLessThan(0.85);
    // The hue is the tread's.
    riser.forEach((c, k) => expect(c / tread[k]!).toBeCloseTo(luma(riser) / luma(tread), 1));
  });

  it("mottles it no darker than the square's slabs with their joints and bands", () => {
    const { stone, patch, stain } = STEP_LOOK.mottle;
    // Half of the noise is a patch, a stain one point in ten: the mean within 4% of the plain stone, no point 10% off.
    expect(Math.abs(stone + patch / 2 - stain / 10 - 1)).toBeLessThan(0.04);
    expect(stone - stain).toBeGreaterThan(0.9);
    expect(stone + patch).toBeLessThan(1.1);
    expect(GROUND_GLSL).toContain(`k = ${stone.toFixed(2)} + ${patch.toFixed(2)} * step(`);
  });
});

describe("any flight on a run of steps (G-840)", () => {
  // Runs 1-30 m long climbing gently to as steep as the norm, on ground with bumps and a crest.
  const rand = mulberry32(840);
  const runs = Array.from({ length: 200 }, () => {
    const length = 1 + rand() * 29;
    const grade = rand() * 0.4;
    const bump = rand() * 0.3;
    const phase = rand() * 6;
    const across = (rand() - 0.5) * 0.2;
    return { length, ground: (x: number, z: number) => grade * x + bump * Math.sin(x * 0.7 + phase) * Math.min(1, x / 3) + across * z };
  });

  it.each(runs.map((r, i) => ({ i, ...r })))("keeps the norm: run $i", ({ length, ground }) => {
    const ring = [{ x: 0, z: 0 }, { x: length, z: 0 }, { x: length, z: 3 }, { x: 0, z: 3 }];
    const sink = new MeshSink();
    planSteps(sink, ring, ground);
    // Steeper than the norm at the foot, the flight starts there; it never tilts its risers or treads for it.
    expect(offNorm(sink, ring), `run ${length.toFixed(2)} m`).toBeNull();
  });

  it.each(runs.map((r, i) => ({ i, ...r })))("lies at most 0.02 m under the ground on its axis (round 2): run $i", ({ length, ground }) => {
    const ring = [{ x: 0, z: 0 }, { x: length, z: 0 }, { x: length, z: 3 }, { x: 0, z: 3 }];
    const sink = new MeshSink();
    planSteps(sink, ring, ground);
    expect(sunkUnder(sink, ring, ground)).toBeLessThanOrEqual(0.02 + 1e-6);
  });

  it("lays as many steps as its map counts, in one flight with no landing every 12 (round 2)", () => {
    // 40 steps on a run 15.7 m long rising 5.25 m: 0.131 on treads of 0.39, as the castle stairs.
    const ring = [{ x: 0, z: 0 }, { x: 15.73, z: 0 }, { x: 15.73, z: 10 }, { x: 0, z: 10 }];
    const sink = new MeshSink();
    planSteps(sink, ring, (x) => (x / 15.73) * 5.25, () => false, 40);
    expect(risersOf(sink, ring)).toHaveLength(40);
    expect(landings(sink, ring)).toBe(0);
    expect(offNorm(sink, ring, true)).toBeNull();
  });

  /** The flight of `n` mapped steps of `r` on an even slope `length` m long, and how far its treads stand over the slope at most. */
  const onSlope = (n: number, r: number, length: number, ground = (x: number) => (x / length) * n * r) => {
    const ring = [{ x: 0, z: 0 }, { x: length, z: 0 }, { x: length, z: 3 }, { x: 0, z: 3 }];
    const sink = new MeshSink();
    planSteps(sink, ring, ground, () => false, n);
    return { ring, sink, over: Math.max(...treadOver(sink, ring, ground)), landings: landings(sink, ring), steps: risersOf(sink, ring).length };
  };

  it("climbs a long gentle run with its mapped steps in groups, landings between, not all at the foot and a level stretch over the slope (G-2276)", () => {
    // Zaułek Hartwigów's w174897217: 21 steps on 16.2 m rising 3.4 m stood 1.69 m over the ground at the last.
    const f = onSlope(21, 0.16, 16.2);
    expect(f.steps).toBe(21);
    expect(f.landings).toBeGreaterThan(4);
    expect(f.over).toBeLessThan(0.35);
    expect(offNorm(f.sink, f.ring, true)).toBeNull();
    expect(sunkUnder(f.sink, f.ring, (x) => (x / 16.2) * 21 * 0.16)).toBeLessThanOrEqual(0.02 + 1e-6);
  });

  it("spreads mapped steps alike over the whole run where that keeps the stride, and where no norm's tread fits it", () => {
    const treads = (sink: MeshSink, ring: readonly P2[]) => {
      const us = risersOf(sink, ring).map((q) => q.u).sort((a, b) => a - b);
      return us.slice(1).map((u, i) => u - us[i]!);
    };
    const filled = onSlope(10, 0.125, 4);
    expect(filled.steps).toBe(10);
    for (const s of treads(filled.sink, filled.ring)) expect(s).toBeCloseTo(0.4, 6);
    // 0.24 m a tread, under the norm's stride, on a slope that starts gently: not where the ground rises past each level.
    const ring = [{ x: 0, z: 0 }, { x: 2.4, z: 0 }, { x: 2.4, z: 2 }, { x: 0, z: 2 }];
    const sink = new MeshSink();
    planSteps(sink, ring, (x) => 1.6 * (x / 2.4) ** 1.3, () => false, 10);
    expect(risersOf(sink, ring)).toHaveLength(10);
    for (const s of treads(sink, ring)) expect(s).toBeCloseTo(0.24, 6);
  });

  it("keeps mapped steps in one flight up to 0.45 m over the ground, and lays a landing past it (G-2276)", () => {
    const [under, past] = [onSlope(8, 0.14, 4), onSlope(8, 0.14, 4.16)];
    expect([under.steps, under.landings]).toEqual([8, 0]);
    expect(under.over).toBeGreaterThan(0.42);
    expect(under.over).toBeLessThanOrEqual(STEP_NORM.overGround);
    expect([past.steps, past.landings]).toEqual([8, 1]);
    expect(past.over).toBeLessThan(0.4);
  });

  it("keeps mapped steps in one flight past 0.45 m where a landing would only stand them higher: a bank at the top of a level run (G-2276)", () => {
    // Past the norm's longest run, so laid by the norm it would have a landing.
    const n = STEP_NORM.maxRun + 2;
    const f = onSlope(n, 0.15, 9, (x) => Math.max(0, x - 6) * n * 0.05);
    expect([f.steps, f.landings]).toEqual([n, 0]);
    expect(f.over).toBeGreaterThan(STEP_NORM.overGround);
  });

  it("lies as paving where its ends lie less than the norm's lowest riser apart", () => {
    const ring = [{ x: 0, z: 0 }, { x: 8, z: 0 }, { x: 8, z: 3 }, { x: 0, z: 3 }];
    const sink = new MeshSink();
    planSteps(sink, ring, (x) => (x / 8) * (STEP_NORM.riserMin - 0.01));
    expect(sink.empty).toBe(false);
    for (let v = 0; v < sink.vertexCount; v++) {
      expect(sink.normals[v * 3 + 1] ?? 0).toBeGreaterThan(0.9);
      expect(sink.uvs2[v * 2] ?? 0).toBeLessThan(STEP_LOOK.code.tread);
    }
  });
});
