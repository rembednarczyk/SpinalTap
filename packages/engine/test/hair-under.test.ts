import type { AppearanceDescriptor, GarmentMeshId } from "@seki/core";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, Matrix, type Mesh, MeshClass, Quaternion, type Scene, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { OUTLINE_WIDTH } from "../src/npr/outline";
import { ToonMaterials } from "../src/npr/toon-material";
import { buildHeroine } from "../src/renderer/characters";
import { ADD_ONS } from "../src/renderer/garment-addons";
import { GarmentAssets } from "../src/renderer/garment-assets";
import { GarmentDresser } from "../src/renderer/garment-dress";
import { drawnMeshes } from "../src/renderer/hair-under";
import { fitHat } from "../src/renderer/hat-shell";
import { Loadouts } from "../src/renderer/loadout";
import { IMPORTED_OUTLINE_WIDTH } from "../src/npr/outline";
import { type CharacterModelManifest, type CharacterModelSpec, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { HumanoidRetarget } from "../src/renderer/model-rig";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest & { cast: Record<string, CharacterModelSpec>; pools: Record<string, CharacterModelSpec[]> };
/** Seki, Kaito and the longest hair of the game's files. */
const HAIR = { seki: GAME.heroine!, kaito: GAME.cast.kaito!, civilian: GAME.civilian! };

const wearing = (mesh?: GarmentMeshId, active: "melee" | "secondary" = "melee"): AppearanceDescriptor => ({
  weapons: { primary: null, secondary: "pistol", melee: null, active },
  garments: mesh ? { head: { attachments: [{ point: "head", mesh }] } } : {},
  implants: [],
});

/** A character of a game's file, dressed by the game's own loadouts. */
const figure = async (spec: CharacterModelSpec, scene: Scene = modelScene()) => {
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => undefined);
  const rig = buildHeroine(scene, materials, "hero");
  const model = await library.instantiate({ preset: "importedCharacter", ...spec }, "m");
  loadouts.set(rig, wearing(), "hero");
  loadouts.setModel(rig, { retarget: HumanoidRetarget.create(rig, model.root, model.prefix)!, meshes: model.meshes });
  const hair = (): AbstractMesh[] => scene.meshes.filter((m) => toonSourceOf(m)?.source.part === "hair" && m.getTotalVertices() > 0 && m.isEnabled());
  const helmet = (): AbstractMesh => scene.getMeshByName("hero-helmet")!;
  return { scene, loadouts, rig, model, hair, helmet };
};

/** World positions of the vertices a mesh draws, as the bones hold them now. */
const drawn = (m: AbstractMesh): Vector3[] => {
  for (let n: TransformNode | null = m, up: TransformNode[] = []; ; n = n.parent as TransformNode | null) {
    if (n) up.unshift(n);
    else {
      for (const u of up) u.computeWorldMatrix(true);
      break;
    }
  }
  m.skeleton?.prepare(true);
  const at = m.getPositionData(true, false)!;
  const world = m.getWorldMatrix();
  return [...new Set(m.getIndices()!)].map((v) => Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), world));
};

type Tri = readonly [Vector3, Vector3, Vector3];

const triangles = (m: AbstractMesh): Tri[] => {
  const at = m.getVerticesData(VertexBuffer.PositionKind)!;
  const p = (v: number) => new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!);
  const idx = m.getIndices()!;
  return Array.from({ length: idx.length / 3 }, (_, t): Tri => [p(idx[t * 3]!), p(idx[t * 3 + 1]!), p(idx[t * 3 + 2]!)]);
};

/** The points of the helmet's rim in its own space, read off the drawn shell itself: its open edge. */
const rimOf = (helmet: AbstractMesh): Vector3[] => {
  const key = (p: Vector3) => p.asArray().map((x) => Math.round(x * 1e5)).join();
  const edges = new Map<string, { n: number; at: Vector3 }>();
  for (const tri of triangles(helmet))
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3]!;
      if (key(a) === key(b)) return;
      const e = [key(a), key(b)].sort().join("|");
      edges.set(e, { n: (edges.get(e)?.n ?? 0) + 1, at: a });
    });
  // The shell has two faces, so an edge inside it is drawn four times and its open edge twice.
  const rim = [...edges.values()].filter((e) => e.n === 2).map((e) => e.at);
  expect(rim.length).toBeGreaterThan(20);
  return rim;
};

