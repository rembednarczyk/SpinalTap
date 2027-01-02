import { GARMENT_CATALOG } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Matrix, Quaternion, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { type FigurePart, type FigureShape, figureFacts, figureShape, headAt } from "../src/renderer/character-inspect";
import { CharacterViews } from "../src/renderer/character-views";
import { toonSourceOf } from "../src/renderer/model-library";
import { RendererStats, type RendererStatsDeps } from "../src/renderer/renderer-stats";
import { disposeModelScenes, modelScene, readModelFile } from "./game-models";

/** ADR-0132 E2b: what the character preview reads off a dressed character. */

afterEach(() => {
  disposeModelScenes();
  vi.unstubAllGlobals();
});

const AT = { position: { x: 5, y: 0, z: 2 }, yaw: 0, pitch: 0, speed: 0 };

const dressed = async (kind: "npc" | "enemy" = "npc", sheet?: boolean) => {
  vi.stubGlobal("fetch", (url: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(readModelFile(url).slice().buffer) }));
  const scene = modelScene();
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene, undefined, null, undefined, true, sheet),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => (kind === "npc" ? 1 : null),
    lift: () => 0,
  });
  const stats = new RendererStats({ characters: views } as unknown as RendererStatsDeps);
  views.setCharacterModels({ cast: { mori: { url: "ganger.vrm" } } });
  views.spawn(1, kind === "npc" ? { kind, preset: "ripperdoc", cast: "mori" } : { kind, preset: "ganger", cast: "mori" }, AT);
  const before = stats.wornBy(1);
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  for (let i = 0; i < 20; i++) views.update(1 / 30, false);
  return { views, stats, before, worn: stats.wornBy(1)! };
};

const boxOf = (parts: readonly FigurePart[]) => {
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (const p of parts)
    p.positions.forEach((x, i) => {
      lo[i % 3] = Math.min(lo[i % 3]!, x);
      hi[i % 3] = Math.max(hi[i % 3]!, x);
    });
  return { lo, hi };
};

/** Six times the volume a part closes in, as its triangles face; and how many of them face as their normals do. */
const facingOf = (p: FigurePart) => {
  let [volume, agree] = [0, 0];
  for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => Vector3.FromArray(p.positions, p.indices[i + k]! * 3)) as [Vector3, Vector3, Vector3];
    const face = Vector3.Cross(b.subtract(a), c.subtract(a));
    volume += Vector3.Dot(a, face);
    if (Vector3.Dot(face, Vector3.FromArray(p.normals, p.indices[i]! * 3)) > 0) agree++;
  }
  return { volume, agree: agree / (p.indices.length / 3) };
};

const boneAt = (s: FigureShape, name: string) => s.boneAt[s.boneNames.indexOf(name)]!;

it("counts a jacket still on its way to a character that stands dressed (ADR-0144)", async () => {
  const { views, stats } = await dressed("enemy");
  expect(stats.garmentsLoading).toBe(0);
  views.setAppearance(1, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket.look }, implants: [] });
  expect([stats.modelsLoading, stats.garmentsLoading]).toEqual([0, 1]);
  await vi.waitFor(() => expect(stats.garmentsLoading).toBe(0));
});

