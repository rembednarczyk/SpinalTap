import { DRAIN_GRATE, GRAFFITI_DESIGNS, GRAFFITI_TABLE, HOUSE_PLATE, STICKER, STICKER_HOSTS, type StreetPropItem, grateVariant, graffitiHeight, graffitiLean, graffitiVariant, hostFace, hostFaces, plateVariant, stickerVariant } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Matrix, Vector3 } from "../src/babylon";
import { MeshSink } from "../src/renderer/mesh-sink";
import { PLATE_OUT, STICKER_OUT, bakeDecal, decalModel, grateModel, plateModel, stickerModel } from "../src/renderer/mapcity/decal-models";
import { COAT, PAINT_OUT, graffitiModel } from "../src/renderer/mapcity/decal-paint";
import { PLINTH_BAND } from "../src/renderer/mapcity/facade-frame";
import { type WorldProp, bake, toWorld } from "../src/renderer/mapcity/prop-batch";
import { buildPropModel } from "../src/renderer/mapcity/prop-models";

/**
 * The decals of ADR-0058 stage 6 as the renderer builds them from their variants: flat on the wall
 * inside their layout's rectangle, a sticker on its host's face as the host's model draws it, a
 * grate on the road's fall. The glitch scan checks where they stand; this checks they are drawn there.
 */

const points = (s: MeshSink) =>
  Array.from({ length: s.vertexCount }, (_, i) => ({
    x: s.positions[i * 3]!,
    y: s.positions[i * 3 + 1]!,
    z: s.positions[i * 3 + 2]!,
  }));
const EPS = 1e-6;

describe("graffiti (ADR-0058 stage 6)", () => {
  it("is one quad off the wall in its design's own proportions, its uv the design's place in the atlas", () => {
    for (let design = 0; design < GRAFFITI_DESIGNS; design++) {
      for (const [width, lift] of [[0.6, 0.3], [6, 12.5]] as const) {
        const g = graffitiModel({ design, width, lift });
        const height = graffitiHeight(design, width);
        expect(g.vertexCount, `design ${design}`).toBe(4);
        // Turned back by the hand's lean round the piece's middle.
        const lean = graffitiLean({ design, width, lift });
        const mid = lift + height / 2;
        const straight = points(g).map((p) => ({ x: p.x * Math.cos(lean) - (p.y - mid) * Math.sin(lean), y: mid + p.x * Math.sin(lean) + (p.y - mid) * Math.cos(lean), z: p.z }));
        for (const p of straight) {
          expect(Math.abs(p.x)).toBeCloseTo(width / 2, 9);
          expect([0, 1]).toContain(Math.round(((p.y - lift) / height) * 1e6) / 1e6);
          expect(p.z).toBe(PAINT_OUT);
        }
        const [us, vs] = [0, 1].map((k) => [0, 1, 2, 3].map((i) => g.uvs[i * 2 + k]!));
        expect((Math.max(...us!) - Math.min(...us!)) / (Math.max(...vs!) - Math.min(...vs!))).toBeCloseTo(width / height, 3);
        expect(g.uvs.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
        for (let i = 0; i < 4; i++) {
          expect([g.normals[i * 3], g.normals[i * 3 + 1], g.normals[i * 3 + 2]]).toEqual([0, 0, 1]);
          // Read from the left: the reader's left is the piece's +x, the picture's top its +y.
          expect(g.uvs[i * 2]).toBe(straight[i]!.x > 0 ? Math.min(...us!) : Math.max(...us!));
          expect(g.uvs[i * 2 + 1]).toBe(straight[i]!.y > lift + EPS ? Math.min(...vs!) : Math.max(...vs!));
        }
      }
    }
  });

  it("lies on the plinth band's face when painted on the band, in front of the band the facade draws", () => {
    for (let design = 0; design < GRAFFITI_DESIGNS; design++) {
      const flat = graffitiModel({ design, width: 1.4, lift: 0.2 });
      const onBand = graffitiModel({ design, width: 1.4, lift: 0.2, band: true });
      expect(onBand.vertexCount).toBe(flat.vertexCount);
      for (let i = 0; i < onBand.vertexCount; i++) {
        expect(onBand.positions[i * 3]).toBe(flat.positions[i * 3]);
        expect(onBand.positions[i * 3 + 2]! - flat.positions[i * 3 + 2]!).toBeCloseTo(PLINTH_BAND.out, 9);
        expect(onBand.positions[i * 3 + 2]!).toBeGreaterThan(PLINTH_BAND.out + 0.01);
      }
    }
  });

  it("lies 18 mm off the wall, each younger coat 6 mm over the one under it", () => {
    const off = (layer: number): number => graffitiModel({ design: 0, width: 2, lift: 0.3, layer }).positions[2]!;
    expect([off(0), off(1), off(2)].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0.018, 0.024, 0.03]);
  });

  it("is 1.6 m wide in the gallery of the furniture", () => {
    const xs = points(buildPropModel("graffiti", 0).sink).map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.6, 6);
  });

  it("draws every design differently", () => {
    const looks = Array.from({ length: GRAFFITI_DESIGNS }, (_, design) => JSON.stringify(graffitiModel({ design, width: 2, lift: 0.3 }).uvs));
    expect(new Set(looks).size).toBe(GRAFFITI_DESIGNS);
  });
});

