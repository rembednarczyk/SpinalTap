import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bone, Color3, Matrix, type Mesh, MeshBuilder, Scene, Skeleton, TransformNode } from "../src/babylon";
import { outlineModelMeshes } from "../src/npr/outline";
import { PRESETS } from "../src/npr/presets";
import { ToonMaterials } from "../src/npr/toon-material";
import { readFileParts } from "../src/renderer/file-parts";
import { ModelLibrary } from "../src/renderer/model-library";
import { leanBones, leanLight } from "../src/renderer/sheet-crease";
import { readSheets } from "../src/renderer/sheet-file";
import { FLAPS, coatFigure, crouch } from "./coat-figure";
import { readModelFile } from "./game-models";
import { toonPixel } from "./toon-pixel";

/** How the trial coat is drawn (ADR-0132 E3f): its light at the outline, its hull, the light in the crease at the belt, and what its file says of it. */

/** The shading from before the sheet's, where a hull is the coat's alone; the sheet's has one round every figure (`sheet-cast.test.ts`). */
const before = (scene: Scene): ToonMaterials => new ToonMaterials(scene, undefined, null, undefined, true, false);
const lightness = ([r, g, b]: readonly number[]): number => 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;

describe("the light at a coat's outline", () => {
  /** A flap turned edge-on to the eye, in the coat's own brown, with the rim of a preset. */
  const edge = (preset: "importedCoat" | "importedCharacter", strength: number = PRESETS[preset].rimStrength): number[] => {
    const rim = Color3.FromHexString(PRESETS[preset].rim);
    return toonPixel({ defines: [], with: { vNormal: [0.995, 0, 0.1], baseColor: [0.16, 0.125, 0.09], rimColor: rim.asArray(), rimTint: [0, 0, 0, 0], rimStrength: strength, sunDir: [0, 1, 0], fill: PRESETS[preset].fill, windows: 0 } }).slice(0, 3);
  };

  it("is at most two and a half times as light as the cloth and in its brown, where the characters' own filled the flap with grey", () => {
    const cloth = edge("importedCoat", 0);
    const [coat, others] = [edge("importedCoat"), edge("importedCharacter")];
    expect(lightness(coat) / lightness(cloth)).toBeGreaterThan(1.05);
    expect(lightness(coat) / lightness(cloth)).toBeLessThan(2.5);
    expect(lightness(others) / lightness(cloth)).toBeGreaterThan(2.5);
    // Warm as the cloth: more red than green, more green than blue. The others' rim is blue.
    const [r, g, b] = coat.map((v, i) => v - cloth[i]!);
    expect(r).toBeGreaterThan(g!);
    expect(g).toBeGreaterThan(b!);
  });

  it("is the coat's alone: an imported character keeps 0.55 of blue", () => {
    expect(PRESETS.importedCoat).toMatchObject({ rim: "#a58a74", rimStrength: 0.08 });
    expect(PRESETS.importedCharacter).toEqual({ base: "#ffffff", rim: "#9ff6ff", rimStrength: 0.55, outline: true, fill: 0.55 });
  });
});

describe("the light at an apron's outline (ADR-0132 E7)", () => {
  /** The cream of Mori's apron edge-on to the eye, with the rim of a preset, in the shade and in the light. */
  const edge = (preset: "importedApron" | "importedCharacter", sun: readonly number[], strength: number = PRESETS[preset].rimStrength): number[] =>
    toonPixel({ defines: [], with: { vNormal: [0.995, 0, 0.1], baseColor: [0.79, 0.76, 0.66], rimColor: Color3.FromHexString(PRESETS[preset].rim).asArray(), rimTint: [0, 0, 0, 0], rimStrength: strength, sunDir: sun, fill: PRESETS[preset].fill, windows: 0 } }).slice(0, 3);

  it.each([["shade", [0, 1, 0]], ["light", [1, 0, 0]]] as const)("in the %s is a touch lighter than the cloth, under a quarter of what the characters' own adds", (_, sun) => {
    const cloth = edge("importedApron", sun, 0);
    const [apron, others] = [edge("importedApron", sun), edge("importedCharacter", sun)].map((c) => lightness(c) - lightness(cloth)) as [number, number];
    expect(apron).toBeGreaterThan(0.01);
    expect(apron).toBeLessThan(others / 4);
  });

  it("is the coat's, warm and faint", () => {
    expect(PRESETS.importedApron).toEqual(PRESETS.importedCoat);
  });
});

