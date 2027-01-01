// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor } from "@seki/core";
import { GARMENT_CATALOG } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Mesh, MeshBuilder, Scene, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { buildCivilian, buildHeroine } from "../src/renderer/characters";
import { GarmentAssets, bodySurfaceOf } from "../src/renderer/garment-assets";
import { BodyGrid, GARMENT_LIFT, TRANSFER_FULL, fitGarment } from "../src/renderer/garment-fit";
import { activityJoints } from "../src/renderer/activity-poses";
import { applyActivityPose } from "../src/renderer/activity-rig";
import { Loadouts } from "../src/renderer/loadout";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { DentRows, clothSkeletons } from "../src/renderer/cloth-room";
import { readFigure } from "../src/renderer/upper-fit";
import { plainWeights } from "../src/npr/cloth-dent";
import { HumanoidRetarget } from "../src/renderer/model-rig";
import { WeaponMounts } from "../src/renderer/weapon-mount";

const read = readFileSync as (u: URL) => Uint8Array;

/** The game's model and garment files, served from disk to `fetch`. */
const serve = (): void => {
  vi.stubGlobal("fetch", (url: string) => {
    const path = url.replace(/^\.\//, "");
    const b = read(new URL(`../../app/public/${path.startsWith("garments/") ? path : `models/${path}`}`, import.meta.url));
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) });
  });
};

afterEach(() => {
  vi.unstubAllGlobals();
});

/** The look of a Hebi ganger: the Hebi jacket (the techwear jacket in the gang's green) and cargo trousers. */
const HEBI: AppearanceDescriptor = {
  weapons: { primary: null, secondary: null, melee: null, active: "secondary" },
  garments: { torso: GARMENT_CATALOG.hebi_jacket.look, legs: GARMENT_CATALOG.cargo_pants.look },
  implants: [],
};
const PLAIN: AppearanceDescriptor = { ...HEBI, garments: { legs: GARMENT_CATALOG.cargo_pants.look } };

const tops = (meshes: readonly AbstractMesh[]) => meshes.filter((m) => toonSourceOf(m)?.source.garment === "torso");

/** A cast file dressed over a rig as the game does it, wearing a look. */
const dress = async (file: string, look: AppearanceDescriptor, ready: (meshes: readonly AbstractMesh[]) => void = () => {}) => {
  serve();
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => {});
  const model = await library.instantiate({ url: file }, "c");
  ready(model.meshes);
  const rig = file === "seki.vrm" ? buildHeroine(scene, materials, "r") : buildCivilian(scene, materials, "r", false);
  const retarget = HumanoidRetarget.create(rig, model.root, model.prefix)!;
  loadouts.set(rig, look, "c");
  loadouts.setModel(rig, { retarget, meshes: model.meshes });
  await loadouts.dress.settled();
  const jacket = scene.getMeshByName("c-jacket-techwear") as Mesh | null;
  return { scene, loadouts, rig, model, jacket };
};

/**
 * How far each garment vertex stands out of the body (metres, negative inside), against the normal
 * of the nearest vertex of the model's skin and trousers, in the bind pose.
 */
const standOffs = (jacket: Mesh, meshes: readonly AbstractMesh[]): number[] => {
  const body = bodySurfaceOf(meshes, jacket.skeleton!)!;
  const grid = new BodyGrid(body);
  const p = jacket.getVerticesData(VertexBuffer.PositionKind)!;
  const out: number[] = [];
  for (let i = 0; i < p.length; i += 3) {
    const at = grid.standOff(p[i]!, p[i + 1]!, p[i + 2]!);
    if (at) out.push(at.out);
  }
  return out;
};