/** Height in metres over the plane of the helmet's rim. */
const overRim = (helmet: AbstractMesh): ((world: Vector3) => number) => {
  const world = helmet.computeWorldMatrix(true);
  const rim = rimOf(helmet).map((p) => Vector3.TransformCoordinates(p, world));
  const [a, b, c] = [0, 1, 2].map((k) => rim[Math.floor((k * rim.length) / 3)]!) as [Vector3, Vector3, Vector3];
  const up = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
  if (up.y < 0) up.scaleInPlace(-1);
  for (const p of rim) expect(Math.abs(Vector3.Dot(p.subtract(a), up))).toBeLessThan(1e-4);
  return (p) => Vector3.Dot(p.subtract(a), up);
};

/** How far under the shell a point of the helmet's own space lies, along the line from the shell's middle; null past its rim. */
const depth = (shell: readonly { readonly tri: Tri; readonly towards: Vector3 }[], q: Vector3): number | null => {
  const r = q.length();
  const d = q.scale(1 / r);
  for (const { tri: [a, b, c], towards } of shell) {
    if (Vector3.Dot(towards, d) < 0.9) continue;
    const [e, f] = [b.subtract(a), c.subtract(a)];
    const h = Vector3.Cross(d, f);
    const det = Vector3.Dot(e, h);
    if (Math.abs(det) < 1e-12) continue;
    const s = a.scale(-1);
    const u = Vector3.Dot(s, h) / det;
    const w = Vector3.Cross(s, e);
    const v = Vector3.Dot(d, w) / det;
    const t = Vector3.Dot(f, w) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 && t > 0) return t - r;
  }
  return null;
};

const count = (scene: Scene) => ({ meshes: scene.meshes.length, geometries: scene.geometries.length, materials: scene.materials.length, skeletons: scene.skeletons.length });