describe("house number plates", () => {
  it("reads left to right for a passer-by in front of its wall: the first digit on the left", () => {
    // 17 on a wall facing yaw 0.7, seen by Babylon's left-handed camera 3 m in front of it.
    for (const yaw of [0.7, -2.4]) {
      const sink = new MeshSink();
      const p: WorldProp = { prop: "house-plate", x: 4, y: 1, z: -2, yaw, shape: 0, scale: 1, variant: plateVariant({ number: 17, letter: 0, lift: 2.2 }) };
      bake(sink, plateModel(p.variant!), p);
      const n = { x: Math.sin(yaw), z: Math.cos(yaw) };
      const target = new Vector3(p.x, p.y + 2.3, p.z);
      const view = Matrix.LookAtLH(target.add(new Vector3(n.x * 3, 0, n.z * 3)), target, Vector3.Up());
      // The digits: white quads under the rule for the street's name.
      const xs: number[] = [];
      for (let q = 0; q < sink.vertexCount; q += 4) {
        const at = (i: number) => new Vector3(sink.positions[i * 3]!, sink.positions[i * 3 + 1]!, sink.positions[i * 3 + 2]!);
        const c = at(q).add(at(q + 1)).add(at(q + 2)).add(at(q + 3)).scale(0.25);
        const white = sink.colors[q * 4]! > 0.9 && sink.colors[q * 4 + 2]! > 0.9;
        const out = (c.x - p.x) * n.x + (c.z - p.z) * n.z;
        if (white && Math.abs(out - PLATE_OUT.digits) < 1e-3 && c.y < p.y + 2.2 + HOUSE_PLATE.height - 0.06 && c.y > p.y + 2.2 + 0.02) xs.push(Vector3.TransformCoordinates(c, view).x);
      }
      // "1" is two segments, "7" three: two on the viewer's left (view x < 0), three on the right.
      expect(xs.filter((x) => x < 0), `yaw ${yaw}`).toHaveLength(2);
      expect(xs.filter((x) => x > 0), `yaw ${yaw}`).toHaveLength(3);
    }
  });

  it("stands its plate inside its rectangle on the wall, the number on it", () => {
    for (const [number, letter] of [
      [7, 0],
      [12, 1],
      [128, 2],
      [0, 0],
    ] as const) {
      const s = plateModel(plateVariant({ number, letter, lift: 2.2 }));
      for (const p of points(s)) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(HOUSE_PLATE.width / 2 + EPS);
        expect(p.y).toBeGreaterThanOrEqual(2.2 - EPS);
        expect(p.y).toBeLessThanOrEqual(2.2 + HOUSE_PLATE.height + EPS);
        expect(p.z).toBeGreaterThanOrEqual(-EPS);
        expect(p.z).toBeLessThanOrEqual(0.03);
      }
    }
    // More digits, more of them drawn.
    expect(plateModel(plateVariant({ number: 128, letter: 0, lift: 2 })).vertexCount).toBeGreaterThan(plateModel(plateVariant({ number: 7, letter: 0, lift: 2 })).vertexCount);
  });
});

