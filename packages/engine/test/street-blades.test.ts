import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { MEMORIAL_CLEAR } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { AD_BANNERS, planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import { lookOfId } from "../src/renderer/mapcity/facade2077/assigned";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MAP_SIGNS_FRAGMENT } from "../src/renderer/mapcity/map-signs";
import { ROD_SEED, ROD_SHEET_SEED, planNeonLines, spanNeon } from "../src/renderer/mapcity/neon-curtain";
import { signSources } from "../src/renderer/mapcity/neon-sources";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { BLADE_EDGE_SEED, STREET_BLADE as B, STREET_BLADES, STREET_BLADE_GLSL, STREET_BLADE_SEED, type StreetBlade, WALL_POOL, WALL_POOL_GLSL, bladeReach, hasStreetBlade, planKoiPool, planStreetBladeCases, planStreetBladeLights, streetBlades } from "../src/renderer/mapcity/street-blades";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { Soup, deptakFrames, deptakThings } from "./deptak-fixture";
import { clinicCell } from "./facade2077-fixture";
import { type Value, glslProgram } from "./glsl-functions";

/** The upright signs of the model street (ADR-0143 F3): where they hang, what they are built of and what the shader paints on them. */

const ground = clinicCell().entries.drawnGround;
const frames = deptakFrames();
const flat = (): number => 0;
const of = (id: string): FacadeFrame => frames.find((f) => f.b.look >>> 0 === lookOfId(id))!;
const hung = () => frames.flatMap((f) => streetBlades(f, ground).map((h) => ({ f, ...h })));
type P = readonly [number, number, number];
interface Quad { readonly seed: number; readonly kind: number; readonly color: readonly number[]; readonly n: P; readonly at: readonly P[]; readonly uv: readonly (readonly number[])[] }
const quads = (s: MeshSink): Quad[] => Array.from({ length: s.vertexCount / 4 }, (_, q) => {
  const [v, c] = [q * 4, [0, 1, 2, 3]];
  return { seed: s.uvs2[v * 2]!, kind: s.uvs2[v * 2 + 1]!, color: s.colors.slice(v * 4, v * 4 + 4), n: s.normals.slice(v * 3, v * 3 + 3) as unknown as P, at: c.map((k) => s.positions.slice((v + k) * 3, (v + k) * 3 + 3) as unknown as P), uv: c.map((k) => s.uvs.slice((v + k) * 2, (v + k) * 2 + 2)) };
});
const spread = (q: readonly P[], k: 0 | 1 | 2): number => Math.max(...q.map((p) => p[k])) - Math.min(...q.map((p) => p[k]));
const middle = (q: readonly P[]): P => [0, 1, 2].map((k) => q.reduce((s, p) => s + p[k]!, 0) / q.length) as unknown as P;
/** How far a point stands out from a wall. */
const out = (w: FacadeFrame["walls"][number], p: P): number => (p[0] - w.a.x) * w.nx + (p[2] - w.a.z) * w.nz;
const lights = (fs: readonly FacadeFrame[] = frames): MeshSink => {
  const s = new MeshSink();
  planStreetBladeLights(s, fs, ground);
  return s;
};
const isFace = (q: Quad): boolean => q.kind === MAP_SIGN_KIND.ad;
const isEdge = (q: Quad): boolean => q.kind === MAP_SIGN_KIND.beam && q.seed === BLADE_EDGE_SEED;
const isPool = (q: Quad): boolean => q.kind === MAP_SIGN_KIND.beam && q.seed === WALL_POOL.seed;

