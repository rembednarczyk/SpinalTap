import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { AssetContainer } from "@babylonjs/core/assetContainer";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { describe, expect, it, vi } from "vitest";
import { type Mesh, MeshClass, Scene, VertexBuffer, VertexData } from "../src/babylon";
import { FrameWork } from "../src/renderer/frame-work";
import { ToonMaterials } from "../src/npr/toon-material";
import { convertModelMaterials, headSteps } from "../src/renderer/model-library";
import { filedNormalsOf } from "../src/renderer/filed-mesh";
import { type Surface, bakeShade, drawLips, fringeShades } from "../src/renderer/fringe-shade";
import { flattenSheets, headForm, headNormals, neckNormals, roundHeads } from "../src/renderer/head-form";

/** What the sheet shading lays over a head as its file is read (ADR-0142 C2): an egg's normals, the fringe's shade and the line of the lips. */

const sizes = (n: ArrayLike<number>): number[] => Array.from({ length: n.length / 3 }, (_, i) => Math.hypot(n[3 * i]!, n[3 * i + 1]!, n[3 * i + 2]!));

describe("the egg of a head", () => {
  const face = { at: [-0.08, 1.5, 0, 0.08, 1.5, 0, 0, 1.3, 0.1, 9, 9, 9], faces: [0, 1, 2] };
  it("is as wide and tall as the face, 12 cm deep from its front, whatever of the mesh no face uses", () => {
    const { at, half } = headForm([face], 1);
    expect([...at, ...half].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0, 1.4, -0.02, 0.08, 0.1, 0.12]);
    expect(headForm([face], -1).at[2]).toBeCloseTo(0.12, 9);
  });
  it("is no wider than 20 cm and no taller than 25, from the top", () => {
    const { at, half } = headForm([{ at: [-0.3, 1.6, 0, 0.3, 1.6, 0, 0, 0.9, 0], faces: [0, 1, 2] }], 1);
    expect([half[0], half[1], at[1]]).toEqual([0.1, 0.125, 1.6 - 0.125]);
  });

  const form = { at: [0, 0, 0], half: [0.1, 0.1, 0.1] } as const;
  const one = (p: readonly number[], part: "face" | "hair") => Array.from(headNormals(p, [0, 0, 1], form, part));
  it("turns a face as it does down to the chin, where the neck's own normals come back", () => {
    expect(one([0.1, 0, 0], "face").map((v) => Math.round(v * 1e6) / 1e6)).toEqual([1, 0, 0]);
    // 0.095 under the middle all of it, 0.112 none.
    expect(one([0.03, -0.094, 0], "face")[2]).toBe(0);
    expect(one([0.03, -0.1, 0], "face")[2]).toBeGreaterThan(0.1);
    expect(one([0.03, -0.11, 0], "face")[2]).toBeLessThan(1);
    expect(one([0.03, -0.113, 0], "face")).toEqual([0, 0, 1]);
  });
  it("turns hair round the head's axis under its middle, and every normal keeps its length", () => {
    expect(one([0.1, -0.3, 0], "hair")).toEqual([1, 0, 0]);
    expect(one([0, 0.1, 0], "hair")).toEqual([0, 1, 0]);
    expect(sizes(headNormals([0.05, 0.05, 0.02, 0.03, -0.1, 0], [0, 0, 1, 0, 0, 1], form, "face")).every((l) => Math.abs(l - 1) < 1e-6)).toBe(true);
  });
  it("makes the normals of a loose strip a hundredth as long and leaves a closed body its own", () => {
    const box = { at: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], faces: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3] };
    const at = [...box.at, 5, 0, 0, 6, 0, 0, 5, 1, 0, 6, 1, 0], own = Array.from({ length: 24 }, (_, i) => (i % 3 === 2 ? 1 : 0));
    const n = sizes(flattenSheets(at, [...box.faces, 4, 5, 6, 5, 7, 6], own, own));
    expect(n.slice(0, 4)).toEqual([1, 1, 1, 1]);
    for (const l of n.slice(4)) expect(l).toBeCloseTo(0.01, 6);
  });
  it("knows a round sheet by its rim: each side by both its ends, though the numbers of others add up to the same", () => {
    // A lens of six triangles round its middle: the side from 1 to 2 and the spoke to 3 are two sides.
    const rim = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3), 0]), own = Array.from({ length: 21 }, (_, i) => (i % 3 === 2 ? 1 : 0));
    const n = sizes(flattenSheets([0, 0, 0, ...rim.flat()], rim.flatMap((_, i) => [0, i + 1, ((i + 1) % 6) + 1]), own, own));
    for (const l of n) expect(l).toBeCloseTo(0.01, 6);
  });
});