describe("the hull of an imported model", () => {
  it("is 3 mm on a coat always, 6 mm on the rest when the model asks for one", () => {
    const scene = new Scene(new NullEngine());
    const box = (name: string, preset: string, toonOutline?: boolean): Mesh => {
      const m = MeshBuilder.CreateBox(name, {}, scene);
      m.metadata = { toonOutline, toonSource: { preset } };
      return m;
    };
    for (const enabled of [false, true]) {
      const [coat, bare, body, eyes, empty] = [box("coat", "importedCoat"), box("bare", "importedCoat", false), box("body", "importedCharacter"), box("eyes", "importedCharacter", false), box("empty", "importedCoat")];
      vi.spyOn(empty, "getTotalVertices").mockReturnValue(0);
      outlineModelMeshes([coat, bare, body, eyes, empty], enabled);
      expect([coat, bare].map((m) => [m.renderOutline, m.outlineWidth])).toEqual([[true, 0.003], [true, 0.003]]);
      expect(!!body.renderOutline).toBe(enabled);
      if (enabled) expect(body.outlineWidth).toBe(0.006);
      expect([eyes, empty].some((m) => m.renderOutline)).toBe(false);
    }
  });
});

/** Two triangles, the coat's and the trousers', in a binary file whose extras hold `sheets`; `eight`: which of the two has eight bones to a point. */
const file = (sheets: unknown, eight?: 0 | 1): Uint8Array<ArrayBuffer> => {
  const numbers = new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1]).buffer);
  const mesh = (own: boolean) => ({ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, ...(own ? { JOINTS_1: 1 } : {}) }, material: 0 }] });
  const json = JSON.stringify({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: ["Ubranie_40_plaszcz", "Ubranie_20_spodnie"].map((name, i) => ({ mesh: i, name })),
    meshes: [mesh(eight === 0), mesh(eight === 1)],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1] } }],
    buffers: [{ byteLength: numbers.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 36 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] }, { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" }],
    extras: { sheets },
  });
  const text = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4));
  const out = new Uint8Array(28 + text.length + numbers.length);
  const head = new DataView(out.buffer);
  [0x46546c67, 2, out.length, text.length, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true));
  out.set(text, 20);
  head.setUint32(20 + text.length, numbers.length, true);
  head.setUint32(24 + text.length, 0x004e4942, true);
  out.set(numbers, 28 + text.length);
  return out;
};
afterEach(() => void vi.unstubAllGlobals());

describe("which meshes hang (`hungMeshes`)", () => {
  const { loose: _, ...apron } = FLAPS[0];
  const hung = (sheets: unknown, eight?: 0 | 1): unknown[] => [...readFileParts(file(sheets, eight).buffer).hung];
  it("the one of eight bones to a point in a file with an apron; the coat by its own name, even so", () => {
    expect(hung([apron], 1)).toEqual([["Ubranie_20_spodnie", "importedApron"]]);
    expect(hung(FLAPS, 0)).toEqual([["Ubranie_40_plaszcz", "importedCoat"]]);
    expect(hung([apron])).toEqual([]);
    expect(hung([], 0)).toEqual([]);
  });
  it("in Mori's file the apron alone, and the game draws it so", async () => {
    const bytes = readModelFile("ripperdoc.vrm");
    expect([...readFileParts(bytes.slice().buffer as ArrayBuffer).hung]).toEqual([["Ubranie_30_fartuch", "importedApron"]]);
    vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(bytes.slice().buffer) }));
    const scene = new Scene(new NullEngine());
    const model = await new ModelLibrary(scene, before(scene)).instantiate({ url: "ripperdoc.vrm" }, "m");
    const lit = model.meshes.filter((m) => m.getTotalVertices() > 0).map((m) => [m.name, m.material!.name.split(":")[1]]);
    expect(lit.filter(([, preset]) => preset !== "importedCharacter")).toEqual([[expect.stringMatching(/Ubranie_30_fartuch$/), "importedApron"]]);
    // No hull of a coat's.
    expect(model.meshes.some((m) => m.renderOutline)).toBe(false);
  });
});

describe("the file of a figure in a coat", () => {
  it("gives the coat's own mesh the fainter light and the hull, and the trousers neither; an apron gets nothing", async () => {
    const scene = new Scene(new NullEngine());
    const library = new ModelLibrary(scene, before(scene));
    const { loose: _, ...apron } = FLAPS[0];
    const drawn = async (sheets: unknown, name: string): Promise<unknown[]> => {
      vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(file(sheets).buffer) }));
      const model = await library.instantiate({ url: `${name}.vrm` }, name);
      expect(model.sheets.length).toBe((sheets as unknown[]).length);
      // Meshes of one light are drawn as one.
      return model.meshes.filter((m) => m.getTotalVertices() > 0).map((m) => [m.material!.name.split(":")[1], !!m.renderOutline]).sort();
    };
    expect(await drawn(FLAPS, "a")).toEqual([["importedCharacter", false], ["importedCoat", true]]);
    expect(await drawn([apron], "b")).toEqual([["importedCharacter", false]]);
  });

  it("is read with every number of the flaps, and left out when one is missing or is none", () => {
    const loose = FLAPS[1].loose!;
    const read = (over: object): number => readSheets({ extras: { sheets: [{ ...FLAPS[1], loose: { ...loose, ...over } }] } }).length;
    expect(readSheets({ extras: { sheets: FLAPS } })).toEqual(FLAPS);
    expect(read({ calf: undefined, mesh: undefined, over: undefined })).toBe(1);
    for (const key of ["turn", "drag", "air", "across", "soft", "seat"]) for (const wrong of [undefined, "1"]) expect([key, read({ [key]: wrong })]).toEqual([key, 0]);
    for (const wrong of [{ down: [0.6, null] }, { down: undefined }, { calf: "3" }, { mesh: 4 }, { over: { sheet: 0.5, by: 0.01 } }, { over: { sheet: 0 } }]) expect([wrong, read(wrong)]).toEqual([wrong, 0]);
    expect(readSheets({ extras: { sheets: [{ ...FLAPS[1], loose: null }] } })).toEqual([]);
  });
});