describe("where the upright signs hang", () => {
  it("is on both sides of Krakowskie, every one of the table on its house, their letters those of the ads", () => {
    const all = hung();
    expect(all.map((h) => h.blade).sort((a, b) => STREET_BLADES.indexOf(a) - STREET_BLADES.indexOf(b))).toEqual(STREET_BLADES);
    expect(all.filter((h) => h.wall.nz < 0).length).toBeGreaterThan(6);
    expect(all.filter((h) => h.wall.nz > 0).length).toBeGreaterThan(6);
    for (const b of STREET_BLADES) expect([...AD_BANNERS[b.cell]!], b.id).toHaveLength(b.letters);
    expect(new Set(STREET_BLADES.map((b) => b.color)).size).toBe(5);
    for (const f of frames) expect(hasStreetBlade(f)).toBe(STREET_BLADES.some((b) => lookOfId(b.id) === f.b.look >>> 0));
  });

  it("is at their own height over the paving before the wall, the world's x along it", () => {
    for (const { wall, u, y, blade, f } of hung()) {
      const x = wall.a.x + ((wall.b.x - wall.a.x) * u) / wall.length;
      const z = wall.a.z + ((wall.b.z - wall.a.z) * u) / wall.length;
      expect(x).toBeCloseTo(blade.x, 9);
      expect(y - (ground(x + wall.nx, z + wall.nz) ?? f.b.foot)).toBeCloseTo(blade.y, 9);
      // Nobody's head, and under the eave.
      expect(blade.y - (B.high * (blade.size ?? 1)) / 2).toBeGreaterThan(3.6);
      expect(y - (B.high * (blade.size ?? 1)) / 2).toBeLessThan(f.eave);
    }
    // Where no ground is drawn, over the house's own foot.
    const f = of("w66330638");
    expect(streetBlades(f, () => null)[0]!.y).toBeCloseTo(f.b.foot + 6.6, 9);
  });

  it("is none on a house off the table, off the wall's ends, nor by a place of remembrance, out to the sign's own end", () => {
    const f = of("w66330638");
    expect(streetBlades(frames.find((g) => !hasStreetBlade(g))!, flat)).toEqual([]);
    const [h] = streetBlades(f, flat);
    const [dx, dz] = [(h!.wall.b.x - h!.wall.a.x) / h!.wall.length, (h!.wall.b.z - h!.wall.a.z) / h!.wall.length];
    const by = (far: number): FacadeFrame => {
      const o = far + bladeReach(h!.blade)[1];
      const [x, z] = [h!.wall.a.x + dx * h!.u + h!.wall.nx * o, h!.wall.a.z + dz * h!.u + h!.wall.nz * o];
      return { ...f, b: { ...f.b, remembrance: [{ name: "", x0: x, x1: x, z0: z, z1: z }] } } as unknown as FacadeFrame;
    };
    expect(streetBlades(by(MEMORIAL_CLEAR - 0.1), flat)).toEqual([]);
    expect(streetBlades(by(MEMORIAL_CLEAR + 0.1), flat)).toHaveLength(1);
    // Of a wall cut off a hair before the sign or a hair past it.
    const cut = (end: number): number => {
      const u = h!.u + end;
      const b = { x: h!.wall.a.x + dx * u, z: h!.wall.a.z + dz * u };
      return streetBlades({ ...f, walls: [{ ...h!.wall, b, length: u }] } as unknown as FacadeFrame, flat).length;
    };
    expect([cut(-0.05), cut(0.05)]).toEqual([0, 1]);
  });

  it("is clear of the bays, balconies, cables and signs there, and of the game's things on the walls", { timeout: 60_000 }, () => {
    const { things } = deptakThings(frames);
    const soup = new Soup(things.filter((t) => t.what !== "trees" && t.what !== "props"), 2.5);
    const cut = (b: StreetBlade): number => {
      const { wall, u, y } = hung().find((h) => h.blade.id === b.id && h.blade.x === b.x) ?? { ...streetBlades({ ...of(b.id) }, ground)[0]!, u: 0 };
      const [dx, dz] = [(wall.b.x - wall.a.x) / wall.length, (wall.b.z - wall.a.z) / wall.length];
      const [near, far] = bladeReach(b);
      let hits = 0;
      let all = 0;
      for (const along of [-0.1, 0, 0.1]) for (let o = near; o <= far + 1e-6; o += (far - near) / 6) for (let v = -1; v <= 1.001; v += 0.125) {
        all++;
        const p = { x: wall.a.x + dx * (u + along) + wall.nx * o, y: y + (v * B.high * (b.size ?? 1)) / 2, z: wall.a.z + dz * (u + along) + wall.nz * o };
        if (soup.near(p, 0.03)) hits++;
      }
      return hits / all;
    };
    // Two stand with their foot at a balcony's rail.
    for (const b of STREET_BLADES) expect(cut(b), `${b.id} ${b.x}`).toBeLessThan(0.1);
    expect(STREET_BLADES.filter((b) => cut(b) > 0).length).toBeLessThanOrEqual(2);
  });
});