describe("the neck of a head in the body's own skin", () => {
  it("is turned to the front from 10 cm under the head's lowest point to 11 over it, 13 cm to a side", () => {
    const one = (x: number, y: number, ahead = -1) => Array.from(neckNormals([x, y, 0], [0], [1, 0, 0], 1.35, ahead));
    for (const [x, y] of [[0.12, 1.26], [-0.12, 1.45]] as const) expect(one(x, y)[2]).toBeCloseTo(-1 / Math.hypot(1, 0.3), 6);
    expect(one(0, 1.3, 1)[2]).toBeGreaterThan(0.9);
    for (const [x, y] of [[0, 1.24], [0, 1.47], [0.14, 1.35], [-0.14, 1.35]] as const) expect(one(x, y)).toEqual([1, 0, 0]);
  });
  it("is so on its front half alone: the nape has its own normals again 2 cm behind its middle, and what no face uses counts for nothing", () => {
    const z = [-0.08, 0, 0.01, 0.019, 0.021, 0.08, 5];
    const n = neckNormals(z.flatMap((v) => [0, 1.35, v]), [0, 1, 2, 3, 4, 5], z.flatMap(() => [1, 0, 0]), 1.35, -1);
    const ahead = z.map((_, i) => -n[3 * i + 2]!);
    expect([ahead[0], ahead[1]]).toEqual([expect.closeTo(1 / Math.hypot(1, 0.3), 6), expect.closeTo(1 / Math.hypot(1, 0.3), 6)]);
    expect(ahead[2]).toBeGreaterThan(0.5);
    expect(ahead[2]).toBeLessThan(0.9);
    expect(ahead[3]).toBeGreaterThan(0.01);
    expect(ahead.slice(4).map(Math.abs)).toEqual([0, 0, 0]);
  });
});

/** A square of `half` metres about (x, y) at `z`, its texture over it. */
const square = (half: number, z: number, x = 0, y = 0): Surface => ({ at: [x - half, y - half, z, x + half, y - half, z, x + half, y + half, z, x - half, y + half, z], uv: [0, 0, 1, 0, 1, 1, 0, 1], faces: [0, 1, 2, 0, 2, 3] });
const SIZE = 64;
/** The map's value at a place of a square of 5 cm. */
const at = (map: Uint8Array, x: number, y: number): number => map[Math.floor(((y + 0.05) / 0.1) * SIZE) * SIZE + Math.floor(((x + 0.05) / 0.1) * SIZE)]!;

describe("the shade of a fringe", () => {
  // A lock a centimetre in front of the face: the light comes down by 0.9 for each metre, so its shade is 9 mm lower.
  const map = bakeShade(square(0.05, 0), [square(0.01, 0.01)], 1, 0.9, SIZE);
  it("lies lower than what casts it by the light's slope, 20 of 255, and the rest is neutral", () => {
    expect([at(map, 0, -0.009), at(map, 0.04, 0), at(map, 0, 0.007)]).toEqual([20, 128, 128]);
    expect(at(map, 0, -0.016)).toBe(20);
    expect(at(map, 0, -0.023)).toBe(128);
  });
  it("is none of a caster's own root, under 2 mm off, nor of what is behind, nor under the height it goes down to", () => {
    const over = (z: number, from?: number) => at(bakeShade(square(0.05, 0), [square(0.02, z)], 1, 0.9, SIZE, from), 0, -0.005);
    expect([over(0.0003), over(0.004), over(-0.01), over(0.01, 0.01)]).toEqual([128, 20, 128, 128]);
    expect(at(bakeShade(square(0.05, 0), [square(0.02, -0.01)], -1, 0.9, SIZE), 0, -0.005)).toBe(20);
    expect(new Set(bakeShade({ ...square(0.05, 0), uv: null }, [square(0.02, 0.01)], 1, 0.9, SIZE))).toEqual(new Set([128]));
  });
});

