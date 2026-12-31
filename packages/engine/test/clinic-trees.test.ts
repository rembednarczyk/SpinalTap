import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { TREE_SPECIES, treeSpecies } from "@seki/core";
import { LUBLIN_STREET_PROPS } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { DOOR_PANES } from "../src/npr/door-panes";
import { DOOR_MARK } from "../src/npr/dusk-look";
import { LEAF_LIGHT, leafAlpha } from "../src/npr/leaf-light";
import { PERSON_FLAG } from "../src/npr/paint-flags";
import { ToonMaterials } from "../src/npr/toon-material";
import { DRESS_FLAG, type MeshSink } from "../src/renderer/mesh-sink";
import { midTree } from "../src/renderer/mapcity/detail-tiles";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { tree } from "../src/renderer/mapcity/prop-green";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { LEAFY_STYLE, leafyAt, treeStyleAt, treeStyleOf } from "../src/renderer/mapcity/prop-shapes";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import { FULL_LEAVES, PHONE_LEAVES, THICK_LEAVES } from "../src/renderer/mapcity/tree-plan";
import { toonPixel } from "./toon-pixel";

/** The three trees before the clinic and Neon Koi that stand in leaves in the full look (ADR-0143, the user's decision of 31.12), and the light their leaves hold at night. */

const PLACES = [[316, -79.9], [300.3, -76.3], [288, -73.5]] as const;
const items = Object.values(LUBLIN_STREET_PROPS).flat().filter((i) => i.prop === "tree");
const here = { x: 0, y: 0, z: 0 };
const triangles = (s: MeshSink): number => s.indices.length / 3;
/** The leaves of a tree: each a leaf of one colour whose alpha is not the bark's, or, of a tree without the light, not brown. */
const alphas = (s: MeshSink): number[] => Array.from({ length: s.vertexCount }, (_, i) => s.colors[4 * i + 3]!).filter((a) => a < 0.9 && a > 0.7);
/** The leaves of the crown from stalk to tip on the average (m): six vertices each, the tip the third, the stalk the last (`leaf-forms.ts`). */
const cardLength = (s: MeshSink): number => {
  const long: number[] = [];
  for (let i = 0; i < s.vertexCount; i++) if (s.colors[4 * i + 3]! > 0.77 && s.colors[4 * i + 3]! < 0.85) {
    const at = (k: number): number[] => s.positions.slice(3 * (i + k), 3 * (i + k) + 3);
    const [a, c] = [at(5), at(2)];
    long.push(Math.hypot(a[0]! - c[0]!, a[1]! - c[1]!, a[2]! - c[2]!));
    i += 5;
  }
  return long.reduce((p, q) => p + q, 0) / long.length;
};