describe("an upright sign", () => {
  it("has two faces in the ads' kind, a tube down its front and its pool on the wall, for eight triangles", () => {
    const all = quads(lights());
    expect(all).toHaveLength(4 * STREET_BLADES.length);
    for (const { f, blade, wall, y } of hung()) {
      const size = blade.size ?? 1;
      const near = quads(lights([f])).filter((q) => Math.abs(middle(q.at)[1] - y) < 1e-6 && Math.abs(middle(q.at)[0] - blade.x) < 1.6);
      const [near0, far0] = bladeReach(blade);
      expect([near0, far0]).toEqual([blade.off ?? 0.34, expect.closeTo((blade.off ?? 0.34) + 0.7 * size, 9)]);
      const faces = near.filter(isFace);
      expect(faces).toHaveLength(2);
      for (const q of faces) {
        expect(q.seed).toBe(100 + 10 * blade.letters + blade.cell);
        expect(q.color).toEqual([...hexColor(blade.color).slice(0, 3), 1]);
        expect(spread(q.at, 1)).toBeCloseTo(2.4 * size, 6);
        const outs = q.at.map((p) => out(wall, p));
        expect([Math.min(...outs), Math.max(...outs)]).toEqual([expect.closeTo(near0, 6), expect.closeTo(far0, 6)]);
        // Proud of the case's 10 cm by 4, each on its own side, looking away from the other.
        expect(Math.hypot(middle(q.at)[0] - middle(faces.find((o) => o !== q)!.at)[0], middle(q.at)[2] - middle(faces.find((o) => o !== q)!.at)[2])).toBeCloseTo(0.28, 6);
        const away = [middle(q.at)[0] - blade.x, 0] as const;
        expect(Math.sign(away[0] - (middle(faces.find((o) => o !== q)!.at)[0] - blade.x))).toBe(Math.sign(q.n[0]));
        // Read from the left whichever way one looks at it: the reader's right is up x the face's normal.
        const right = [q.n[2], -q.n[0]] as const;
        const along = q.at.map((p) => p[0] * right[0] + p[2] * right[1]);
        const [l, r] = [q.uv.map((uv, i) => ({ u: uv[0]!, a: along[i]! })).filter((c) => c.u === 0), q.uv.map((uv, i) => ({ u: uv[0]!, a: along[i]! })).filter((c) => c.u === 1)];
        expect(l[0]!.a).toBeGreaterThan(-Infinity);
        expect(Math.sign(r[0]!.a - l[0]!.a), `${blade.id} ${blade.x}`).toBe(Math.sign(quads(lights([of("w66330638")])).filter(isFace).map((e) => {
          const g = [e.n[2], -e.n[0]] as const;
          const at = (u: number): number => { const i = e.uv.findIndex((c) => c[0] === u); return e.at[i]![0] * g[0] + e.at[i]![2] * g[1]; };
          return at(1) - at(0);
        })[0]!));
        for (const [i, uv] of q.uv.entries()) expect(uv[1]).toBe(q.at[i]![1] > middle(q.at)[1] ? 1 : 0);
      }
      const [edge] = near.filter(isEdge);
      expect(edge!.at.map((p) => out(wall, p))).toEqual([0, 1, 2, 3].map(() => expect.closeTo(far0 + 0.06, 6)));
      expect(spread(edge!.at, 1)).toBeCloseTo(2.4 * size, 6);
      expect(Math.hypot(spread(edge!.at, 0), spread(edge!.at, 2))).toBeCloseTo(0.2, 6);
      expect(edge!.color).toEqual(faces[0]!.color);
      expect([edge!.n[0], edge!.n[2]]).toEqual([expect.closeTo(wall.nx, 9), expect.closeTo(wall.nz, 9)]);
      const [pool] = near.filter(isPool);
      expect([spread(pool!.at, 1), Math.hypot(spread(pool!.at, 0), spread(pool!.at, 2))]).toEqual([expect.closeTo(2.4 * size + 3, 6), expect.closeTo(3.2, 6)]);
      for (const p of pool!.at) expect(out(wall, p)).toBeCloseTo(0.16, 6);
      // As light a wall by every sign, whatever its colour.
      const c = pool!.color;
      expect((0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!) * c[3]!).toBeCloseTo(0.15, 6);
    }
  });

  it("lends the walls its faces' light alone: the tube and the pool add no source", () => {
    const s = lights([of("w66330638")]);
    const own = signSources(s, null);
    expect(own.length).toBeGreaterThan(0);
    expect(own.length).toBeLessThan(12);
    // Every source is at a face, none at the tube's nor at the pool's distance from the wall.
    const { wall, blade } = streetBlades(of("w66330638"), ground)[0]!;
    for (const q of own) {
      const o = out(wall, [q.x, q.y, q.z]);
      expect(o).toBeGreaterThan(bladeReach(blade)[0]);
      expect(o).toBeLessThan(bladeReach(blade)[1]);
    }
  });

  it("hangs in a dark case 6 cm larger than its face on two arms from the wall, the one before a balcony on longer ones", () => {
    for (const id of ["w66330638", "w67498732"]) {
      const f = of(id);
      const s = new MeshSink();
      planStreetBladeCases(s, [f], ground);
      const mine = streetBlades(f, ground);
      expect(s.vertexCount).toBe(mine.length * 3 * 24);
      mine.forEach(({ blade, wall, y }, i) => {
        const box = (k: number) => Array.from({ length: 24 }, (_, v) => { const c = ((i * 3 + k) * 24 + v) * 3; return [s.positions[c]!, s.positions[c + 1]!, s.positions[c + 2]!] as P; });
        const [near, far] = bladeReach(blade);
        const ends = (k: number) => { const o = box(k).map((p) => out(wall, p)); return [Math.min(...o), Math.max(...o)]; };
        expect(ends(0)).toEqual([expect.closeTo(near - 0.03, 5), expect.closeTo(far + 0.03, 5)]);
        expect(spread(box(0), 1)).toBeCloseTo(2.4 * (blade.size ?? 1) + 0.06, 5);
        for (const [k, up] of [[1, -0.36], [2, 0.36]] as const) {
          expect(ends(k)).toEqual([expect.closeTo(0, 5), expect.closeTo(near, 5)]);
          expect(spread(box(k), 1)).toBeCloseTo(0.05, 5);
          expect(middle(box(k))[1] - y).toBeCloseTo(up * 2.4 * (blade.size ?? 1), 5);
        }
        // Across the case: 20 cm, under the faces.
        const along = box(0).map((p) => (p[0] * (wall.b.x - wall.a.x) + p[2] * (wall.b.z - wall.a.z)) / wall.length);
        expect(Math.max(...along) - Math.min(...along)).toBeCloseTo(0.2, 5);
      });
      for (let v = 0; v < s.vertexCount; v++) expect(Math.max(...s.colors.slice(v * 4, v * 4 + 3))).toBeLessThan(0.2);
    }
  });
});

