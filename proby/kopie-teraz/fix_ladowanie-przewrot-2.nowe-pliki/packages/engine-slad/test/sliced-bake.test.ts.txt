import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { type WorldProp, bake } from "../src/renderer/mapcity/prop-batch";
import { type BakePart, type Placement, SlicedBake, packedToMesh } from "../src/renderer/mapcity/sliced-bake";

/** Parts of some 1 000 to 40 000 vertices: a chunk (8 192) takes several small ones or one large. */
const parts: BakePart[] = Array.from({ length: 12 }, (_, k) => (sink: MeshSink) => {
  for (let i = 0; i < 50 + ((k * 337) % 1700); i++) sink.box({ x: k + i * 0.01, y: i * 0.1, z: -k }, 0.2, 0.3 + k * 0.01, 0.1, hexColor(k % 2 ? "#ff0000" : "#00ff00"));
});

/** Byte for byte: a deep `toEqual` of some 200 000 floats each took most of the test's 20 s on CI. */
const same = (a: ArrayBufferView, b: ArrayBufferView): boolean => {
  const x = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const y = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

/** A model of `n` vertices, none of them round numbers, and a triangle or more. */
const model = (n: number): MeshSink => {
  const s = new MeshSink();
  for (let i = 0; i < n; i++) {
    const [y, r] = [Math.cos(i * 0.7), Math.sin(i * 0.7)];
    s.positions.push(Math.sin(i) * 1.7, i / 7, Math.cos(i) * 0.9);
    s.normals.push(r * Math.sin(i), y, r * Math.cos(i));
    s.colors.push((i % 11) / 11, (i % 7) / 7, (i % 3) / 3, 0.66);
    s.uvs.push(0, 0);
    s.uvs2.push(0, 0);
    if (i > 1) s.indices.push(i - 2, i, i - 1);
  }
  return s;
};
const tree = (x: number, yaw: number, scale: number, spread?: number): WorldProp => ({ prop: "tree", x, y: 0.13, z: -x / 3, yaw, shape: 0, scale, ...(spread ? { spread } : {}) });

describe("a mesh baked over frames (ADR-0050)", () => {
  it("packs the same vertices and triangles as the parts baked into one sink, in float32", () => {
    const whole = new MeshSink();
    for (const p of parts) p(whole);
    expect(whole.vertexCount).toBeGreaterThan(65535);
    const packed = new SlicedBake(parts).finish();
    expect(same(packed.positions, Float32Array.from(whole.positions))).toBe(true);
    expect(same(packed.normals, Float32Array.from(whole.normals))).toBe(true);
    expect(same(packed.colors, Float32Array.from(whole.colors))).toBe(true);
    expect(same(packed.uvs, Uint16Array.from(whole.uvs))).toBe(true);
    expect(packed.indices).toBeInstanceOf(Uint32Array);
    expect(same(packed.indices, Uint32Array.from(whole.indices))).toBe(true);
  });

  it("stops when asked, after a part, and is ready once the last is packed", () => {
    const job = new SlicedBake(parts);
    let calls = 0;
    while (!job.ready) {
      job.run(() => true);
      calls++;
    }
    // A part a call, and packing the chunks the last.
    expect(calls).toBe(parts.length + 1);
    // A small mesh takes 16-bit indices, as Babylon would make of it.
    expect(new SlicedBake(parts.slice(0, 1)).finish().indices).toBeInstanceOf(Uint16Array);
    expect(new SlicedBake([]).finish().indices).toHaveLength(0);
  });

  it("puts whole models in place after the parts with the bytes `bake` gives them, a model a step (G-2132)", () => {
    const [big, small] = [model(301), model(40)];
    const placements: Placement[] = [
      { model: () => big, at: tree(320.7, 0.4, 1.13) },
      { model: () => small, at: tree(-65.01, -2.2, 0.87, 0.6) },
      { model: () => big, at: tree(1000.3, 3, 0.71, 0.45) },
    ];
    const some = parts.slice(0, 3);
    const whole = new MeshSink();
    for (const p of some) p(whole);
    const own = whole.indices.length;
    for (const { model: m, at } of placements) bake(whole, m(), at);
    const job = new SlicedBake(some, placements);
    let calls = 0;
    while (!job.ready) {
      expect(job.packed).toBeNull();
      job.run(() => true);
      calls++;
    }
    expect(calls).toBe(some.length + 1 + placements.length);
    expect(job.ownIndices).toBe(own);
    const packed = job.packed!;
    for (const key of ["positions", "normals", "colors"] as const) expect(same(packed[key], Float32Array.from(whole[key])), key).toBe(true);
    expect(same(packed.uvs, Uint16Array.from(whole.uvs))).toBe(true);
    expect(same(packed.indices, Uint16Array.from(whole.indices))).toBe(true);
  });

  it("converts the parts' numbers alone: the models never pass through plain arrays (G-2132)", () => {
    const m = model(500);
    const from = vi.spyOn(Float32Array, "from");
    try {
      new SlicedBake(parts.slice(0, 1), Array.from({ length: 40 }, (_, i) => ({ model: () => m, at: tree(i, i, 1) }))).finish();
      const sink = new MeshSink();
      parts[0]!(sink);
      // Position, normal, colour and UV.
      expect(from.mock.results.reduce((n, r) => n + (r.value as Float32Array).length, 0)).toBe(sink.vertexCount * 12);
    } finally {
      from.mockRestore();
    }
  });

  it("converts the parts some eight thousand vertices at a time", () => {
    const small = model(100);
    const from = vi.spyOn(Float32Array, "from");
    try {
      new SlicedBake(Array.from({ length: 170 }, () => (sink: MeshSink) => sink.append(small))).finish();
      // Four arrays a chunk, the positions first: closed at 8192, the rest at the end.
      expect(from.mock.results.filter((_, i) => i % 4 === 0).map((r) => (r.value as Float32Array).length / 3)).toEqual([8200, 8200, 600]);
    } finally {
      from.mockRestore();
    }
  });

  it("takes 32-bit indices from 65536 vertices on, the models' counted", () => {
    const [part, m] = [model(535), model(1000)];
    const of = (extra: number) => {
      const one = model(extra);
      return new SlicedBake([(sink) => sink.append(part)], [...Array.from({ length: 64 }, (_, i) => ({ model: () => m, at: tree(i, 0, 1) })), { model: () => one, at: tree(0, 0, 1) }]).finish();
    };
    const [under, over] = [of(1000), of(1001)];
    expect(under.positions).toHaveLength(65535 * 3);
    expect(under.indices).toBeInstanceOf(Uint16Array);
    expect(over.indices).toBeInstanceOf(Uint32Array);
    expect(over.indices.at(-2)).toBe(65535);
  });

  /** Two parts, the second with the UV `v`, and a model after them. */
  const withUv = (v: number) => {
    const [plain, own] = [model(30), model(4)];
    own.uvs[3] = v;
    return new SlicedBake([(sink) => sink.append(plain), (sink) => sink.append(own)], [{ model: () => plain, at: tree(1, 0, 1) }]).finish();
  };

  it.each([
    [0, Uint16Array],
    [1, Uint16Array],
    [65535, Uint16Array],
    [65536, Float32Array],
    [-1, Float32Array],
    [0.5, Float32Array],
  ])("keeps a UV of %d as it is, in two bytes where they hold it (G-2249)", (v, kind) => {
    const packed = withUv(v);
    expect(packed.uvs).toBeInstanceOf(kind);
    expect(Array.from(packed.uvs)).toEqual(Array.from({ length: 128 }, (_, i) => (i === 63 ? v : 0)));
    const scene = new Scene(new NullEngine());
    const mesh = packedToMesh(scene, "furniture", packed)!;
    const uv = mesh.getVertexBuffer("uv")!;
    // What the card reads of it: two numbers a vertex, as they are, not scaled to 0..1.
    expect([uv.getSize(), uv.normalized, uv.byteStride, uv.byteOffset, uv.isUpdatable(), uv.getIsInstanced()]).toEqual([2, false, kind === Uint16Array ? 4 : 8, 0, false, false]);
    expect(uv.getBuffer(), "in the card at once").not.toBeNull();
    expect(Array.from(mesh.getVerticesData("uv")!)).toEqual(Array.from(packed.uvs));
    scene.getEngine().dispose();
  });
});