/** The triangles of a model whose plane faces along (nx, 0, nz) and passes `out` from the axis at height y, near (x, z). */
const onModelFace = (m: MeshSink, nx: number, nz: number, p: { x: number; y: number; z: number }): boolean => {
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const i = m.indices[t + k]!;
      return {
        x: m.positions[i * 3]!,
        y: m.positions[i * 3 + 1]!,
        z: m.positions[i * 3 + 2]!,
      };
    });
    const e1 = { x: b!.x - a!.x, y: b!.y - a!.y, z: b!.z - a!.z };
    const e2 = { x: c!.x - a!.x, y: c!.y - a!.y, z: c!.z - a!.z };
    const n = {
      x: e1.y * e2.z - e1.z * e2.y,
      y: e1.z * e2.x - e1.x * e2.z,
      z: e1.x * e2.y - e1.y * e2.x,
    };
    const l = Math.hypot(n.x, n.y, n.z);
    if (l < 1e-9) continue;
    const u = { x: n.x / l, y: n.y / l, z: n.z / l };
    const s = Math.sign(u.x * nx + u.z * nz) || 1;
    if (Math.abs(u.y) > 0.01 || u.x * s * nx + u.z * s * nz < 0.999) continue;
    // In the triangle's plane, and inside it.
    const d = (p.x - a!.x) * u.x + (p.y - a!.y) * u.y + (p.z - a!.z) * u.z;
    if (Math.abs(d) > 0.002) continue;
    const area = (q: typeof a, r: typeof a, w: typeof a) => {
      const f = { x: r!.x - q!.x, y: r!.y - q!.y, z: r!.z - q!.z };
      const g = { x: w!.x - q!.x, y: w!.y - q!.y, z: w!.z - q!.z };
      return (f.y * g.z - f.z * g.y) * u.x + (f.z * g.x - f.x * g.z) * u.y + (f.x * g.y - f.y * g.x) * u.z;
    };
    const w0 = area(b, c, p);
    const w1 = area(c, a, p);
    const w2 = area(a, b, p);
    if ((w0 >= -1e-9 && w1 >= -1e-9 && w2 >= -1e-9) || (w0 <= 1e-9 && w1 <= 1e-9 && w2 <= 1e-9)) return true;
  }
  return false;
};

type V = { x: number; y: number; z: number };
/** Does the ray from `o` along `d` cross a triangle of the model between t0 and t1 (Möller-Trumbore)? */
const rayHits = (m: MeshSink, o: V, d: V, t0: number, t1: number): boolean => {
  const at = (i: number): V => ({
    x: m.positions[i * 3]!,
    y: m.positions[i * 3 + 1]!,
    z: m.positions[i * 3 + 2]!,
  });
  const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const cross = (a: V, b: V): V => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  });
  const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
  for (let k = 0; k < m.indices.length; k += 3) {
    const a = at(m.indices[k]!);
    const e1 = sub(at(m.indices[k + 1]!), a);
    const e2 = sub(at(m.indices[k + 2]!), a);
    const p = cross(d, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-12) continue;
    const s = sub(o, a);
    const u = dot(s, p) / det;
    const q = cross(s, e1);
    const v = dot(d, q) / det;
    const t = dot(e2, q) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > t0 && t < t1) return true;
  }
  return false;
};

describe("stickers on their hosts", () => {
  it("has the faces of the hosts' models where the decals' table says (`STICKER_HOSTS`)", () => {
    for (const h of STICKER_HOSTS) {
      const model = buildPropModel(h.kind, 0).sink;
      for (const face of hostFaces(h)) {
        for (const y of [h.low - STICKER.height / 2, h.low, h.high, h.high + STICKER.height / 2]) {
          const f = hostFace(h, face, y);
          const t = { x: -f.nz, z: f.nx };
          for (const along of [-STICKER.width / 2, 0, STICKER.width / 2]) {
            const p = {
              x: f.nx * f.out + t.x * along,
              y,
              z: f.nz * f.out + t.z * along,
            };
            expect(onModelFace(model, f.nx, f.nz, p), `${h.kind} face ${face} at ${y.toFixed(2)} m, ${along} along`).toBe(true);
          }
        }
      }
    }
  });

  it("puts no part of the host's model in front of a sticker (the modern lamp's LED strip, the cabinet's lamp)", () => {
    for (const h of STICKER_HOSTS) {
      const model = buildPropModel(h.kind, 0).sink;
      for (const face of hostFaces(h)) {
        // Every 2 cm over the heights a sticker covers.
        for (let y = h.low - STICKER.height / 2; y <= h.high + STICKER.height / 2 + 1e-9; y += 0.02) {
          const f = hostFace(h, face, y);
          const t = { x: -f.nz, z: f.nx };
          for (const along of [-STICKER.width / 2, 0, STICKER.width / 2]) {
            // Does a ray out of the face from this point of the sticker hit the model within 5 cm?
            const p = {
              x: f.nx * f.out + t.x * along,
              y,
              z: f.nz * f.out + t.z * along,
            };
            const hit = rayHits(model, p, { x: f.nx, y: 0, z: f.nz }, 0.002, 0.05);
            expect(hit, `${h.kind} face ${face} at ${y.toFixed(2)} m, ${along} along`).toBe(false);
          }
        }
      }
    }
  });

  it("sticks every sticker flat on its face, `STICKER_OUT` off it", () => {
    expect(STICKER_OUT).toBeGreaterThanOrEqual(0.002);
    STICKER_HOSTS.forEach((h, host) => {
      for (const face of hostFaces(h)) {
        const s = stickerModel(stickerVariant({ design: face % 8, host, face, lift: h.low }));
        expect(s.vertexCount).toBeGreaterThan(0);
        for (const p of points(s)) {
          const f = hostFace(h, face, p.y);
          const off = p.x * f.nx + p.z * f.nz - f.out;
          expect(off, h.kind).toBeGreaterThanOrEqual(STICKER_OUT - EPS);
          expect(off, h.kind).toBeLessThanOrEqual(STICKER_OUT + 0.001 + EPS);
          expect(Math.abs(-p.x * f.nz + p.z * f.nx)).toBeLessThanOrEqual(STICKER.width / 2 + EPS);
        }
      }
    });
  });
});