describe("the trees before the clinic", () => {
  it("are three on the map, in the smooth crown by their place's hash, and in leaves in the full look alone", () => {
    for (const [x, z] of PLACES) {
      expect(leafyAt(x, z)).toBe(true);
      // By place to 10 cm on either side.
      for (const [dx, dz] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]] as const) expect(leafyAt(x + dx, z + dz)).toBe(true);
      for (const [dx, dz] of [[0.11, 0], [-0.11, 0], [0, 0.11], [0, -0.11]] as const) expect(leafyAt(x + dx, z + dz)).toBe(false);
      expect(treeStyleAt(x, z)).toBe(1);
    }
    const [plain, full] = [toWorld(items, here), toWorld(items, here, true)];
    // Every other tree is the generator's there (`tree-grown.test.ts`), none of the smooth ones is left.
    expect(full.filter((p) => treeStyleOf(p.shape) < LEAFY_STYLE)).toEqual([]);
    const changed = full.filter((p) => treeStyleOf(p.shape) === LEAFY_STYLE);
    expect(changed.map((p) => [p.x, p.z]).sort()).toEqual(PLACES.map((p) => [...p]).sort());
    for (const p of changed) expect(treeStyleOf(p.shape)).toBe(LEAFY_STYLE);
    full.forEach((p, i) => expect(p.shape % TREE_SPECIES).toBe(treeSpecies(items[i]!.variant)));
    expect(new Set(full.map((p) => p.shape % TREE_SPECIES)).size).toBeGreaterThan(2);
    full.forEach((p, i) => expect([p.shape % TREE_SPECIES, p.scale, p.x, p.y, p.z, p.spread]).toEqual([plain[i]!.shape % TREE_SPECIES, plain[i]!.scale, plain[i]!.x, plain[i]!.y, plain[i]!.z, plain[i]!.spread]));
  });

  it("change nothing else that stands in their place", () => {
    for (const prop of ["bench", "monument", "waste-bin"] as const) for (const [x, z] of PLACES) expect(toWorld([{ prop, x, y: 0, z, yaw: 0, variant: 1 }], here, true)[0]!.shape, prop).toBe(1);
  });

  it("are the only pieces with that many shapes that are trees", () => {
    for (const kind of ["clutter", "room-detail"] as const) for (const quality of ["high", "low"] as const) expect(nearModel(kind, LEAFY_STYLE * TREE_SPECIES, quality).vertexCount, kind).toBeLessThan(nearModel("tree", LEAFY_STYLE * TREE_SPECIES, quality).vertexCount / 10);
  });

  it("are leaves in their species' greens, the darker the deeper in the crown", () => {
    for (const quality of ["high", "low"] as const) for (let s = 0; s < TREE_SPECIES; s++) {
      const sink = nearModel("tree", s + LEAFY_STYLE * TREE_SPECIES, quality);
      const greens = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.colors[4 * i + 3]! > 0.77 && sink.colors[4 * i + 3]! < 0.85).map((i) => sink.colors[4 * i + 1]!);
      expect(Math.min(...greens), `${s} ${quality}`).toBeGreaterThan(0.2);
      expect(Math.max(...greens) / Math.min(...greens), `${s} ${quality}`).toBeGreaterThan(1.4);
    }
  });

  it("are so on the street only with the dusk and the neons of the full look", () => {
    const drawn = (look: Partial<typeof TODAY_LOOK>): number => {
      const scene = new Scene(new NullEngine());
      const props = new StreetProps({ scene, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, ...look }), quality: "low", now: () => 0 });
      props.spawn(1, [{ prop: "tree", x: 316, y: 0, z: -79.9, yaw: 0, variant: 0 }], here);
      props.update({ x: 316, y: 1.6, z: -70 });
      return props.meshes.reduce((s, m) => s + m.getTotalVertices(), 0);
    };
    const plain = drawn({});
    expect(drawn({ dusk: true })).toBe(plain);
    expect(drawn({ neons: true })).toBe(plain);
    // The phone's own leafy tree in the smooth one's place, and nothing else.
    const [leafy, smooth] = [2, 1].map((style) => nearModel("tree", style * TREE_SPECIES, "low").vertexCount) as [number, number];
    expect(leafy).toBeGreaterThan(2 * smooth);
    expect(drawn({ dusk: true, neons: true }) - plain).toBe(leafy - smooth);
  });

  it("have more and longer leaves than the town's on a computer, and half their triangles on a phone, which draws no other tree in leaves", () => {
    for (let s = 0; s < TREE_SPECIES; s++) {
      const shape = s + LEAFY_STYLE * TREE_SPECIES;
      const [high, low, town] = [nearModel("tree", shape, "high"), nearModel("tree", shape, "low"), tree(s)];
      expect(triangles(high) / triangles(town), `${s}`).toBeGreaterThan(1.15);
      expect(triangles(high) / triangles(town), `${s}`).toBeLessThan(1.35);
      expect(triangles(low), `${s}`).toBeGreaterThan(2600);
      expect(triangles(low), `${s}`).toBeLessThan(5000);
      expect(cardLength(high) / FULL_LEAVES.leaf / 1.6, `${s}`).toBeGreaterThan(1.1);
      expect(cardLength(high) / FULL_LEAVES.leaf / 1.6, `${s}`).toBeLessThan(1.6);
      // Half a metre from tip to tip.
      expect(cardLength(high), `${s}`).toBeGreaterThan(0.42);
      expect(cardLength(high), `${s}`).toBeLessThan(0.56);
      // Built once.
      expect(nearModel("tree", shape, "low")).toBe(low);
      expect(nearModel("tree", shape, "high")).toBe(high);
      expect(midTree(shape)).toBe(midTree(shape));
      expect(triangles(nearModel("tree", s, "low"))).toBeLessThan(triangles(low) / 4);
    }
    // Longer on the phone. Over all the species: a clump of eight leaves alone strays from its mean length by some 6 %.
    const mean = (q: "high" | "low"): number => Array.from({ length: TREE_SPECIES }, (_, s) => cardLength(nearModel("tree", s + LEAFY_STYLE * TREE_SPECIES, q))).reduce((a, b) => a + b, 0) / TREE_SPECIES;
    expect(mean("low") / mean("high")).toBeCloseTo(PHONE_LEAVES.leaf / THICK_LEAVES.leaf, 1);
    expect(PHONE_LEAVES.leaf / THICK_LEAVES.leaf).toBeCloseTo(1.5 / 1.35, 1);
    expect([THICK_LEAVES.perCluster, PHONE_LEAVES.perCluster]).toEqual([22, 8]);
  });

  it("hold the light in their leaves near and far, no other tree's do", () => {
    const [from, to] = LEAF_LIGHT.alpha;
    for (const sink of [nearModel("tree", LEAFY_STYLE * TREE_SPECIES, "high"), nearModel("tree", LEAFY_STYLE * TREE_SPECIES, "low"), midTree(LEAFY_STYLE * TREE_SPECIES)]) {
      const all = alphas(sink);
      expect(all.length).toBeGreaterThan(0.6 * sink.vertexCount);
      expect(Math.min(...all)).toBeGreaterThanOrEqual(from);
      expect(Math.max(...all)).toBeLessThanOrEqual(to);
      // From leaf to leaf over most of the range.
      expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.7 * (to - from));
      expect(new Set(all.map((a) => a.toFixed(4))).size).toBeGreaterThan(100);
    }
    for (const sink of [tree(0), midTree(0), nearModel("tree", 0, "high"), nearModel("tree", 0, "low")]) expect(alphas(sink)).toEqual([]);
  });

  it("hold the more of it the further out in the crown", () => {
    const sink = nearModel("tree", LEAFY_STYLE * TREE_SPECIES, "high");
    const by: [number, number][] = [];
    for (let i = 0; i < sink.vertexCount; i++) if (sink.colors[4 * i + 3]! < 0.9 && sink.colors[4 * i + 3]! > 0.7) by.push([Math.hypot(sink.positions[3 * i]!, sink.positions[3 * i + 2]!), sink.colors[4 * i + 3]!]);
    const mean = (l: [number, number][]): number => l.reduce((s, [, a]) => s + a, 0) / l.length;
    expect(mean(by.filter(([r]) => r > 2))).toBeGreaterThan(mean(by.filter(([r]) => r < 1)) + 0.005);
  });
});

