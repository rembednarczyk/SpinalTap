import type { CastKey, ViewDescriptor } from "@seki/core";
import { afterAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Mesh, type ShaderMaterial, Vector3, VertexBuffer } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { SHEET_GLASS_WIDTH, SHEET_HAIR_WIDTH, SHEET_OUTLINE_WIDTH } from "../src/npr/outline";
import { SHEET_TONES, isWorn, sheetPaint } from "../src/npr/sheet-tones";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterModels } from "../src/renderer/character-models";
import { CharacterViews } from "../src/renderer/character-views";
import { type CharacterModelManifest, toonSourceOf } from "../src/renderer/model-library";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/** The game's cast in the sheet shading (ADR-0142 C1 and C2, `?shading=sheet`): what each part of a character's file is drawn as. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const VIEWS = [{ kind: "heroine" }, { kind: "npc", preset: "fixer", cast: "kaito" as CastKey }, { kind: "npc", preset: "ripperdoc", cast: "mori" as CastKey }] as unknown as ViewDescriptor[];

const dressed = async (sheet: boolean): Promise<Mesh[][]> => {
  serveModels();
  const scene = modelScene();
  const characters = new CharacterViews({ scene, materials: new ToonMaterials(scene, undefined, null, undefined, true, sheet), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig, cameraTarget: () => 1, lift: () => 0 });
  characters.setCharacterModels(GAME);
  VIEWS.forEach((v, i) => characters.spawn(i + 1, v as Parameters<CharacterViews["spawn"]>[1], { position: { x: i, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 }));
  await vi.waitFor(() => expect(characters.modelCounts).toEqual({ dressed: VIEWS.length, loading: 0 }), { timeout: 20_000, interval: 5 });
  return VIEWS.map((_, i) => (characters as unknown as { models: CharacterModels }).models.of(characters.rigOf(i + 1)!)!.model.meshes.filter((m: AbstractMesh) => m.getTotalVertices() > 0 && toonSourceOf(m)) as Mesh[]);
};
const definesOf = (m: AbstractMesh): readonly string[] => (m.material as ShaderMaterial).options.defines;
const numbers = (m: AbstractMesh) => m.material as unknown as { _floats: Record<string, number>; _colors3: Record<string, { asArray(): number[] }>; _vectors2: Record<string, { x: number; y: number }> };
/** What is hung on a figure (the apron) is cloth, whatever its material is called. */
const toneOf = (m: AbstractMesh) => (isWorn(toonSourceOf(m)!.preset) ? "cloth" : toonSourceOf(m)!.source.tone!);