/** A skinned mesh's positions and normals in its skeleton's current pose, worked out on the CPU (what the GPU draws). */
const skinned = (m: AbstractMesh): { positions: Float32Array; normals: Float32Array } => {
  const p = m.getVerticesData(VertexBuffer.PositionKind)!;
  const n = m.getVerticesData(VertexBuffer.NormalKind)!;
  const j = m.getVerticesData(VertexBuffer.MatricesIndicesKind)!;
  const w = m.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
  const mats = m.skeleton!.getTransformMatrices(m);
  const positions = new Float32Array(p.length);
  const normals = new Float32Array(p.length);
  for (let v = 0; v < p.length / 3; v++) {
    for (let k = 0; k < 4; k++) {
      const wt = w[v * 4 + k]!;
      if (!wt) continue;
      const o = j[v * 4 + k]! * 16;
      for (let a = 0; a < 3; a++) {
        positions[v * 3 + a]! += wt * (p[v * 3]! * mats[o + a]! + p[v * 3 + 1]! * mats[o + 4 + a]! + p[v * 3 + 2]! * mats[o + 8 + a]! + mats[o + 12 + a]!);
        normals[v * 3 + a]! += wt * (n[v * 3]! * mats[o + a]! + n[v * 3 + 1]! * mats[o + 4 + a]! + n[v * 3 + 2]! * mats[o + 8 + a]!);
      }
    }
  }
  return { positions, normals };
};

/** The share of a mesh's triangles drawn with the side its normals point out of; the shader turns the normals of the others away from the light. */
const facesOut = (m: Mesh): number => {
  const [p, n, idx] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.NormalKind)!, m.getIndices()!];
  const at = (from: ArrayLike<number>, i: number) => new Vector3(from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!);
  let out = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const turn = Vector3.Cross(at(p, b).subtract(at(p, a)), at(p, c).subtract(at(p, a)));
    const along = Vector3.Dot(turn, at(n, a).add(at(n, b)).add(at(n, c)));
    if (m.sideOrientation === 1 ? along <= 0 : along >= 0) out++;
  }
  return (out * 3) / idx.length;
};