describe("a dressed character's geometry", () => {
  it("is read in the file's bind pose and in the one on screen", async () => {
    const { stats, before, worn, views } = await dressed();
    expect(before).toBeNull();
    expect(stats.wornBy(7)).toBeNull();

    const bind = figureShape(worn, "bind");
    const all = boxOf(bind.parts);
    // The T-pose of the file, standing on the floor at the origin, whatever the rig does: 1.76 m high, arms out.
    expect(all.lo[1]).toBeCloseTo(0, 2);
    expect(all.hi[1]).toBeCloseTo(1.757, 2);
    expect(all.hi[0]! - all.lo[0]!).toBeGreaterThan(1.5);
    expect(all.hi[0]! + all.lo[0]!).toBeCloseTo(0, 1);
    expect(boneAt(bind, "chead")[1]).toBeCloseTo(1.545, 2);

    const posed = figureShape(worn, "posed");
    const now = boxOf(posed.parts);
    // Arms down where the character stands.
    expect(now.hi[0]! - now.lo[0]!).toBeLessThan(1);
    expect((now.hi[0]! + now.lo[0]!) / 2).toBeCloseTo(5, 0);
    expect(posed.parts.map((p) => p.positions.length)).toEqual(bind.parts.map((p) => p.positions.length));
    // The head bone is where the head's skin is, and where the camera looks for a face.
    const face = boxOf(posed.parts.filter((p) => p.name.startsWith("Face")));
    const [x, y, z] = headAt(worn)!;
    expect(boneAt(posed, "chead")).toEqual([x, y, z]);
    expect(x).toBeGreaterThan(face.lo[0]!);
    expect(x).toBeLessThan(face.hi[0]!);
    expect(y).toBeGreaterThan(face.lo[1]!);
    expect(y).toBeLessThan(face.hi[1]!);
    expect(z).toBeGreaterThan(1.5);

    // Without the skin under the shoulders of his clothes, 628 triangles (`skin-under.ts`), the 128 of his trousers' belt under the top with the 330 of the skin under it (`cloth-under.ts`), and 701 of his back (`skin-under.ts`).
    // ... and the 1512 of the legs and the hips under his trousers, 60 of them between the thighs (`hideSkinOfLegs`, G-2238).
    const facts = figureFacts(worn);
    expect(facts).toMatchObject({ masculine: true, springs: false, face: ["blink", "a", "i", "u", "e", "o"], meshes: 14, triangles: 11813 });
    views.despawn(1, false);
  });

  it("keeps each part's own vertices, its bones and its front", async () => {
    const { worn, views } = await dressed();
    // In a jump: the arms are off the sides, where the cloth folds under them.
    for (let i = 0; i < 20; i++) {
      views.move(1, { ...AT, air: 3 });
      views.update(1 / 30, false);
    }
    for (const pose of ["bind", "posed"] as const) {
      const shape = figureShape(worn, pose);
      const names = shape.parts.map((p) => p.name);
      expect(new Set(names).size).toBe(names.length);
      const part = (role: string | null, name: string) => shape.parts.find((p) => p.role === role && p.name.startsWith(name))!;
      const [skin, top, shoes] = [part("skin", "Body"), part("torso", "Body"), part(null, "Body")];
      // The primitives share a buffer of the whole body: a shoe's part ends at the ankle.
      const { lo, hi } = boxOf([shoes]);
      expect(hi[1]! - lo[1]!).toBeLessThan(0.3);
      expect(new Set([...shoes.bones].map((b) => shape.boneNames[b]))).toEqual(new Set(["lfoot", "rfoot", "ltoebase", "rtoebase"]));
      expect(Math.max(...shoes.indices)).toBe(shoes.positions.length / 3 - 1);
      for (const p of [skin, top]) {
        const { volume, agree } = facingOf(p);
        expect(volume).toBeGreaterThan(0);
        expect(agree).toBeGreaterThan(0.98);
      }
    }
  });

  it("has the file's own normals in either pose, whatever the shading lights the head by (ADR-0142)", async () => {
    const [now, before] = [(await dressed("npc", true)).worn, (await dressed("npc", false)).worn];
    const face = (w: typeof now) => w.model.meshes.find((m) => m.name.startsWith(`${w.model.prefix}Face`) && toonSourceOf(m)?.source.tone === "face")!;
    expect(face(now).getVerticesData("normal")).not.toEqual(face(before).getVerticesData("normal"));
    for (const pose of ["bind", "posed"] as const) {
      const [a, b] = [figureShape(now, pose), figureShape(before, pose)];
      expect(a.parts.map((p) => p.name)).toEqual(b.parts.map((p) => p.name));
      a.parts.forEach((p, i) => expect(p.normals, `${pose} ${p.name}`).toEqual(b.parts[i]!.normals));
      if (pose === "bind") {
        // As the file has them, in the root's frame: the rig's pose turns nothing.
        const mesh = before.model.meshes.find((m) => m.name === `${before.model.prefix}${b.parts[0]!.name}`)!, first = mesh.getIndices()![0]!, q = before.model.root.rotationQuaternion ?? Quaternion.FromEulerVector(before.model.root.rotation);
        const filed = Vector3.TransformNormal(Vector3.FromArray(mesh.getVerticesData("normal")!, 3 * first), Matrix.Compose(before.model.root.scaling, q, Vector3.Zero())).normalize();
        expect([...b.parts[0]!.normals.slice(0, 3)]).toEqual(filed.asArray().map((v) => expect.closeTo(v, 5)));
      }
      if (pose === "posed") {
        // Turned by the bones, as what is drawn.
        const mesh = before.model.meshes.find((m) => m.name === `${before.model.prefix}${b.parts[0]!.name}`)!, first = mesh.getIndices()![0]!;
        const drawn = Vector3.TransformNormal(Vector3.FromArray(mesh.getNormalsData(true, true)!, 3 * first), mesh.getWorldMatrix()).normalize();
        expect([...b.parts[0]!.normals.slice(0, 3)]).toEqual(drawn.asArray().map((v) => expect.closeTo(v, 5)));
        expect(Math.abs(drawn.x - mesh.getVerticesData("normal")![3 * first]!)).toBeGreaterThan(1e-4);
      }
    }
  });
});

describe("a face held in an expression", () => {
  it("keeps it over the blinks and the speech, and lets go", async () => {
    const face = (await dressed()).worn.model.face!;
    face.hold({ a: 0.6 });
    face.talk(2);
    for (let i = 0; i < 300; i++) face.update(1 / 30);
    expect([face.weight("a"), face.weight("blink"), face.weight("o")]).toEqual([0.6, 0, 0]);
    face.hold(null);
    expect(face.weight("a")).toBe(0);
    face.talk(2);
    let blinks = 0;
    for (let i = 0; i < 300; i++) {
      face.update(1 / 30);
      if (face.weight("blink") > 0) blinks++;
    }
    expect(blinks).toBeGreaterThan(0);
  });
});