describe("gully grates", () => {
  it("lie on the road's fall, from its underside to its top over the terrain under its middle", () => {
    for (const [slopeX, slopeZ] of [
      [0, 0],
      [0.08, -0.05],
      [-0.15, 0.15],
    ] as const) {
      const g = grateModel(grateVariant({ casting: 1, slopeX, slopeZ }));
      for (const p of points(g)) {
        const plane = slopeX * p.x + slopeZ * p.z;
        expect(p.y - plane).toBeGreaterThanOrEqual(DRAIN_GRATE.bottom - EPS);
        expect(p.y - plane).toBeLessThanOrEqual(DRAIN_GRATE.top + 0.002 + EPS);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(DRAIN_GRATE.length / 2 + EPS);
        expect(Math.abs(p.z)).toBeLessThanOrEqual(DRAIN_GRATE.width / 2 + EPS);
      }
    }
  });
});

describe("decals among the street furniture", () => {
  it("keep their variants into the world pieces and build from them", () => {
    const items: StreetPropItem[] = [
      {
        prop: "graffiti",
        x: 1,
        y: 0,
        z: 2,
        yaw: 0,
        variant: graffitiVariant({
          design: 3,
          width: 1,
          lift: 0.3,
        }),
      },
      { prop: "bench", x: 4, y: 0, z: 2, yaw: 0, variant: 77 },
    ];
    const [g, b] = toWorld(items, { x: 0, y: 0, z: 0 });
    expect(g!.variant).toBe(items[0]!.variant);
    expect(b!.variant).toBeUndefined();
    expect(decalModel("graffiti", g!.variant!)!.positions).toEqual(graffitiModel({ design: 3, width: 1, lift: 0.3 }).positions);
    expect(decalModel("bench", 0)).toBeNull();
  });

  it("bakes a piece of graffiti with its place in the atlas, its paint and its spot on the wall, a plate without a place", () => {
    const sink = new MeshSink();
    bakeDecal(sink, { prop: "house-plate", variant: 12, x: 0, y: 0, z: 0, yaw: 0 } as never);
    const before = sink.vertexCount;
    expect(sink.uvs.every((v) => v === 0)).toBe(true);
    const own = graffitiModel({ design: 3, width: 2, lift: 0.5 });
    bakeDecal(sink, { prop: "graffiti", variant: graffitiVariant({ design: 3, width: 2, lift: 0.5 }), x: 10, y: 0, z: 0, yaw: 0 } as never);
    expect(sink.vertexCount - before).toBe(4);
    expect(sink.uvs.slice(before * 2)).toEqual(own.uvs);
    expect(sink.uvs.length).toBe(sink.vertexCount * 2);
    bakeDecal(sink, { prop: "bench", variant: 0, x: 0, y: 0, z: 0, yaw: 0 } as never);
    expect(sink.vertexCount - before).toBe(4);
  });

  it("tells the paint by its colour: age, the hue's turn or a tag's can, its light", () => {
    const [tag, mural] = ["tag", "mural"].map((kind) => GRAFFITI_TABLE.findIndex((d) => d.kind === kind)) as [number, number];
    const colour = (g: Parameters<typeof graffitiModel>[0]): number[] => graffitiModel(g).colors.slice(0, 4);
    const base = { width: 2, lift: 0.5 };
    expect(colour({ ...base, design: 0 })).toEqual([0, 0, 0, 1]);
    expect(colour({ ...base, design: 0, age: 1, hue: 3 })).toEqual([0.5, 3 / 16, 0, 1]);
    expect(colour({ ...base, design: tag, age: 2, hue: 3 })).toEqual([1, 11 / 16, 0, 1]);
    expect([colour({ ...base, design: 0, glow: true })[2], colour({ ...base, design: mural })[2], colour({ ...base, design: 0, band: true })[2], colour({ ...base, design: mural, band: true })[2]]).toEqual([1, 0.5, 0.125, 0.5]);
    // A younger layer lies over an older one.
    const z = (layer: number): number => graffitiModel({ ...base, design: 0, layer }).positions[2]!;
    expect([z(1) - z(0), z(3) - z(0)]).toEqual([expect.closeTo(COAT, 9), expect.closeTo(3 * COAT, 9)]);
  });
});