describe("the light in the crease at the belt", () => {
  const node = (scene = new Scene(new NullEngine())): TransformNode => {
    const n = new TransformNode("joint", scene);
    n.scaling.set(2, 1.5, 1.2);
    return n;
  };
  /** The angle (rad) by which the light at joint `r` is leaned when the cloth is folded by `angle`. */
  const leaned = (r: number, angle: number): number => {
    const n = node();
    leanLight(n, r, angle);
    return Math.atan((n.getPivotMatrix().m[9]! * n.scaling.y) / n.scaling.z);
  };

  it("gives back 0.85, 0.8 and 0.6 of the fold at the first three joints, none at the last, and 1.1 rad at most either way", () => {
    expect([0, 1, 2, 3].map((r) => leaned(r, 1))).toEqual([0.85, 0.8, 0.6, 0].map((v) => expect.closeTo(v, 6)));
    expect(leaned(0, 1.29)).toBeCloseTo(1.0965, 6);
    expect(leaned(0, 1.3)).toBeCloseTo(1.1, 6);
    expect(leaned(0, -1.3)).toBeCloseTo(-1.1, 6);
  });

  it("stays where the cloth is, however it is gathered, and goes when the fold does", () => {
    const n = node();
    leanLight(n, 0, 0);
    expect(n.isUsingPivotMatrix()).toBe(false);
    leanLight(n, 0, 1);
    const m = n.computeWorldMatrix(true).m;
    // Across and down the cloth as before; what stands square to it leans down the chain, in metres of the drawn size.
    expect([m[0], m[1], m[2], m[4], m[5], m[6]]).toEqual([2, 0, 0, 0, 1.5, 0]);
    expect(m[9]! / m[10]!).toBeCloseTo(Math.tan(0.85), 6);
    leanLight(n, 0, 0);
    expect(n.computeWorldMatrix(true).m[9]).toBeCloseTo(0, 9);
    n.scaling.y = 0;
    leanLight(n, 0, 1);
    expect(Number.isFinite(n.getPivotMatrix().m[9]!)).toBe(true);
  });

  it("reaches the skeleton's bones, once however often a picture asks, and those of the sheet alone", () => {
    const scene = new Scene(new NullEngine());
    const root = new TransformNode("root", scene);
    const skeleton = new Skeleton("s", "s", scene);
    const [joint, other] = [node(scene), node(scene)];
    const bones = [joint, other].map((n) => {
      const bone = new Bone(n.name, skeleton, null, Matrix.Identity());
      bone.linkTransformNode(n);
      return bone;
    });
    skeleton.needInitialSkinMatrix = true; // worked out for each mesh of a picture on its own
    const skinned = [0, 1].map(() => {
      const m = MeshBuilder.CreateBox("skinned", {}, scene);
      m.parent = root;
      m.updatePoseMatrix(Matrix.Identity());
      m.skeleton = skeleton;
      return m;
    });
    leanBones(root, new Set([joint]));
    leanBones(root, new Set([joint])); // a coat's other flap asks for the same skeleton
    expect(skinned.length).toBe(2);
    expect(skeleton.onBeforeComputeObservable.observers.length).toBe(1);
    leanLight(joint, 0, 1);
    leanLight(other, 0, 1);
    const seen = (i: number): number => {
      const m = bones[i]!.getLocalMatrix().m;
      return m[9]! / m[10]!;
    };
    for (let i = 0; i < 3; i++) {
      skeleton.prepare(true);
      expect(seen(0)).toBeCloseTo(Math.tan(0.85), 5);
      expect(seen(1)).toBeCloseTo(0, 9);
    }
  });

  it("is that of the flap's own bones in a crouch", () => {
    const f = coatFigure();
    f.run(1, (t) => crouch(f, Math.min(1, t * 2)));
    f.skeleton.prepare(true);
    const m = f.skeleton.bones[0]!.getLocalMatrix().m;
    const up = Math.hypot(m[4]!, m[5]!, m[6]!);
    // The bone's way out of the cloth and its way down stood square before.
    expect((m[4]! * m[8]! + m[5]! * m[9]! + m[6]! * m[10]!) / up).toBeLessThan(-0.5);
  });
});