/** The signs' fragment stage at a point of a quad, as the shader's own text has it; `atlas`: what the ads' atlas holds. */
const pixel = (seed: number, kind: number, uv: readonly [number, number], more: { readonly dist?: number; readonly atlas?: (u: number, v: number, lod: number) => number; readonly over?: Record<string, Value> } = {}) => {
  const asked: number[][] = [];
  const texture2D = (_: Value, at: Value, lod: Value = 0): number[] => {
    const [u, v] = at as number[];
    asked.push([u!, v!, lod as number]);
    return [more.atlas?.(u!, v!, lod as number) ?? 0, 0, 0, 0];
  };
  const o = glslProgram(MAP_SIGNS_FRAGMENT, [], { texture2D }).call("main", [], {
    vUV: [...uv], vColor: [1, 0, 0, 1], vMeta: [seed, kind], vWorld: [0, 5, 0], vFacing: 1, vRod: 0, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 5, more.dist ?? 8], time: 0, intensity: 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0,
    gl_FragColor: [0, 0, 0, 0], ...more.over,
  }).out["gl_FragColor"] as number[];
  // Alpha is the light, the colour is multiplied by it: green over it is how white the red went.
  return { a: o[3]! / HUM, white: o[3]! > 0 ? o[1]! / o[3]! : 0, asked };
};
const HUM = 0.92;
const BAR = 5;
const KANJI = 3;