describe("the light in the leaves", () => {
  const GREEN = [0.25, 0.42, 0.22];
  const PROP = ["VERTEXCOLOR", "DRESS_FLAGS", "DUSK"];
  /** A leaf's pixel, its normal `turn` away from the eye (0 facing it, 1 edge on). */
  const leaf = (alpha: number, night: number, turn = 0, defines: readonly string[] = PROP, ambient = 0.1): number[] => {
    const c = 1 - turn;
    return toonPixel({ defines, with: { vColor: [...GREEN, alpha], baseColor: [1, 1, 1], duskNow: [night, 0, 0, 0], vNormal: [Math.sqrt(1 - c * c), 0, c], sunColor: [0, 0, 0], ambientColor: [ambient, ambient, ambient], rimStrength: 0 } }).slice(0, 3);
  };
  const more = (alpha: number, night: number, turn = 0): number[] => leaf(alpha, night, turn).map((v, i) => v - leaf(1, night, turn)[i]!);
  const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

  it("is a share of the leaf's own green by night, more in some leaves than in others, and nothing by day", () => {
    const [least, most] = [luma(more(leafAlpha(0), 1)), luma(more(leafAlpha(1), 1))];
    // The crown's shade as it was looked at: some L 0.03 without it, 0.05 to 0.09 with it.
    expect(least).toBeGreaterThan(0.009);
    expect(least).toBeLessThan(0.018);
    expect(most).toBeGreaterThan(0.04);
    expect(most).toBeLessThan(0.065);
    expect(luma(more(leafAlpha(0.5), 1))).toBeCloseTo((least + most) / 2, 3);
    expect(luma(more(leafAlpha(1), 0.5))).toBeCloseTo(most / 2, 3);
    for (const a of [0, 0.5, 1]) for (const v of more(leafAlpha(a), 0)) expect(v).toBeCloseTo(0, 6);
    const [r, g, b] = more(leafAlpha(1), 1);
    expect(g!).toBeGreaterThan(r!);
    expect(g!).toBeGreaterThan(b!);
  });

  it("is all there in the dark, less on a leaf in some light of its own, and none on one lit already", () => {
    const [from, to] = LEAF_LIGHT.held;
    const of = (ambient: number): readonly [number, number] => {
      const [without, with2] = [leaf(1, 1, 0, PROP, ambient), leaf(leafAlpha(1), 1, 0, PROP, ambient)];
      return [luma(without), luma(with2) - luma(without)];
    };
    const [dark, all] = of(0.05);
    expect(dark).toBeLessThan(from);
    let last = all;
    for (let a = 0.05; a < 0.6; a += 0.02) {
      const [own, light] = of(a);
      if (own < 0.038) expect(light).toBeCloseTo(all, 6);
      if (own > 0.05 && own < 0.1) expect(light).toBeLessThan(last);
      if (own > 0.046) expect(light).toBeLessThan(all - 1e-5);
      if (own < 0.11) expect(light).toBeGreaterThan(0);
      if (own > 0.1165) expect(light).toBeCloseTo(0, 9);
      // No leaf is lit past the shade the picture's dark is counted by, L 0.12.
      if (own < 0.12) expect(own + light).toBeLessThan(0.12);
      last = light;
    }
    expect(to).toBeLessThan(0.12);
  });

  it("is the lamps' warm one on the crown's edge, from where it turns well away", () => {
    const edge = (turn: number): number[] => more(leafAlpha(0), 1, turn).map((v, i) => v - more(leafAlpha(0), 1)[i]!);
    for (const t of [0.3, 0.58]) expect(luma(edge(t))).toBeCloseTo(0, 4);
    expect(luma(edge(0.7))).toBeGreaterThan(0.002);
    expect(luma(edge(0.9))).toBeLessThan(luma(edge(0.96)));
    const [r, g, b] = edge(0.97);
    expect(r!).toBeGreaterThan(g!);
    expect(g!).toBeGreaterThan(b!);
    expect(r!).toBeGreaterThan(0.03);
    expect(r!).toBeLessThan(0.08);
  });

  it("is by day the sun through the leaves turned from it, in their own green, and none of it by night", () => {
    /** A leaf's pixel facing the eye, the sun behind it, across it or on it. */
    const day = (sunDir: readonly number[], night = 0, alpha = leafAlpha(0.5)): number[] =>
      toonPixel({ defines: PROP, with: { vColor: [...GREEN, alpha], baseColor: [1, 1, 1], duskNow: [night, 0, 0, 0], vNormal: [0, 0, 1], sunDir, sunColor: [0.7, 0.7, 0.7], ambientColor: [0.1, 0.1, 0.1], rimStrength: 0 } }).slice(0, 3);
    const through = (sunDir: readonly number[], night = 0): number[] => day(sunDir, night).map((v, i) => v - day(sunDir, night, 1)[i]!);
    const behind = through([0, 0, -1]);
    behind.forEach((v, i) => expect(v).toBeCloseTo(GREEN[i]! * 0.7 * LEAF_LIGHT.through, 5));
    expect(luma(through([0, 0.8, -0.6]))).toBeCloseTo(0.6 * luma(behind), 5);
    for (const sun of [[0, 0, 1], [1, 0, 0]]) expect(luma(through(sun))).toBeCloseTo(0, 6);
    // None in the shade another thing casts on it.
    const shaded = (alpha: number): number[] => toonPixel({ defines: PROP, with: { vColor: [...GREEN, alpha], baseColor: [1, 1, 1], duskNow: [0, 0, 0, 0], vNormal: [0, 0, 1], sunDir: [0, 0, -1], sunColor: [0.7, 0.7, 0.7], ambientColor: [0.1, 0.1, 0.1], rimStrength: 0, shadowParams: [0, 0.001, 1], vShadowPos: [0, 0, 0.9, 1] } }).slice(0, 3);
    expect(luma(shaded(leafAlpha(0.5)))).toBeCloseTo(luma(shaded(1)), 6);
    // Still darker than the leaf the sun is on.
    expect(luma(day([0, 0, -1]))).toBeLessThan(0.8 * luma(day([0, 0, 1])));
    expect(luma(through([0, 0, -1], 1))).toBeCloseTo(luma(through([1, 0, 0], 1)), 6);
  });

  it("keeps to its share outside the crown's bounds, and to alphas no other paint has", () => {
    const [a, b] = LEAF_LIGHT.alpha;
    expect([leafAlpha(-1), leafAlpha(2)]).toEqual([a, b]);
    for (const x of [a - 0.004, b + 0.004]) expect(luma(more(x, 1))).toBeGreaterThan(0.005);
    for (const x of [a - 0.007, b + 0.007, 1, DOOR_MARK]) expect(leaf(x, 1).map((v, i) => v - (x === DOOR_MARK ? leaf(x, 1)[i]! : leaf(1, 1)[i]!)).every((v) => Math.abs(v) < 1e-9)).toBe(true);
    expect(a).toBeGreaterThan(0.75 + 0.01);
    expect(b + 0.005).toBeLessThan(DOOR_MARK - 0.05);
    for (const other of [DRESS_FLAG.solid, DRESS_FLAG.glass, DRESS_FLAG.wet, PERSON_FLAG, DOOR_PANES.mark]) expect(other < a - 0.005 || other > b + 0.005).toBe(true);
  });

  it("is in the dusk's program of the street's things alone", () => {
    const gain = (defines: readonly string[]): number => luma(leaf(leafAlpha(1), 1, 0, defines)) - luma(leaf(1, 1, 0, defines));
    expect(gain(PROP)).toBeGreaterThan(0.03);
    for (const off of ["DUSK", "DRESS_FLAGS"]) expect(gain(PROP.filter((d) => d !== off)), off).toBeCloseTo(0, 9);
  });
});
