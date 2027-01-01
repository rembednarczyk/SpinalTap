// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { readFileSync } from "node:fs";
import type { EntityId } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AbstractMesh } from "../src/babylon";
import { toonSourceOf } from "../src/renderer/model-library";
import { readGlbJson, readVrmExpressions } from "../src/renderer/vrm-meta";
import { STAND, fingerStage } from "./finger-measure";
import { readModelFile } from "./game-models";

/*
 * What the game reads of the look of a whole figure of the generator (ADR-0132 E6), on Mori's file as it is built: one picture under five materials,
 * the face's expressions, and the shirt alone taking the colour of `dress.top`. How the texels look: `tools/blender/test/whole-figure-colours.test.ts`.
 */
const FILE = (readFileSync as (u: URL) => Uint8Array<ArrayBuffer>)(new URL("./whole-figure.glb", import.meta.url));
/** ADR-0132, the conditions of E6. */
const [MATERIALS, BYTES] = [5, 1.6 * 2 ** 20];

interface Accessor { readonly count: number; readonly sparse?: { readonly count: number; readonly indices: { readonly bufferView: number }; readonly values: { readonly bufferView: number } } }
interface Tree {
  readonly materials: { readonly name: string; readonly pbrMetallicRoughness: { readonly baseColorTexture: { readonly index: number }; readonly baseColorFactor?: readonly number[] } }[];
  readonly images: { readonly mimeType: string; readonly bufferView: number }[];
  readonly bufferViews: { readonly byteOffset: number; readonly byteLength: number }[];
  readonly accessors: Accessor[];
  readonly meshes: { readonly name: string; readonly primitives: { readonly material: number; readonly attributes: Record<string, number>; readonly targets?: { readonly POSITION: number }[] }[] }[];
}
const tree = readGlbJson(FILE.buffer) as unknown as Tree;
const view = new DataView(FILE.buffer);
const BIN = 28 + view.getUint32(12, true);
/** The point of a file's accessor of three floats. */
const pointOf = (bufferView: number, i: number): number[] => [0, 4, 8].map((k) => view.getFloat32(BIN + tree.bufferViews[bufferView]!.byteOffset + i * 12 + k, true));

/** The points of the face's skin an expression moves: where each is and by how much (m). */
const movedBy = (index: number): { at: number[]; by: number[] }[] => {
  const skin = tree.meshes[0]!.primitives[0]!;
  const { sparse } = tree.accessors[skin.targets![index]!.POSITION]!;
  const places = (tree.accessors[skin.attributes.POSITION!] as unknown as { bufferView: number }).bufferView;
  const rows = BIN + tree.bufferViews[sparse!.indices.bufferView]!.byteOffset;
  return Array.from({ length: sparse!.count }, (_, i) => ({ at: pointOf(places, view.getUint16(rows + i * 2, true)), by: pointOf(sparse!.values.bufferView, i) }));
};