describe("garment assets (ADR-0086)", () => {
  // Seki (F00) and the ganger (Base_Male, M00): the jacket was cut out of an N00 file of another figure.
  for (const file of ["seki.vrm", "ganger.vrm"]) {
    it(`${file}: the Hebi jacket is the techwear jacket on the model's own skeleton, the top under it hidden`, async () => {
      const { scene, loadouts, rig, model, jacket } = await dress(file, HEBI);
      expect(loadouts.dress.garments(rig)).toEqual(["jacket-techwear"]);
      expect(jacket).not.toBeNull();
      const top = tops(model.meshes);
      expect(top.length).toBeGreaterThan(0);
      expect(jacket!.skeleton).toBe(top[0]!.skeleton);
      expect(jacket!.parent).toBe(top[0]!.parent);
      // The top under the jacket is hidden; only its front between the flaps is drawn, by a small mesh of its own.
      for (const m of top) {
        expect(m.isEnabled(false), m.name).toBe(false);
        const rest = scene.getMeshByName(`${m.name}-jacket-techwear-rest`)!;
        expect(rest.skeleton).toBe(m.skeleton);
        expect(rest.material).toBe(m.material);
        // The jacket takes the gang's green; the shirt under it keeps its own colours.
        expect(m.material?.name, m.name).not.toContain(":tint");
        const [all, left] = [m.getIndices()!.length, rest.getIndices()!.length];
        expect(left / all, m.name).toBeGreaterThan(0.2);
        expect(left / all, m.name).toBeLessThan(0.6);
      }
      // One mesh of 3911 triangles (the jacket cut at the hips, user 20.11, without its lining, ADR-0132 E8s) on the bones of the model (its J_Bip_, and the J_Sec_ of the cloth it lies on), in the gang's green.
      expect(jacket!.getIndices()!.length / 3).toBe(3911);
      const bones = new Set<string>();
      const idx = jacket!.getVerticesData(VertexBuffer.MatricesIndicesKind)!;
      const w = jacket!.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
      for (let i = 0; i < idx.length; i++) if (w[i]! > 0) bones.add(jacket!.skeleton!.bones[idx[i]!]!.name);
      expect([...bones].every((b) => /^J_(Bip|Sec)_/.test(b)), [...bones].join()).toBe(true);
      expect(jacket!.material?.name).toContain(":tint");
    });

    it(`${file}: no vertex of the jacket lies in the body in the bind pose`, async () => {
      const { model, jacket } = await dress(file, HEBI);
      const out = standOffs(jacket!, model.meshes);
      expect(out.length).toBeGreaterThan(1000);
      // Pushed GARMENT_LIFT off the nearest vertex of the body and the cloth under it; a little less where the push brought another one nearer.
      expect(out.filter((d) => d < 0)).toEqual([]);
      expect(Math.min(...out)).toBeGreaterThan(GARMENT_LIFT - 0.003);
    });
  }

  it.each(["seki.vrm", "ganger.vrm"])("%s: the skin and the cloth left under the jacket show their outer side, as the model does (G-2014)", async (file) => {
    const { scene, model } = await dress(file, HEBI);
    // Babylon's own box, which is known to face out.
    expect(facesOut(MeshBuilder.CreateBox("box", { size: 1 }, scene))).toBe(1);
    const rests = scene.meshes.filter((m) => m.name.endsWith("-jacket-techwear-rest")) as Mesh[];
    expect(rests.length).toBeGreaterThan(1);
    for (const m of tops(model.meshes) as Mesh[]) expect(facesOut(m), m.name).toBeGreaterThan(0.99);
    // What is left of a cloth is a part of it: the few turned triangles in its folds weigh more there, but none is added.
    const turned = (m: Mesh): number => Math.round((1 - facesOut(m)) * (m.getIndices()!.length / 3));
    for (const m of rests) {
      expect(turned(m), m.name).toBeLessThanOrEqual(turned(scene.getMeshByName(m.name.replace("-jacket-techwear-rest", "")) as Mesh));
      expect(facesOut(m), m.name).toBeGreaterThan(0.97);
    }
  });

  it.each(["seki.vrm", "ganger.vrm"])("%s: the jacket is lit from its outer side, as what is worn beside it (G-2012)", async (file) => {
    const { jacket } = await dress(file, HEBI);
    // The rest is the lining at its edges, whose normals the file turns the other way.
    expect(facesOut(jacket!)).toBeGreaterThan(0.95);
  });

  it("seki.vrm: under the jacket her collar goes whole, her sweatshirt goes on in under the flaps, and its hem over the trousers is as it hangs", async () => {
    const { scene, model, jacket } = await dress("seki.vrm", HEBI);
    const top = Math.max(...Array.from(jacket!.getVerticesData(VertexBuffer.PositionKind)!).filter((_, i) => i % 3 === 1));
    const legs = model.meshes.filter((m) => toonSourceOf(m)?.source.part === "legs").flatMap((m) => [...(m.getVerticesData(VertexBuffer.PositionKind) ?? [])]);
    const near = (x: number, h: number, z: number): boolean => {
      for (let i = 0; i < legs.length; i += 3) if (Math.hypot(legs[i]! - x, legs[i + 1]! - h, legs[i + 2]! - z) < 0.033) return true;
      return false;
    };
    const seen = { high: 0, drawn: 0, in: 0, hem: 0 };
    for (const m of tops(model.meshes)) {
      const rest = scene.getMeshByName(`${m.name}-jacket-techwear-rest`)!;
      const [was, now] = [m.getVerticesData(VertexBuffer.PositionKind)!, rest.getVerticesData(VertexBuffer.PositionKind)!];
      const places = new Set(Array.from({ length: was.length / 3 }, (_, v) => [0, 1, 2].map((a) => was[v * 3 + a]!.toFixed(5)).join()));
      seen.drawn += rest.getIndices()!.length / 3;
      for (let v = 0; v < now.length / 3; v++) {
        const [x, h, z] = [now[v * 3]!, now[v * 3 + 1]!, now[v * 3 + 2]!];
        if (h > top - 0.085) seen.high++;
        if (places.has([x, h, z].map((c) => c.toFixed(5)).join())) continue;
        seen.in++;
        if (near(x, h, z)) seen.hem++;
      }
    }
    // Her collar left out of it: 601 points by the jacket's top, 288 of the sweatshirt and the shoulders with it gone.
    expect(seen.high).toBeLessThan(450);
    // Triangles drawn: 849 with the cloth hidden up to the flaps' edge.
    expect(seen.drawn).toBeGreaterThan(980);
    expect(seen.drawn).toBeLessThan(1300);
    expect(seen.hem).toBe(0);
    // 193 with three times as much of it taken for the hem.
    expect(seen.in).toBeGreaterThan(203);
  });

  it("seki.vrm: no arm presses in the sweatshirt and the trousers under the jacket over her legs, where the jacket gives way for them, and out of it they still give", async () => {
    const { scene, model } = await dress("seki.vrm", HEBI, (meshes) => { readFigure(meshes); new DentRows(clothSkeletons(meshes), [0, 0]); });
    const legs = Float32Array.from(model.meshes.filter((m) => toonSourceOf(m)?.source.part === "legs").flatMap((m) => [...m.getVerticesData(VertexBuffer.PositionKind)!]));
    const grid = new BodyGrid({ positions: legs, normals: legs });
    /** How many points of the cloths an arm presses in, and how many of them all there are: over the legs, and elsewhere. */
    const giving = (meshes: readonly AbstractMesh[]) => {
      const seen = { over: 0, overAll: 0, off: 0, offAll: 0 };
      for (const m of meshes) {
        const [p, w] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.MatricesWeightsKind)!];
        for (let v = 0; v < p.length / 3; v++) {
          const [x, y, z] = [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
          const over = grid.any(x, y, z, (q) => Math.hypot(legs[q * 3]! - x, legs[q * 3 + 1]! - y, legs[q * 3 + 2]! - z) < 0.025);
          const gives = w[v * 4]! + w[v * 4 + 1]! + w[v * 4 + 2]! + w[v * 4 + 3]! > 2.005;
          seen[over ? "overAll" : "offAll"]++;
          if (gives) seen[over ? "over" : "off"]++;
        }
      }
      return seen;
    };
    const [whole, left] = [giving(tops(model.meshes)), giving(tops(model.meshes).map((m) => scene.getMeshByName(`${m.name}-jacket-techwear-rest`)!))];
    expect(whole.over).toBe(whole.overAll);
    expect(left.overAll).toBeGreaterThan(100);
    expect(left.over).toBe(0);
    // With what the jacket covers elsewhere giving way too: 691.
    expect(left.off).toBeGreaterThan(300);
    expect(left.off).toBeLessThan(570);
  });

  it("ganger.vrm: hides the skin of the arms and the torso under the jacket, draws the hands, the neck and the legs", async () => {
    const { scene, model, jacket } = await dress("ganger.vrm", HEBI);
    const body = model.meshes.find((m) => m.name === "c-Body_primitive0")!;
    expect(body.isEnabled(false)).toBe(false);
    const rest = scene.getMeshByName("c-Body_primitive0-jacket-techwear-rest") as Mesh;
    expect(rest.skeleton).toBe(jacket!.skeleton);
    const [all, left] = [body.getIndices()!.length, rest.getIndices()!.length];
    expect(left / all).toBeGreaterThan(0.3);
    expect(left / all).toBeLessThan(0.9);
    // What the drawn skin follows most: the hands, the head and the legs among it.
    const j = rest.getVerticesData(VertexBuffer.MatricesIndicesKind)!;
    const w = rest.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    const follows = new Set<string>();
    for (let v = 0; v < j.length / 4; v++) {
      let k = 0;
      for (let i = 1; i < 4; i++) if (w[v * 4 + i]! > w[v * 4 + k]!) k = i;
      follows.add(rest.skeleton!.bones[j[v * 4 + k]!]!.name.replace(/^.*J_Bip_/, ""));
    }
    for (const b of ["L_Hand", "R_Hand", "C_Head", "L_UpperLeg", "R_LowerLeg"]) expect(follows.has(b), b).toBe(true);
  });

  // The user's notes of 19.11: the shoulders and the armpits showed through the jacket once the arms came down.
  for (const file of ["ganger.vrm", "kaito.vrm"]) {
    it(`${file}: no drawn skin comes through the jacket in the activities' poses`, async () => {
      const { scene, rig, model, jacket } = await dress(file, HEBI);
      const retarget = HumanoidRetarget.create(rig, model.root, model.prefix)!;
      const rest = scene.getMeshByName("c-Body_primitive0-jacket-techwear-rest") as Mesh;
      // The drawn skin's vertices in the bind pose that lie under the jacket: each with the jacket's vertex over it.
      const jb = jacket!.getVerticesData(VertexBuffer.PositionKind)!;
      const jn = jacket!.getVerticesData(VertexBuffer.NormalKind)!;
      const rb = rest.getVerticesData(VertexBuffer.PositionKind)!;
      const grid = new BodyGrid({ positions: Float32Array.from(jb), normals: Float32Array.from(jn) });
      const under: [number, number][] = [];
      for (let v = 0; v < rb.length / 3; v++) {
        const g = grid.nearest(rb[v * 3]!, rb[v * 3 + 1]!, rb[v * 3 + 2]!);
        if (g < 0) continue;
        const out = (rb[v * 3]! - jb[g * 3]!) * jn[g * 3]! + (rb[v * 3 + 1]! - jb[g * 3 + 1]!) * jn[g * 3 + 1]! + (rb[v * 3 + 2]! - jb[g * 3 + 2]!) * jn[g * 3 + 2]!;
        if (out < -0.004) under.push([v, g]);
      }
      expect(under.length).toBeGreaterThan(50);
      for (const act of ["idle", "phone", "drink", "smoke"] as const) {
        applyActivityPose(rig, activityJoints(act, 2.5), 1);
        retarget.update();
        for (const n of scene.transformNodes) n.computeWorldMatrix(true);
        for (const m of scene.meshes) m.computeWorldMatrix(true);
        jacket!.skeleton!.prepare(true);
        const J = skinned(jacket!);
        const R = skinned(rest);
        const through = under.filter(([v, g]) => {
          const d = [0, 1, 2].map((a) => R.positions[v * 3 + a]! - J.positions[g * 3 + a]!);
          return d[0]! * J.normals[g * 3]! + d[1]! * J.normals[g * 3 + 1]! + d[2]! * J.normals[g * 3 + 2]! > 0.002;
        });
        expect(through.length, act).toBe(0);
      }
    });
  }

  it("fits a garment's weights to the skin under it, and keeps its own over the legs and away from the body", () => {
    // Bones: 0 the root, 1 an arm, 2 a leg, 3 the garment's own. A body vertex on the arm and one on the leg, both facing +z.
    const target = { names: ["root", "arm", "leg", "own"], bind: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] as [number, number, number][] };
    const body = {
      positions: Float32Array.from([0, 1, 0, 0, 0, 0]),
      normals: Float32Array.from([0, 0, 1, 0, 0, 1]),
      joints: Float32Array.from([1, 0, 0, 0, 2, 0, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0]),
      keepOwn: new Set([2]),
    };
    // Garment vertices: over the arm close, over the arm far, over the leg close; all on the garment's own bone.
    const at = [0, 1, 0.02, 0, 1, 0.3, 0, 0, 0.02];
    const g = {
      positions: Float32Array.from(at),
      normals: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uvs: new Float32Array(6),
      indices: Uint32Array.from([0, 1, 2]),
      joints: Float32Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
      bones: ["own"],
      bind: [[0, 0, 0]] as [number, number, number][],
      parents: [-1],
    };
    expect(0.02).toBeLessThan(TRANSFER_FULL);
    const fit = fitGarment(g, target, body);
    expect([fit.joints[0], fit.weights[0]]).toEqual([1, 1]);
    expect([fit.joints[4], fit.weights[4]]).toEqual([3, 1]);
    expect([fit.joints[8], fit.weights[8]]).toEqual([3, 1]);
  });

  it.each(["seki.vrm", "ganger.vrm"])("%s: the jacket is as it would be on the file as it came, though its clothes were made ready to give way before (G-2110)", async (file) => {
    const kinds = [VertexBuffer.PositionKind, VertexBuffer.NormalKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind] as const;
    const shape = (jacket: Mesh) => kinds.map((k) => jacket.getVerticesData(k)!);
    const own = shape((await dress(file, HEBI)).jacket!);
    // Its weights the file's too: this skeleton has no arms to give way to.
    expect(shape((await dress(file, HEBI, readFigure)).jacket!).map((now, k) => now.every((v, i) => v === own[k]![i]))).toEqual([true, true, true, true]);
    const giving = shape((await dress(file, HEBI, (meshes) => { readFigure(meshes); new DentRows(clothSkeletons(meshes), [0, 0]); })).jacket!);
    for (const k of [0, 1, 2]) expect(giving[k]!.every((v, i) => v === own[k]![i])).toBe(true);
    const marked = Array.from({ length: giving[3]!.length / 4 }, (_, v) => [0, 1, 2, 3].reduce((sum, k) => sum + giving[3]![v * 4 + k]!, 0));
    expect(Math.min(...marked)).toBeGreaterThan(1.999);
    expect(marked.filter((s) => s > 2.3).length).toBeGreaterThan(100);
    const plain = plainWeights(giving[3]!);
    expect(plain.every((w, i) => Math.abs(w - own[3]![i]!) < 1e-6)).toBe(true);
  });

  it("takes the jacket off with the look or the model, and the top shows again", async () => {
    const { scene, loadouts, rig, model, jacket } = await dress("seki.vrm", HEBI);
    expect(jacket).not.toBeNull();
    loadouts.set(rig, PLAIN, "c");
    expect(loadouts.dress.garments(rig)).toEqual([]);
    expect(jacket!.isDisposed()).toBe(true);
    for (const m of tops(model.meshes)) expect(m.isEnabled(false)).toBe(true);
    expect(scene.meshes.filter((m) => m.name.endsWith("-rest"))).toEqual([]);
    expect(loadouts.dress.loading).toBe(0);
    loadouts.set(rig, HEBI, "c");
    // On its way until it is on, for one who waits with a picture (ADR-0144).
    expect([loadouts.dress.loading, loadouts.dress.garments(rig)]).toEqual([1, []]);
    await loadouts.dress.settled();
    expect(loadouts.dress.garments(rig)).toEqual(["jacket-techwear"]);
    expect(loadouts.dress.loading).toBe(0);
    loadouts.setModel(rig, null);
    expect(loadouts.dress.garments(rig)).toEqual([]);
    expect(scene.getMeshByName("c-jacket-techwear")).toBeNull();
    for (const m of tops(model.meshes)) expect(m.isEnabled(false)).toBe(true);
  });

  it("leaves the procedural rig as it was: no garment asset, only the tint", async () => {
    serve();
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const loadouts = new Loadouts(scene, materials, new WeaponMounts(new ModelLibrary(scene, materials)), () => {});
    const rig = buildHeroine(scene, materials, "r");
    const meshes = scene.meshes.length;
    loadouts.set(rig, HEBI, "c");
    await loadouts.dress.settled();
    expect(loadouts.dress.garments(rig)).toEqual([]);
    expect(loadouts.attachments(rig)).toEqual([]);
    expect(scene.meshes.length).toBe(meshes);
  });

  it("reads the garment file once: one J_Bip_ skeleton, its texture at most 512 px", async () => {
    serve();
    const scene = new Scene(new NullEngine());
    const assets = new GarmentAssets(scene, new ToonMaterials(scene));
    const [a, b] = await Promise.all([assets.template("jacket-techwear"), assets.template("jacket-techwear")]);
    expect(a).toBe(b);
    expect(a!.geometry.bones.every((n) => n.startsWith("J_Bip_"))).toBe(true);
    expect(a!.geometry.indices.length / 3).toBe(3911);
    // A jacket, not a coat (user 20.11): its hem a hand under the hips bone, not at the knees (0.45 m under it until then).
    const g = a!.geometry;
    const hips = g.bind[g.bones.indexOf("J_Bip_C_Hips")]![1];
    let hem = Infinity;
    for (let i = 1; i < g.positions.length; i += 3) hem = Math.min(hem, g.positions[i]!);
    expect(hips - hem).toBeGreaterThan(0.05);
    expect(hips - hem).toBeLessThan(0.15);
    expect(a!.texture).not.toBeNull();
    // Kept for the toon material when the rest of the file went.
    expect(a!.texture!.getInternalTexture()).not.toBeNull();
    expect(scene.meshes.length).toBe(0);
  });
});