describe("the line of the lips", () => {
  it("is drawn 1.1 mm either side of where the mouth begins, and nowhere else", () => {
    const out = new Uint8Array(256 * 256).fill(128);
    // The face's lower side is the mouth's upper one.
    drawLips(square(0.01, 0), { at: [-0.01, -0.01, 0, 0.01, -0.01, 0, 0, -0.02, 0], faces: [0, 1, 2] }, 256, out);
    const row = (mm: number) => out[Math.floor((mm / 20) * 256) * 256 + 128];
    expect([row(0.2), row(1), row(1.3), row(10)]).toEqual([0, 0, 128, 128]);
  });
  it("is none on a face with no mouth", () => {
    const out = new Uint8Array(64 * 64).fill(128);
    drawLips(square(0.01, 0), { at: [5, 5, 5, 6, 5, 5, 5, 6, 5], faces: [0, 1, 2] }, 64, out);
    expect(new Set(out)).toEqual(new Set([128]));
  });
});

describe("a file's heads", () => {
  /** A file of squares facing the front, `y` high and `z` ahead, `wide` each way from their middle. */
  const fileOf = (parts: readonly { readonly name: string; readonly material: string; readonly y: number; readonly z: number; readonly wide: number }[]) => {
    const scene = new Scene(new NullEngine()), container = new AssetContainer(scene), made = new Map<string, PBRMaterial>();
    for (const { name, material, y, z, wide } of parts) {
      const m = new MeshClass(name, scene), data = new VertexData();
      const s = square(wide, z);
      data.positions = Array.from(s.at, (v, i) => (i % 3 === 1 ? v + y : v));
      data.normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
      data.uvs = Array.from(s.uv!);
      data.indices = Array.from(s.faces);
      data.applyToMesh(m);
      m.material = made.get(material) ?? made.set(material, new PBRMaterial(material, scene)).get(material)!;
      container.meshes.push(m);
    }
    return container;
  };
  const MOUTH = "F00_000_00_FaceMouth_00_FACE";
  const bytes = (t: unknown) => (t as { getInternalTexture(): { _bufferView: Uint8Array } }).getInternalTexture()._bufferView;
  const [FACE, BODY, HAIR] = ["F00_000_00_Face_00_SKIN", "F00_001_01_Body_00_SKIN", "F00_000_Hair_00_HAIR_01"];
  const head = [{ name: "face", material: FACE, y: 1.5, z: 0.05, wide: 0.05 }, { name: "ears", material: FACE, y: 1.5, z: 0.04, wide: 0.06 }, { name: "hair", material: HAIR, y: 1.52, z: -0.05, wide: 0.05 }, { name: "lock", material: HAIR, y: 1.53, z: 0.06, wide: 0.02 }];

  it("have one map for all the parts of a material, the first part's, and none where nothing is shaded", () => {
    const container = fileOf([...head, { name: "neck", material: BODY, y: 1.42, z: 0.03, wide: 0.04 }, { name: "hands", material: BODY, y: 1, z: 0, wide: 0.04 }, { name: "feet", material: "F00_001_01_Feet_00_SKIN", y: 0.2, z: 0, wide: 0.04 }]);
    const shades = fringeShades(container), of = (name: string) => shades.get(container.meshes.find((m) => m.name === name)!);
    expect(of("face")).toBeDefined();
    expect(of("ears")).toBe(of("face"));
    expect(of("neck")).toBeDefined();
    expect(of("hands")).toBe(of("neck"));
    expect(of("feet")).toBeUndefined();
    expect(new Set(shades.values()).size).toBe(2);
  });

  it("are worked out over the frames in play, and come out byte for byte as at once", async () => {
    const parts = [...head, { name: "neck", material: BODY, y: 1.42, z: 0.03, wide: 0.04 }, { name: "mouth", material: MOUTH, y: 1.4, z: 0.05, wide: 0.05 }];
    const [whole, sliced] = [fileOf(parts), fileOf(parts)], work = new FrameWork();
    const shades = fringeShades(whole);
    roundHeads(whole);
    work.run(0);
    let ready = false;
    const coming = work.do(headSteps(sliced)).then((s) => ((ready = true), s));
    let frames = 0;
    for (; !ready && frames < 1000; frames++) {
      work.run(0);
      await Promise.resolve();
      await Promise.resolve();
    }
    // A step a frame: each square's two triangles, its corners and each map are steps of their own.
    expect(frames).toBeGreaterThan(20);
    const over = await coming;
    expect(over.size).toBe(shades.size);
    whole.meshes.forEach((m, i) => {
      const n = sliced.meshes[i]!;
      expect(n.getVerticesData(VertexBuffer.NormalKind)).toEqual(m.getVerticesData(VertexBuffer.NormalKind));
      expect(over.has(n)).toBe(shades.has(m));
      if (shades.has(m)) expect(bytes(over.get(n)).every((v, o) => v === bytes(shades.get(m))[o])).toBe(true);
    });
  });

  it("keep their own normals in the shading from before", () => {
    const normalsIn = (sheet: boolean) => {
      const container = fileOf(head), face = container.meshes[0]!;
      convertModelMaterials(container, new ToonMaterials(container.scene, undefined, null, undefined, true, sheet), "importedCharacter");
      return Array.from(face.getVerticesData(VertexBuffer.NormalKind)!);
    };
    const own = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
    expect(normalsIn(false)).toEqual(own);
    expect(normalsIn(true)).not.toEqual(own);
  });

  it("leave the file's own where they are: its other parts draw from that buffer, and whoever asks for the file's has them, rounded once or twice", () => {
    const container = fileOf(head), [face, ears] = container.meshes as [Mesh, Mesh], shared = face.getVertexBuffer(VertexBuffer.NormalKind)!;
    ears.setVerticesBuffer(shared, false);
    const gone = vi.spyOn(shared, "dispose");
    roundHeads(container);
    roundHeads(container);
    expect(gone).not.toHaveBeenCalled();
    for (const m of [face, ears]) {
      expect(Array.from(m.getVerticesData(VertexBuffer.NormalKind)!)).not.toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
      expect(Array.from(filedNormalsOf(m)!)).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    }
  });

  it("have the lips' line in the face's map where a mouth begins, and none without one", () => {
    const drawn = (parts: typeof head) => {
      const container = fileOf(parts);
      return bytes(fringeShades(container).get(container.meshes[0]!)).includes(0);
    };
    // The mouth's upper side is the face's lower one.
    expect([drawn(head), drawn([...head, { name: "mouth", material: MOUTH, y: 1.4, z: 0.05, wide: 0.05 }])]).toEqual([false, true]);
  });

  it("take the egg's normals part by part: the same over the same corners, its own over others", () => {
    const container = fileOf([...head, { ...head[3]!, name: "lock again" }, { ...head[3]!, name: "far lock", y: 1.45 }]);
    const own = container.meshes.find((m) => m.name === "lock again")!;
    (own as Mesh).setVerticesBuffer(container.meshes[3]!.getVertexBuffer(VertexBuffer.PositionKind)!, false);
    roundHeads(container);
    const normals = (name: string) => Array.from(container.meshes.find((m) => m.name === name)!.getVerticesData(VertexBuffer.NormalKind)!);
    expect(normals("lock again")).toEqual(normals("lock"));
    // Worked out once: a hairstyle of fifty parts took half a second.
    const buffer = (name: string) => container.meshes.find((m) => m.name === name)!.getVertexBuffer(VertexBuffer.NormalKind)!.getData();
    expect(buffer("lock again")).toBe(buffer("lock"));
    const [face, ears] = ["face", "ears"].map((name) => container.meshes.find((m) => m.name === name)!).map((m) => ({ at: m.getVerticesData(VertexBuffer.PositionKind)!, faces: m.getIndices()! }));
    expect(normals("face")).toEqual(Array.from(headNormals(face!.at, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], headForm([face!, ears!], 1), "face")));
    expect(normals("far lock")).not.toEqual(normals("lock"));
    // The lock is a fifth of a face wide, so its sides turn apart by less than the hair's behind it.
    expect(normals("lock")[0]!).toBeLessThan(0);
    expect(normals("hair")[0]!).toBeLessThan(normals("lock")[0]!);
    expect(normals("face")).not.toEqual(normals("lock"));
  });
});