describe("what the shader paints on them", () => {
  const seedOf = (cell: number, letters: number): number => STREET_BLADE_SEED + 10 * letters + cell;
  /** A point of the common face, in metres from its upper left corner. */
  const at = (x: number, y: number, cell = BAR, letters = 3, more: Parameters<typeof pixel>[3] = {}) => pixel(seedOf(cell, letters), MAP_SIGN_KIND.ad, [x / 0.7, 1 - y / 2.4], more);

  it("is a frame 8 cm wide, its middle 5.5 cm inside the edge, white in its middle and never under two pixels", () => {
    // Down the left side, away from the letters' rows.
    const rim = (x: number, dist = 8) => at(x, 1.2, BAR, 3, { dist });
    const [mid, inside, past, field] = [rim(0.055), rim(0.055 + 0.022), rim(0.055 + 0.046), rim(0.3)];
    expect(mid.a).toBeCloseTo(1.4 + 0.42 + 0.05, 5);
    expect(inside.a).toBeGreaterThan(1.7);
    expect(past.a).toBeLessThan(0.42);
    expect(field.a).toBeLessThan(0.12);
    expect([mid.white, inside.white, past.white]).toEqual([expect.closeTo(0.5, 5), expect.closeTo(0, 5), expect.closeTo(0, 5)]);
    // The other three sides as well.
    for (const [x, y] of [[0.645, 1.2], [0.35, 0.055], [0.35, 2.345]] as const) expect(at(x, y).a).toBeCloseTo(mid.a, 4);
    // From 60 m a pixel is 8.4 cm: half a rim's width there is as much.
    expect(rim(0.055 + 0.046, 28).a).toBeLessThan(0.5);
    expect(rim(0.055 + 0.046, 60).a).toBeGreaterThan(1.6);
  });

  it("takes each letter out of its banner by itself: 0.48 m high, a capital 1.3 times that, at most 0.78 m apart in 2.1 m", () => {
    const first = (x: number, y: number, cell: number, n: number) => at(x, y, cell, n).asked[0]!;
    // A banner is 128 x 512 px in the atlas's lower half, its letters `step` apart from the middle.
    const px = (q: number[], cell: number) => [(q[0]! * 8 - cell - 0.5) * 128, (1 - q[1]! / 0.5) * 512 - 256];
    for (const [cell, n, pitch, step, large] of [[2, 2, 0.78, 472 / 3, 1], [KANJI, 3, 0.7, 472 / 3, 1], [BAR, 3, 0.7, 472 / 3, 1.3], [4, 4, 0.525, 118, 1.3], [6, 4, 0.525, 118, 1], [7, 3, 0.7, 472 / 3, 1.3], [0, 4, 0.525, 118, 1]] as const) {
      for (let k = 0; k < n; k++) {
        const y = 1.2 + (k + 0.5 - n / 2) * pitch;
        const [u, v] = px(first(0.35, y, cell, n), cell);
        expect([u, v], `${cell} ${k}`).toEqual([expect.closeTo(0, 3), expect.closeTo((k + 0.5 - n / 2) * step, 3)]);
        // A tenth of a metre aside and down: 84 px are 0.48 m.
        const [u1, v1] = px(first(0.45, y + 0.1, cell, n), cell);
        expect([u1! - u!, v1! - v!]).toEqual([expect.closeTo(17.5 / large, 3), expect.closeTo(17.5 / large, 3)]);
      }
      // Past the rows' ends the first and the last go on, no other banner's.
      expect(px(first(0.35, 0.01, cell, n), cell)[1]).toBeLessThan((0.5 - n / 2) * step);
      expect(px(first(0.35, 2.39, cell, n), cell)[1]).toBeGreaterThan((n / 2 - 0.5) * step);
    }
  });

  it("draws nothing of the atlas past a letter's own field: 50 px to each side and half its step up and down, 48 px at the most", () => {
    const lit = (x: number, y: number, cell: number, n: number): boolean => at(x, y, cell, n, { atlas: () => 1 }).a > 1.5;
    const m = 0.48 / 84;
    // The kanji's field: 100 px across and 96 of the 157 from one to the next up and down.
    expect([lit(0.35 + 40 * m, 1.2, KANJI, 3), lit(0.35, 1.2 + 47 * m, KANJI, 3), lit(0.35, 1.2 + 49 * m, KANJI, 3)]).toEqual([true, true, false]);
    // A narrow face of large letters: only its frame is lit at 50 px.
    expect(pixel(seedOf(KANJI, 3), MAP_SIGN_KIND.ad, [(0.35 + 49 * m) / 0.7, 0.5], { atlas: () => 1 }).a - at(0.35 + 49 * m, 1.2, KANJI).a).toBeCloseTo(1.5 + 0.76, 4);
    expect(pixel(seedOf(KANJI, 3), MAP_SIGN_KIND.ad, [(0.35 + 51 * m) / 0.7, 0.5], { atlas: () => 1 }).a - at(0.35 + 51 * m, 1.2, KANJI).a).toBeCloseTo(0, 4);
  });

  it("draws a stroke 2.4 pixels wider on every side, the dense kanji's 1.8, and these 15 % less white", () => {
    // One bright column of the atlas, half a pixel to each side, through the middle letter.
    const stroke = (cell: number) => (u: number, _: number, lod: number): number => (lod === 0 && Math.abs((u * 8 - cell - 0.5) * 128) < 0.5 ? 1 : 0);
    const wide = (cell: number, large = 1): number => {
      let w = 0;
      for (let p = 0; p < 6; p += 0.05) if (at(0.35 + ((p * 0.48) / 84) * large, 1.2, cell, 3, { atlas: stroke(cell) }).a > 1.4) w = p;
      return w;
    };
    for (const [cell, large, px] of [[BAR, 1.3, 2.9], [1, 1, 2.9], [2, 1, 2.3], [KANJI, 1, 2.3], [6, 1, 2.9]] as const) expect(Math.abs(wide(cell, large) - px), `${cell}`).toBeLessThan(0.08);
    expect(at(0.35, 1.2, 2, 3, { atlas: stroke(2) }).white).toBeCloseTo(0.425, 5);
    expect(at(0.35, 1.2, KANJI, 3, { atlas: stroke(KANJI) }).white).toBeCloseTo(0.425, 5);
    for (const cell of [0, 1, 4, BAR, 6, 7]) expect(at(0.35, 1.2, cell, 3, { atlas: stroke(cell) }).white, `${cell}`).toBeCloseTo(0.5, 5);
    // And a soft light round the letters out of the atlas's smaller pictures.
    expect(at(0.35, 1.2, KANJI, 3, { atlas: (_u, _v, lod) => (lod > 0 ? 1 : 0) }).a - at(0.35, 1.2, KANJI).a).toBeCloseTo(0.76, 5);
  });

  it("has a tube 3.6 cm wide down its front, white in its middle, never under two pixels", () => {
    const edge = (x: number, dist = 8) => pixel(BLADE_EDGE_SEED, MAP_SIGN_KIND.beam, [0.5 + x / 0.2, 0.3], { dist });
    expect([edge(0).a, edge(0).white]).toEqual([expect.closeTo(1.4, 5), expect.closeTo(0.5, 5)]);
    expect(edge(0.0105).a).toBeCloseTo(1.4, 5);
    expect(edge(-0.0205).a).toBe(0);
    expect(edge(0.0205).a).toBe(0);
    expect(edge(0.0205, 12).a).toBe(0);
    // From 40 m a pixel is 5.6 cm.
    expect(edge(0.0205, 40).a).toBeCloseTo(1.4, 5);
  });

  it("is told to the card in its own numbers: a whole one without its point stops the program", () => {
    for (const text of [STREET_BLADE_GLSL, WALL_POOL_GLSL]) expect(text.match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });

  it("lays the pool on the wall fullest right by the light, out at the sheet's edge and none by day", () => {
    const pool = (x: number, y: number, intensity = 1) => pixel(WALL_POOL.seed, MAP_SIGN_KIND.beam, [x, y], { over: { intensity } }).a * HUM;
    expect(pool(0.5, 0.5)).toBeCloseTo(1, 5);
    for (const [x, y] of [[0, 0.5], [1, 0.5], [0.5, 0], [0.5, 1]] as const) expect(pool(x, y)).toBeCloseTo(0, 5);
    const run = [0.5, 0.6, 0.7, 0.8, 0.9].map((x) => pool(x, 0.5));
    for (let i = 1; i < run.length; i++) expect(run[i]!).toBeLessThan(run[i - 1]!);
    expect(pool(0.75, 0.5)).toBeCloseTo(0.5, 5);
    expect(pool(0.5, 0.5, 0.5)).toBeCloseTo(0, 5);
    expect(pool(0.5, 0.5, 0.75)).toBeCloseTo(0.75 * 0.5, 5);
    // A billboard's beam is one still, and an ad with a seed of its own an ad.
    expect(pixel(3, MAP_SIGN_KIND.beam, [0.5, 1]).a).not.toBeCloseTo(1 / HUM, 2);
    expect(pixel(7, MAP_SIGN_KIND.ad, [0.5, 0.5], { atlas: () => 1 }).white).toBeCloseTo(0.4, 5);
  });
});

describe("the pink behind Neon Koi's letters (F3)", () => {
  const koi = of("w66330644");
  const plates = [...(koi.b.plates ?? [])];
  const pools = (f: FacadeFrame): Quad[] => {
    const s = new MeshSink();
    planKoiPool(s, [f]);
    return quads(s);
  };
  const withPlates = (p: typeof plates): FacadeFrame => ({ ...koi, b: { ...koi.b, plates: p } }) as FacadeFrame;

  it("lies on the wall behind the name's plate alone, 0.85 m past it, and on no other house", () => {
    const [p, ...rest] = pools(koi);
    expect(rest).toEqual([]);
    const name = plates.reduce((a, b) => (b.bottom > a.bottom ? b : a));
    const long = Math.hypot(name.b.x - name.a.x, name.b.z - name.a.z);
    expect(isPool(p!)).toBe(true);
    expect(Math.hypot(spread(p!.at, 0), spread(p!.at, 2))).toBeCloseTo(long - 0.6 + 1.7, 5);
    expect(spread(p!.at, 1)).toBeCloseTo(0.5 + 1.7, 5);
    expect(middle(p!.at)[0]).toBeCloseTo((name.a.x + name.b.x) / 2, 2);
    expect(middle(p!.at)[1]).toBeCloseTo((name.top + name.bottom) / 2 + 0.1, 5);
    expect(p!.color).toEqual([...hexColor("#ff2e9a").slice(0, 3), 0.47]);
    expect(pools({ ...koi, b: { ...koi.b, look: 1 } } as FacadeFrame)).toEqual([]);
    expect(pools({ ...koi, b: { ...koi.b, plates: undefined } } as FacadeFrame)).toEqual([]);
  });

  it("is for a plate of six metres and more, three over the bar's floor", () => {
    const base = koi.b.base;
    const w = plates.reduce((a, b) => (b.bottom > a.bottom ? b : a));
    const long = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z);
    const plate = (metres: number, over: number) => ({ ...w, b: { x: w.a.x + ((w.b.x - w.a.x) * metres) / long, z: w.a.z + ((w.b.z - w.a.z) * metres) / long }, bottom: base + over, top: base + over + 1 });
    expect([5.9, 6.1].map((m) => pools(withPlates([plate(m, 5)])).length)).toEqual([0, 1]);
    expect([2.9, 3.1].map((o) => pools(withPlates([plate(7, o)])).length)).toEqual([0, 1]);
  });
});

