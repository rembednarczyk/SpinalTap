import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type StreetPropKind, TREE_SPECIES } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GeometryBufferUniforms, Scene, geometryVertexShader } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { LEAF_WIND, LEAF_WIND_GLSL, swayLength } from "../src/npr/leaf-wind";
import { windyDepthVertex } from "../src/npr/leaf-wind-clock";
import { ToonMaterials } from "../src/npr/toon-material";
import { TOON_VERTEX } from "../src/npr/toon-shader-vertex";
import { farGrownOf } from "../src/renderer/mapcity/prop-green";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { bake, placeModel, type WorldProp } from "../src/renderer/mapcity/prop-batch";
import { GROWN_STYLE, PROP_SHAPES } from "../src/renderer/mapcity/prop-shapes";
import { MeshSink as Sink, type MeshSink } from "../src/renderer/mesh-sink";
import { glslProgram } from "./glsl-functions";

/** The wind in the leaves (ADR-0143 P3g-2, the user's order of 31.12). */
const glsl = glslProgram(LEAF_WIND_GLSL);
const by = (at: readonly number[], sway: number, wind: readonly number[]): number[] => glsl.call("leafWind", [[...at], [0, swayLength(sway), 0]], { wind: [...wind] }).value as number[];
const far = (v: readonly number[]): number => Math.hypot(...v);
const RAIN = LEAF_WIND.swing[1];
const windAt = (t: number, swing: number = RAIN): number[] => [LEAF_WIND.to[0] * swing, LEAF_WIND.to[1] * swing, t];
const times = Array.from({ length: 80 }, (_, i) => i * 0.37);

describe("the wind in the leaves", () => {
  it("moves what is marked a leaf, and nothing else: a full normal, a missing one and a slightly short one stand", () => {
    for (const t of times.slice(0, 12)) {
      for (const n of [[0, 1, 0], [0.577, 0.577, 0.577], [0, 0, 0], [0, 0.99, 0]]) expect(glsl.call("leafWind", [[3, 5, 8], n], { wind: windAt(t) }).value).toEqual([0, 0, 0].map(() => expect.closeTo(0, 9)));
    }
    expect(Math.max(...times.map((t) => far(by([3, 5, 8], 1, windAt(t)))))).toBeGreaterThan(0.6 * RAIN);
  });

  it("no further than one and a half of its swing, more in the rain than in dry weather, less for a leaf that gives way less", () => {
    const most = (sway: number, swing: number): number => Math.max(...times.map((t) => far(by([3, 5, 8], sway, windAt(t, swing)))));
    expect(most(1, RAIN)).toBeLessThan(1.5 * RAIN);
    expect(most(1, RAIN) / most(1, LEAF_WIND.swing[0])).toBeCloseTo(RAIN / LEAF_WIND.swing[0], 3);
    expect(most(0.25, RAIN)).toBeCloseTo(most(1, RAIN) * 0.25, 5);
  });

  it("smoothly from frame to frame, over the round of its clock too, neighbours together and trees apart", () => {
    const step = (t: number): number => far(by([3, 5, 8], 1, windAt(t + 1 / 60)).map((v, k) => v - by([3, 5, 8], 1, windAt(t))[k]!));
    expect(Math.max(...times.map(step))).toBeLessThan(0.012);
    const [end, start] = [windAt(LEAF_WIND.round), windAt(0)].map((w) => by([3, 5, 8], 1, w)) as [number[], number[]];
    end.forEach((v, k) => expect(v).toBeCloseTo(start[k]!, 6));
    const apart = (b: readonly number[]): number => Math.max(...times.map((t) => far(by([3, 5, 8], 1, windAt(t)).map((v, k) => v - by(b, 1, windAt(t))[k]!))));
    expect(apart([3.04, 5, 8])).toBeLessThan(0.3 * RAIN);
    expect(apart([10, 5, 12])).toBeGreaterThan(0.8 * RAIN);
  });
});

/** Lengths of a model's normals. */
const lengths = (s: MeshSink): number[] => Array.from({ length: s.vertexCount }, (_, i) => Math.hypot(...s.normals.slice(3 * i, 3 * i + 3)));
const top = (s: MeshSink, above: boolean): number[] => {
  const high = Math.max(...s.positions.filter((_, i) => i % 3 === 1));
  return lengths(s).filter((l, i) => l < 0.98 && s.positions[3 * i + 1]! > 0.8 * high === above);
};