describe("hair under a helmet (G-2015)", () => {
  beforeAll(serveModels);
  afterEach(disposeModelScenes);

  it.each(Object.entries(HAIR))("draws no hair of %s over the rim and all of it below", async (_, spec) => {
    const { loadouts, rig, hair, helmet } = await figure(spec);
    const whole = hair().flatMap(drawn);
    loadouts.set(rig, wearing("helmet"), "hero");
    const over = overRim(helmet());
    expect(Math.max(...whole.map(over))).toBeGreaterThan(0.05);
    const cut = hair().flatMap(drawn);
    const top = Math.max(...cut.map(over));
    // Cut a millimetre up inside the shell: no strip over the rim, and no gap of bare skin under it.
    expect(top).toBeLessThan(0.002);
    expect(top).toBeGreaterThan(0.0008);
    const key = (p: Vector3) => p.asArray().map((x) => Math.round(x * 1e4)).join();
    const left = new Set(cut.map(key));
    expect(whole.filter((p) => over(p) < 0 && !left.has(key(p)))).toEqual([]);
  });

  it("gives the same hair back once the helmet, the model or the character goes", async () => {
    const { scene, loadouts, rig, model, hair } = await figure(HAIR.seki);
    const whole = hair();
    const bare = count(scene);
    const shown = () => model.meshes.filter((m) => whole.includes(m) && m.isEnabled(false));
    const helmetOn = () => {
      loadouts.set(rig, wearing("helmet"), "hero");
      expect(shown()).toEqual([]);
      const cut = hair();
      expect(cut.length).toBeGreaterThan(0);
      for (const m of cut) expect(whole.map((w) => w.material)).toContain(m.material);
      return cut;
    };
    // The shell's own preset material is kept for the next helmet, so the first one is counted in.
    helmetOn();
    loadouts.set(rig, wearing(), "hero");
    const after = { ...bare, materials: count(scene).materials };
    expect(after.materials - bare.materials).toBeLessThanOrEqual(1);
    expect(hair()).toEqual(whole);
    expect(count(scene)).toEqual(after);

    let cut = helmetOn();
    loadouts.setModel(rig, null);
    expect(cut.every((m) => m.isDisposed())).toBe(true);
    expect(hair()).toEqual(whole);

    loadouts.setModel(rig, { retarget: HumanoidRetarget.create(rig, model.root, model.prefix)!, meshes: model.meshes });
    cut = hair();
    expect(cut.some((m) => whole.includes(m))).toBe(false);
    loadouts.dispose(rig);
    expect(cut.every((m) => m.isDisposed())).toBe(true);
    expect(hair()).toEqual(whole);
    expect(count(scene).materials).toBe(after.materials);
    expect(count(scene).skeletons).toBe(after.skeletons);
    expect(whole.every((m) => m.material !== null && scene.materials.includes(m.material))).toBe(true);
    model.dispose();
  });

  it("gives the hair back when the dresser alone drops the model or the character", async () => {
    const { scene, rig, model, hair } = await figure(HAIR.seki);
    const whole = hair();
    const materials = new ToonMaterials(scene);
    const dresser = new GarmentDresser(scene, materials, () => undefined, new GarmentAssets(scene, materials), () => null);
    const head = HumanoidRetarget.create(rig, model.root, model.prefix)!.anchor("head", "hero-head")!;
    for (const off of [() => dresser.dropModel(rig), () => dresser.dispose(rig)]) {
      dresser.dress(rig, "hero", wearing("helmet"), { meshes: model.meshes, anchors: { head }, fit: 1 });
      const cut = hair();
      expect(cut.some((m) => whole.includes(m))).toBe(false);
      off();
      expect(cut.every((m) => m.isDisposed())).toBe(true);
      expect(hair()).toEqual(whole);
    }
  });

  it("keeps the cut while the look changes around the same helmet", async () => {
    const { scene, loadouts, rig, hair } = await figure(HAIR.seki);
    loadouts.set(rig, wearing("helmet"), "hero");
    const [cut, before] = [hair(), count(scene)];
    // Every change of the weapon in hand sets the whole look again.
    loadouts.set(rig, wearing("helmet", "secondary"), "hero");
    loadouts.set(rig, wearing("helmet"), "hero");
    expect(hair()).toEqual(cut);
    expect(count(scene)).toEqual(before);
  });

  it("cuts the same hair whatever the head and the strands do when it goes on", async () => {
    const [still, moving] = [await figure(HAIR.civilian), await figure(HAIR.civilian)];
    let strands = 0;
    for (const n of moving.model.root.getDescendants(false) as TransformNode[]) {
      if (!/HairJoint|J_Bip_C_(Head|Neck)$/.test(n.name)) continue;
      strands++;
      n.rotationQuaternion = (n.rotationQuaternion ?? Quaternion.Identity()).multiply(Quaternion.RotationYawPitchRoll(0.3, 0.5, 0.2));
    }
    expect(strands).toBeGreaterThan(10);
    const cutOf = (f: typeof still) => {
      f.loadouts.set(f.rig, wearing("helmet"), "hero");
      return f.hair().map((m) => ({ indices: m.getIndices()!, at: m.getVerticesData(VertexBuffer.PositionKind)! }));
    };
    const [a, b] = [cutOf(still), cutOf(moving)];
    expect(b.map((m) => m.indices.length)).toEqual(a.map((m) => m.indices.length));
    b.forEach((m, k) => {
      let far = 0;
      for (let i = 0; i < m.at.length; i++) far = Math.max(far, Math.abs(m.at[i]! - a[k]!.at[i]!));
      expect(far).toBeLessThan(1e-4);
    });
  });

  it("cuts a file's hair once for every figure of it and every time the helmet goes on", async () => {
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    const library = new ModelLibrary(scene, materials);
    const cuts: unknown[][][] = [];
    for (const scale of [1.03, 0.93, 0.93]) {
      const rig = buildHeroine(scene, materials, "hero");
      const model = await library.instantiate({ preset: "importedCharacter", ...HAIR.kaito, scale }, `m${cuts.length}`);
      const dresser = new GarmentDresser(scene, materials, () => undefined, new GarmentAssets(scene, materials), () => null);
      const reads = vi.spyOn(MeshClass.prototype, "getVerticesData");
      dresser.dress(rig, "hero", wearing("helmet"), { meshes: model.meshes, anchors: { head: HumanoidRetarget.create(rig, model.root, model.prefix)!.anchor("head", "h")! }, fit: 1 });
      const hairReads = reads.mock.contexts.filter((m) => toonSourceOf(m as Mesh)?.source.part === "hair").length;
      reads.mockRestore();
      expect(hairReads > 0).toBe(cuts.length === 0);
      const cut = drawnMeshes(model.meshes).filter((m) => !model.meshes.includes(m));
      expect(cut.length).toBeGreaterThan(0);
      cuts.push(cut.map((m) => [m.getIndices(), m.getVertexBuffer(VertexBuffer.PositionKind)!.getData()]));
    }
    for (const cut of cuts) cut.forEach((of, i) => of.forEach((data, k) => expect(data).toBe(cuts[0]![i]![k])));
  });

  // One of each file, a case each: the scene of one model goes before the next is loaded.
  const files = [GAME.heroine!, ...Object.values(GAME.cast), ...Object.values(GAME.pools).flat()].filter((s, i, all) => all.findIndex((o) => o.url === s.url) === i);

  it.each(files.map((spec) => [spec.url, spec] as const))("holds the skull of %s", async (url, spec) => {
    const { loadouts, rig, model, hair, helmet } = await figure(spec);
    loadouts.set(rig, wearing("helmet"), "hero");
    const over = overRim(helmet());
    const toShell = Matrix.Invert(helmet().computeWorldMatrix(true));
    const shell = triangles(helmet()).map((tri) => ({ tri, towards: tri[0].add(tri[1]).add(tri[2]).normalize() }));
    const skin = model.meshes.filter((m) => ["skin", "brow"].includes(toonSourceOf(m)?.source.part ?? "") && m.getTotalVertices() > 0).flatMap(drawn);
    const under = skin.filter((p) => over(p) > 0).flatMap((p) => depth(shell, Vector3.TransformCoordinates(p, toShell)) ?? []);
    expect(under.length).toBeGreaterThan(100);
    // Millimetres. What stands out of the shell by less than its ink line is drawn black.
    const closest = Math.min(...under) * helmet().scaling.x * 1000;
    expect(closest).toBeGreaterThan(1);
    if (url === GAME.heroine!.url) expect(closest).toBeLessThan(4);
    // No gap behind the head either (G-2029): 49 mm of it on Kaito with the helmet sized by the figure's height.
    const drawnHair = hair().flatMap(drawn);
    const behind = [...skin, ...drawnHair].filter((p) => Math.abs(over(p)) < 0.012).map((p) => Vector3.TransformCoordinates(p, toShell)).filter((p) => Math.abs(p.x) < 0.025);
    const gap = (Math.min(...behind.map((p) => p.z)) - Math.min(...rimOf(helmet()).map((p) => p.z))) * helmet().scaling.x * 1000;
    expect(gap).toBeLessThan(18);
  });

  it("sizes the helmet by the head and measures a file's head once (G-2029)", async () => {
    const shell = ADD_ONS.helmet.hat!;
    const dressed = async (spec: CharacterModelSpec) => {
      const { scene, rig, model } = await figure(spec);
      return { scene, model, anchor: HumanoidRetarget.create(rig, model.root, model.prefix)!.anchor("head", "hero-head")! };
    };
    const [seki, kaito, long] = [await dressed(HAIR.seki), await dressed(HAIR.kaito), await dressed(HAIR.civilian)];
    const fit = (f: typeof seki) => fitHat(f.anchor, shell, f.model.meshes, 9);
    // Seki's helmet stays: the size it had by her height and the back within 4 mm, held by the hair beside its middle.
    expect(fit(seki).size).toBeCloseTo(0.902, 2);
    expect(fit(seki).back).toBeGreaterThan(0.97);
    expect(fit(seki).back).toBeLessThan(1);
    // A head taller, with a skull of the same size and short hair at the nape.
    expect(fit(kaito).size).toBeCloseTo(0.904, 2);
    expect(fit(kaito).back).toBeLessThan(0.8);
    // Hair down the back fills the helmet's own depth, and draws it no deeper.
    expect(fit(long).back).toBe(1);
    expect(fitHat(seki.anchor, shell, [], 9)).toMatchObject({ size: 9, back: 1 });

    // Another figure of the same file, a child's scale: no vertex is read again.
    const library = new ModelLibrary(seki.scene, new ToonMaterials(seki.scene));
    const both = await Promise.all([1, 0.74].map((scale) => library.instantiate({ preset: "importedCharacter", ...HAIR.kaito, scale }, `k${scale}`)));
    const [grown, child] = both.map((model, i) => ({ scene: seki.scene, model, anchor: HumanoidRetarget.create(buildHeroine(seki.scene, new ToonMaterials(seki.scene), `r${i}`), model.root, model.prefix)!.anchor("head", `h${i}`)! })) as [typeof seki, typeof seki];
    const first = fit(grown);
    const reads = child.model.meshes.map((m) => vi.spyOn(m as Mesh, "getVerticesData"));
    const second = fit(child);
    expect(second.size / first.size).toBeCloseTo(0.74, 5);
    expect(second.back).toBe(first.back);
    for (const r of reads) expect(r).not.toHaveBeenCalled();
  });

  it("inks the helmet as thin as the model, and changes neither the rig's helmet nor the visor", async () => {
    const { scene, loadouts, rig, hair, helmet } = await figure(HAIR.seki);
    const whole = hair();
    loadouts.set(rig, wearing("helmet"), "hero");
    expect(helmet().outlineWidth * helmet().scaling.x).toBeCloseTo(IMPORTED_OUTLINE_WIDTH, 6);
    loadouts.set(rig, wearing("visor"), "hero");
    expect(scene.getMeshByName("hero-visor")!.outlineWidth).toBe(OUTLINE_WIDTH);
    expect(hair()).toEqual(whole);
    loadouts.setModel(rig, null);
    loadouts.set(rig, wearing("helmet"), "hero");
    expect(helmet().outlineWidth).toBe(OUTLINE_WIDTH);
    expect(hair()).toEqual(whole);
  });
});