describe("the signs in the game's own cells", () => {
  const build = (more: Partial<typeof TODAY_LOOK>, lite = false) => {
    const scene = new Scene(new NullEngine());
    const { entries } = clinicCell();
    const builder = new CellBuilder({
      scene, entries, shadow: null, lite, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, ...more }),
      signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => false,
    } as unknown as CellBuilderDeps);
    const cell = new MapCells(entries).cellOf("2:-1");
    for (const [id, b] of entries.buildings) if (b.cell === cell.key && b.ring.every((p) => p.x > 256 && p.x < 384 && p.z > -128 && p.z < 0)) cell.buildings.add(id);
    builder.cell(cell);
    builder.near(cell, null, () => []);
    const uv2 = cell.signs?.getVerticesData("uv2") ?? [];
    const seeds = Array.from({ length: uv2.length / 2 }, (_, v) => ({ seed: uv2[v * 2]!, kind: Math.round(uv2[v * 2 + 1]!) }));
    const has = (name: "near" | "far") => {
      const p = cell[name]!.getVerticesData("position")!;
      return new Set(Array.from({ length: p.length / 3 }, (_, v) => [0, 1, 2].map((k) => Math.fround(p[v * 3 + k]!)).join()));
    };
    const cases = new MeshSink();
    planStreetBladeCases(cases, cell.frames, entries.drawnGround);
    const corners = Array.from({ length: cases.vertexCount }, (_, v) => [0, 1, 2].map((k) => Math.fround(cases.positions[v * 3 + k]!)).join());
    return {
      faces: seeds.filter((s) => s.kind === MAP_SIGN_KIND.ad && s.seed >= STREET_BLADE_SEED).length / 4,
      pools: seeds.filter((s) => s.kind === MAP_SIGN_KIND.beam && s.seed === WALL_POOL.seed).length / 4,
      cases: (["near", "far"] as const).map((n) => { const s = has(n); return corners.filter((c) => s.has(c)).length / corners.length; }),
      own: cell.frames.reduce((n, f) => n + streetBlades(f, entries.drawnGround).length, 0),
      curtains: cell.curtains.length,
      hung: cell.curtains.filter((s) => spanNeon(s, false) !== null).length,
      rods: seeds.filter((s) => s.kind === MAP_SIGN_KIND.tube && s.seed === ROD_SEED).length,
      sheets: seeds.filter((s) => s.kind === MAP_SIGN_KIND.tube && Math.floor(s.seed) >= ROD_SHEET_SEED && s.seed < ROD_SHEET_SEED + 3).length / 4,
      lines: (() => {
        const l = new MeshSink();
        planNeonLines(l, cell.curtains);
        const s = has("near");
        return l.vertexCount ? Array.from({ length: l.vertexCount }, (_, v) => [0, 1, 2].map((k) => Math.fround(l.positions[v * 3 + k]!)).join()).filter((c) => s.has(c)).length / l.vertexCount : 0;
      })(),
    };
  };

  it("hang in the full look alone, with its dusk and its neons' light, on a phone too: cases near and far, faces and pools", { timeout: 40_000 }, () => {
    for (const lite of [false, true]) {
      const full = build({ dusk: true, neons: true }, lite);
      expect(full.own).toBeGreaterThan(8);
      expect([full.faces, full.pools, full.cases]).toEqual([2 * full.own, full.own + 1, [1, 1]]);
      expect(full.hung).toBeGreaterThan(0);
      // The curtains hang with it from their dark lines: a phone's as sheets, a computer's as rods.
      expect([full.sheets, full.rods > 0, full.lines]).toEqual([lite ? full.hung : 0, !lite, 1]);
    }
    expect(build({ facades: true }).hung).toBeGreaterThan(0);
    for (const look of [{}, { dusk: true }, { neons: true }]) {
      const none = build(look);
      expect([none.faces, none.pools, none.curtains]).toEqual([0, 0, 0]);
      expect(Math.max(...none.cases)).toBeLessThan(0.1);
    }
  });

  it("take the place of the old banners on their houses and on the clinic, and leave every other house its own", () => {
    const plan = (fs: readonly FacadeFrame[], street: typeof ground | null) => {
      const s = new MeshSink();
      planCanyonSigns(s, fs, [], false, false, [], street);
      return quads(s).filter((q) => q.kind === MAP_SIGN_KIND.ad && q.seed < STREET_BLADE_SEED).map((q) => JSON.stringify(q.at));
    };
    const clinic = lookOfId("w67499277");
    const [mine, others] = [frames.filter((f) => hasStreetBlade(f) || f.b.look >>> 0 === clinic), frames.filter((f) => !hasStreetBlade(f) && f.b.look >>> 0 !== clinic)];
    expect(plan(others, ground)).toEqual(plan(others, null));
    expect(plan(others, null).length).toBeGreaterThan(0);
    expect(plan(mine, ground).length).toBeLessThan(plan(mine, null).length);
    const one = (f: FacadeFrame, street: typeof ground | null): number => plan([f], street).length;
    expect(one(of("w67499277"), ground)).toBeLessThan(one(of("w67499277"), null));
  });
});