describe("the cast in the sheet shading", () => {
  let sheet: Promise<Mesh[][]> | null = null;
  const cast = (): Promise<Mesh[][]> => (sheet ??= dressed(true));
  afterAll(() => {
    disposeModelScenes();
    vi.unstubAllGlobals();
  });

  it("has a tone on each mesh and its shades on the material, the heroine's file those of one painted for today's shading", async () => {
    const all = await cast();
    all.forEach((meshes, who) => {
      for (const m of meshes) {
        expect(definesOf(m)).toContain("SHEET");
        const tone = sheetPaint(toneOf(m), who === 0), u = numbers(m);
        expect([u._colors3.sheetLight, u._colors3.sheetShade, u._colors3.sheetDeep].map((c) => c!.asArray())).toEqual([tone.light, tone.shade, tone.deep].map((c) => [...c]));
        expect([u._floats.sheetEdge, u._floats.sheetFilm, u._vectors2.sheetKind!.x, u._vectors2.sheetKind!.y]).toEqual([tone.edge, who === 0 && toonSourceOf(m)!.source.texture ? 1 : 0, ...tone.kind]);
      }
      expect(meshes.some((m) => toneOf(m) === "face")).toBe(true);
    });
  });

  it("has the line of the head's hair, of its glasses and of the cloth and skin each in its width, and none in the eyes and the mouth", async () => {
    const widths = new Map<string, Set<number>>();
    for (const m of (await cast()).flat()) {
      const tone = toneOf(m), name = toonSourceOf(m)!.source.part === "hair" ? "hair" : tone === "hair" ? "brow" : tone;
      widths.set(name, (widths.get(name) ?? new Set()).add(m.renderOutline ? m.outlineWidth : 0));
    }
    expect([...widths.get("hair")!]).toEqual([SHEET_HAIR_WIDTH]);
    expect([...widths.get("glass")!]).toEqual([SHEET_GLASS_WIDTH]);
    expect([...widths.get("cloth")!]).toEqual([SHEET_OUTLINE_WIDTH]);
    // Skin a file draws two-sided has none of its own, as in today's shading.
    expect([...widths.get("skin")!].sort()).toEqual([0, SHEET_OUTLINE_WIDTH]);
    expect([...widths.get("eye")!, ...widths.get("mouth")!]).toEqual([0, 0]);
  });

  it("has its hair over the skin in depth, brows in their own layer, and the heroine's neck turned to the front but for its nape", async () => {
    const all = await cast();
    for (const m of all.flat()) {
      const { part, tone, layer } = toonSourceOf(m)!.source;
      if (part === "hair") expect(m.material!.zOffsetUnits).toBe(-24);
      else if (layer) expect(m.material!.zOffsetUnits).toBe(-4 * layer);
      else if (tone !== "hair") expect(m.material!.zOffsetUnits).toBe(0);
    }
    const neck = all[0]!.filter((m) => toneOf(m) === "skin").map((m) => ({ at: m.getVerticesData(VertexBuffer.PositionKind)!, n: m.getVerticesData(VertexBuffer.NormalKind)!, used: new Set(m.getIndices()!) }));
    const facing = (on: (z: number) => boolean) => neck.flatMap(({ at, n, used }) => [...used].filter((i) => Math.abs(at[3 * i]!) < 0.06 && at[3 * i + 1]! > 1.3 && at[3 * i + 1]! < 1.38 && on(at[3 * i + 2]!)).map((i) => n[3 * i + 2]!));
    const [front, nape] = [facing((z) => z < 0), facing((z) => z > 0.045)];
    expect(front.length).toBeGreaterThan(20);
    expect(Math.max(...front)).toBeLessThan(-0.9);
    // The nape is seen from behind, and turned to the front it was all shade.
    expect(nape.length).toBeGreaterThan(10);
    expect(Math.min(...nape)).toBeGreaterThan(0);
  });

  it("is lit by an egg for a head: the hair's normals are of one length and turn with its place, and a face has the shade of its fringe", async () => {
    const [, kaito] = await cast();
    const hair = kaito!.filter((m) => toonSourceOf(m)!.source.part === "hair");
    expect(hair.length).toBeGreaterThan(0);
    for (const m of hair) {
      const at = m.getVerticesData(VertexBuffer.PositionKind)!, n = m.getVerticesData(VertexBuffer.NormalKind)!;
      let [x, away] = [0, 0];
      for (const i of m.getIndices()!) if (Math.abs(at[3 * i]!) > 0.03) { x++; if (Math.sign(at[3 * i]!) === Math.sign(n[3 * i]!)) away++; }
      expect(away).toBe(x);
    }
    const face = kaito!.filter((m) => toneOf(m) === "face");
    expect(face.every((m) => definesOf(m).includes("SHEET_MAP"))).toBe(true);
    expect(SHEET_TONES.face.kind).toEqual([1, -1]);
  });
});

describe("the cast in today's shading", () => {
  it("has nothing of the sheet's: no tone on a material, no line of its own", async () => {
    const [, kaito] = await dressed(false);
    // Its hair keeps the file's normals, which the egg's are not, and no texture of a shade is laid.
    const own = kaito!.filter((m) => toonSourceOf(m)!.source.part === "hair").flatMap((m) => { const at = m.getVerticesData(VertexBuffer.PositionKind)!, n = m.getVerticesData(VertexBuffer.NormalKind)!; return [...new Set(m.getIndices()!)].filter((i) => Math.abs(at[3 * i]!) > 0.03 && at[3 * i]! * n[3 * i]! < 0); });
    expect(own.length).toBeGreaterThan(0);
    for (const m of kaito!) expect(toonSourceOf(m)!.source.shade).toBeNull();
    for (const m of kaito!) {
      expect(definesOf(m).filter((d) => d.startsWith("SHEET"))).toEqual([]);
      expect([m.renderOutline ? m.outlineWidth : 0]).not.toEqual([SHEET_HAIR_WIDTH]);
    }
  });
});