describe("which leaves the wind moves", () => {
  it.each([
    ["a tree close by", nearModel("tree", GROWN_STYLE * TREE_SPECIES, "high")],
    ["the same from afar", farGrownOf(GROWN_STYLE * TREE_SPECIES)!],
    ["a shrub", nearModel("shrubs", 1, "high")],
  ])("%s: its leaves, not its wood nor its core", (_, model) => {
    const all = lengths(model);
    const loose = all.map((l, i) => ({ l, i })).filter(({ l }) => l < 0.98);
    expect(loose.length).toBeGreaterThan(0.3 * all.length);
    for (const { l } of loose) expect(l).toBeGreaterThanOrEqual(0.5 - 1e-6);
    // Brown is wood, and stands.
    all.forEach((l, i) => model.colors[4 * i]! > model.colors[4 * i + 1]! && expect(l).toBeCloseTo(1, 5));
    expect(all.some((l) => Math.abs(l - 1) < 1e-5)).toBe(true);
  });

  it("the top of a crown more than its foot", () => {
    const tree = nearModel("tree", GROWN_STYLE * TREE_SPECIES, "high");
    const mean = (l: readonly number[]): number => l.reduce((n, v) => n + v, 0) / l.length;
    expect(mean(top(tree, true))).toBeLessThan(mean(top(tree, false)) - 0.05);
  });

  it("the same leaves of a tree squeezed between two walls, baked either way", () => {
    const shape = GROWN_STYLE * TREE_SPECIES;
    const model = nearModel("tree", shape, "high");
    const at: WorldProp = { prop: "tree", x: 4, y: 1, z: -3, yaw: 0.7, shape, scale: 1.1, spread: 0.6 };
    const sink = new Sink();
    bake(sink, model, at);
    const packed = { positions: new Float32Array(model.vertexCount * 3), normals: new Float32Array(model.vertexCount * 3), colors: new Float32Array(model.vertexCount * 4), uvs: new Float32Array(model.vertexCount * 2), indices: new Uint32Array(model.indices.length) };
    placeModel(packed, 0, 0, model, at);
    const was = lengths(model);
    lengths(sink).forEach((l, i) => Math.abs(l - was[i]!) > 1e-6 && expect(l, `wierzchołek ${i}`).toBeCloseTo(was[i]!, 6));
    for (let i = 0; i < was.length; i += 97) expect(Math.hypot(...packed.normals.slice(3 * i, 3 * i + 3))).toBeCloseTo(was[i]!, 5);
  });

  it("nothing else of the street's furniture: no model has a normal as short as a leaf's", () => {
    const kinds = Object.keys(PROP_SHAPES).filter((k) => k !== "tree") as StreetPropKind[];
    const odd = [...kinds, "bollard" as const].flatMap((kind) =>
      (["low", "high"] as const).flatMap((quality) =>
        Array.from({ length: PROP_SHAPES[kind] ?? 1 }, (_, s) => (lengths(nearModel(kind, s, quality)).some((l) => l > 0.4 && l < 0.98) ? [`${kind} ${s} ${quality}`] : [])).flat(),
      ),
    );
    expect(odd).toEqual([]);
  });

  it("none of the trees without the full look, nor of the fallen leaves' tiles there", () => {
    for (const shape of [0, TREE_SPECIES]) for (const l of lengths(nearModel("tree", shape, "high"))) expect(l).toBeCloseTo(1, 5);
  });
});

describe("the wind in the passes", () => {
  it("the ink's depth has the very same wind as the picture, once", () => {
    const depth = windyDepthVertex(geometryVertexShader.shader);
    for (const source of [depth, TOON_VERTEX]) expect(source.split(LEAF_WIND_GLSL).length).toBe(2);
    expect(depth).toMatch(/worldPos\.xyz\+=leafWind\(worldPos\.xyz,normal\);/);
    expect(TOON_VERTEX).toMatch(/wp\.xyz \+= leafWind\(wp\.xyz, normal\);/);
    // Where on the screen the leaf lies in the buffer moves too, not only the depth it holds: else its line stands beside it.
    const blown = "#if defined(HAS_NORMAL_ATTRIBUTE) && NUM_BONE_INFLUENCERS==0";
    const placed = depth.split("\n").map((l) => l.trim()).filter((l) => l.includes("gl_Position="));
    expect(placed).toEqual(["gl_Position=viewProjection*worldPos;", "gl_Position=viewProjection*finalWorld*vec4(positionUpdated,1.0);"]);
    expect(depth).toContain(`${blown}\ngl_Position=viewProjection*worldPos;\n#else\n`);
    expect(depth.indexOf("+=leafWind(")).toBeLessThan(depth.indexOf("gl_Position="));
    expect(windyDepthVertex(depth)).toBe(depth);
    expect(() => windyDepthVertex("void main(){}")).toThrow(/geometry shader/);
    expect(GeometryBufferUniforms).toContain("world");
  });

  it("stands until the clock runs, then grows with the rain, and only the street's painted things are told", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, dusk: true });
    const [dressing, skin] = [materials.get("dressing"), materials.get("skin")];
    expect(materials.wind.value.asArray()).toEqual([0, 0, 0]);
    const told = (m: typeof dressing): unknown => (m as unknown as { _vectors3: Record<string, { x: number }> })._vectors3["wind"];
    expect(told(dressing)).toBeDefined();
    expect(told(skin)).toBeUndefined();
    const swing = (): number => Math.hypot(materials.wind.value.x, materials.wind.value.y);
    materials.wind.update(0.1);
    expect(swing()).toBeCloseTo(LEAF_WIND.swing[0], 5);
    materials.wind.setRain(1);
    materials.wind.update(0.5);
    expect(swing()).toBeGreaterThan(LEAF_WIND.swing[0]);
    expect(swing()).toBeLessThan(LEAF_WIND.swing[1]);
    for (let i = 0; i < 10; i++) materials.wind.update(1);
    expect(swing()).toBeCloseTo(LEAF_WIND.swing[1], 5);
    expect(materials.wind.value.z).toBeGreaterThan(10);
    const held = materials.wind.value.clone();
    materials.wind.update(0);
    expect(materials.wind.value.equals(held)).toBe(true);
    for (let i = 0; i < 70; i++) materials.wind.update(1);
    expect(materials.wind.value.z).toBeLessThan(LEAF_WIND.round);
    // It drops with the rain as it grew.
    materials.wind.setRain(0);
    materials.wind.update(0.5);
    expect(swing()).toBeGreaterThan(LEAF_WIND.swing[0]);
    expect(swing()).toBeLessThan(LEAF_WIND.swing[1]);
    materials.wind.update(5);
    expect(swing()).toBeCloseTo(LEAF_WIND.swing[0], 5);
    // A game stopped to be stepped by hand has the leaves as a still picture has them, whatever blew before.
    materials.wind.update(null);
    expect([materials.wind.value.asArray(), told(dressing)]).toEqual([[0, 0, 0], expect.objectContaining({ x: 0, y: 0, z: 0 })]);
    scene.getEngine().dispose();
  });
});