describe("the file of a whole figure of the generator (ADR-0132 E6)", () => {
  it("is the one the game has for Mori (E7)", () => {
    expect(readModelFile("ripperdoc.vrm").every((b, i) => b === FILE[i])).toBe(true);
    expect(readModelFile("ripperdoc.vrm").length).toBe(FILE.length);
  });

  it("has one picture under five materials at most, in 1.6 MiB", () => {
    expect(FILE.byteLength).toBeLessThanOrEqual(BYTES);
    expect(tree.materials.length).toBeLessThanOrEqual(MATERIALS);
    expect(tree.images).toHaveLength(1);
    expect(tree.materials.map((m) => m.pbrMetallicRoughness.baseColorTexture.index)).toEqual(tree.materials.map(() => 0));
    // Nothing darkens the picture: no factor of a material, no colour of a point (G-474).
    expect(tree.materials.filter((m) => m.pbrMetallicRoughness.baseColorFactor)).toEqual([]);
    expect(tree.meshes.flatMap((m) => m.primitives).filter((q) => "COLOR_0" in q.attributes)).toEqual([]);
  });

  it("says of every mesh how far it reaches: the face once told 48 mm wrong", () => {
    for (const q of tree.meshes.flatMap((m) => m.primitives)) {
      const a = tree.accessors[q.attributes.POSITION!] as unknown as { bufferView: number; count: number; min: number[]; max: number[] };
      const points = Array.from({ length: a.count }, (_, i) => pointOf(a.bufferView, i));
      for (const c of [0, 1, 2]) {
        const own = points.map((p) => p[c]!);
        expect([a.min[c], a.max[c]]).toEqual([Math.min(...own), Math.max(...own)]);
      }
    }
  });

  it("gives the game the blink and the five vowels, each a movement of its own on the face", () => {
    const found = readVrmExpressions(tree as unknown as Parameters<typeof readVrmExpressions>[0])!;
    expect(Object.keys(found).sort()).toEqual(["a", "blink", "e", "i", "o", "u"]);
    const binds = Object.values(found).map((b) => b!);
    expect(binds.map((b) => b.length)).toEqual(binds.map(() => 1));
    expect(binds.map((b) => [b[0]!.node, b[0]!.weight])).toEqual(binds.map(() => ["Face", 1]));
    expect(new Set(binds.map((b) => b[0]!.index)).size).toBe(6);
  });

  it("moves the lids for the blink and the mouth for a vowel, and neither the brows nor the crown", () => {
    const found = readVrmExpressions(tree as unknown as Parameters<typeof readVrmExpressions>[0])!;
    const most = (rows: { by: number[] }[]): number => Math.max(...rows.map((r) => Math.hypot(...r.by)));
    const blink = movedBy(found.blink![0]!.index).filter((r) => Math.hypot(...r.by) > 1e-4);
    const [low, high] = [Math.min(...blink.map((r) => r.at[1]!)), Math.max(...blink.map((r) => r.at[1]!))];
    expect(most(blink)).toBeGreaterThan(0.005);
    expect(high - low, "the band the blink moves").toBeLessThan(0.03);
    for (const v of ["a", "i", "u", "e", "o"] as const) {
      const rows = movedBy(found[v]![0]!.index).filter((r) => Math.hypot(...r.by) > 1e-4);
      expect(most(rows), v).toBeGreaterThan(0.002);
      expect(Math.max(...rows.map((r) => r.at[1]!)), `${v} stays under the eyes`).toBeLessThan(low);
    }
  });
});

describe("a whole figure of the generator dressed by the manifest", () => {
  const [PLAIN, DYED] = [1 as EntityId, 2 as EntityId];
  const URLS = { url: "whole-figure.glb" };
  const dress = { hair: null, skin: null, top: "#8a2f2f", bottom: null, topFrom: null, bottomFrom: null, accessories: [] };
  const stage = fingerStage(() => 999 as EntityId, { civilian: URLS, ganger: { ...URLS, dress } } as unknown as Parameters<typeof fingerStage>[1]);
  const meshesOf = (id: EntityId): AbstractMesh[] => stage.scene.meshes.filter((m) => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
  const nameOf = (m: AbstractMesh): string => m.name.replace(/^e\d+-m-/, "");

  beforeAll(async () => {
    vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(FILE).buffer) }));
    stage.views.spawn(PLAIN, { kind: "npc", preset: "civilian" }, STAND);
    stage.views.spawn(DYED, { kind: "enemy", preset: "ganger" }, STAND);
    await stage.ready();
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    stage.scene.getEngine().dispose();
  });

  it("says what each of its meshes is: skin, hair, a top, trousers, and the rest that no dress touches", () => {
    expect(Object.fromEntries(meshesOf(PLAIN).map((m) => [nameOf(m), toonSourceOf(m)?.source.part ?? null]))).toEqual({
      Face_primitive0: "skin", Face_primitive1: null, Body_primitive0: "skin", Body_primitive1: "hair",
      Ubranie_10_koszula: "torso", Ubranie_15_buty: null, Ubranie_20_spodnie: "legs", Ubranie_30_fartuch: null,
    });
  });

  it("dyes the shirt alone with `dress.top`: the skin, the trousers, the boots and the apron keep their material", () => {
    const own = new Map(meshesOf(PLAIN).map((m) => [nameOf(m), m.material!.name]));
    const other = meshesOf(DYED).filter((m) => m.material!.name !== own.get(nameOf(m)));
    expect(other.map(nameOf)).toEqual(["Ubranie_10_koszula"]);
    expect(other[0]!.material!.name).toContain("#8a2f2f");
    expect(own.get("Ubranie_10_koszula")).not.toContain("#8a2f2f");
    expect(meshesOf(DYED)).toHaveLength(own.size);
  });
});
