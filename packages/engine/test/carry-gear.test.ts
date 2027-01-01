// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor } from "@seki/core";
import { GARMENT_CATALOG } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Mesh, Scene, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CarryShape } from "../src/renderer/carry-shapes";
import { CarrySurface } from "../src/renderer/carry-surface";
import { buildCivilian, buildHeroine } from "../src/renderer/characters";
import type { GarmentAssets } from "../src/renderer/garment-assets";
import { GarmentWear } from "../src/renderer/garment-wear";
import { Loadouts } from "../src/renderer/loadout";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { HumanoidRetarget } from "../src/renderer/model-rig";
import { buildPlate } from "../src/renderer/plate-carrier";
import { readFigure } from "../src/renderer/upper-fit";
import { WeaponMounts } from "../src/renderer/weapon-mount";

/* Belts, holsters and slings on the game's own figures (ADR-0132 E14i), measured on their clothes at rest. */

const read = readFileSync as (u: URL) => Uint8Array;
afterEach(() => { vi.unstubAllGlobals(); });

type Weapons = AppearanceDescriptor["weapons"];
const armed = (weapons: Partial<Weapons>, garments: AppearanceDescriptor["garments"] = {}): AppearanceDescriptor => ({
  weapons: { primary: null, secondary: null, melee: null, active: "secondary", ...weapons }, garments, implants: [],
});
const HEBI = { torso: GARMENT_CATALOG.hebi_jacket.look, legs: GARMENT_CATALOG.cargo_pants.look };
const VEST: AppearanceDescriptor["garments"] = { torso: { tint: "vest", attachments: [{ point: "chest", mesh: "vest-plate" }] } };

/** The game's own files, off the disk. */
const serveFiles = (): void => {
  vi.stubGlobal("fetch", (url: string) => {
    const path = url.replace(/^\.\//, "");
    const b = read(new URL(`../../app/public/${path.startsWith("garments/") ? path : `models/${path}`}`, import.meta.url));
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) });
  });
};

/** A cast file dressed as the game does it; `bent`: its body leans as the file comes, `tipped`: all of it does. */
const dress = async (file: string, look: AppearanceDescriptor, { bent = 0, tipped = false, lite = false } = {}) => {
  serveFiles();
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => {}, undefined, lite);
  const model = await library.instantiate({ url: file }, "c");
  const rig = file === "seki.vrm" ? buildHeroine(scene, materials, "r") : buildCivilian(scene, materials, "r", false);
  const retarget = HumanoidRetarget.create(rig, model.root, model.prefix)!;
  const legs = model.meshes.find((m) => toonSourceOf(m)?.source.part === "legs") as Mesh;
  const bare = { vertices: legs.getTotalVertices(), indices: legs.getTotalIndices(), subMeshes: legs.subMeshes.length, geometry: legs.geometry };
  rig.body.rotation.x = bent;
  if (tipped) rig.root.rotation.set(0.4, 0, 0.2);
  // As the frame before left them.
  for (const n of [rig.root, ...rig.root.getChildTransformNodes(false)]) n.computeWorldMatrix(true);
  loadouts.set(rig, look, "c");
  loadouts.setModel(rig, { retarget, meshes: model.meshes });
  await loadouts.dress.settled();
  const made = (loadouts.gear as unknown as { worn: Map<object, { made: { carried: { shape: CarryShape } } }> }).worn.get(rig)?.made ?? null;
  return { scene, loadouts, rig, legs, bare, shape: made?.carried.shape ?? null, clothes: loadouts.dress.clothesOf(rig), model };
};
type Dressed = Awaited<ReturnType<typeof dress>>;

/** The clothes alone, the gear taken off. */
const clothesOf = ({ loadouts, rig, clothes }: Dressed): CarrySurface => {
  loadouts.gear.takeOff(rig);
  const surface = new CarrySurface();
  const toBody = rig.body.computeWorldMatrix(true).clone().invert();
  for (const m of clothes) surface.read(m, m.computeWorldMatrix(true).multiply(toBody), (m.metadata as { garmentAsset?: string } | null)?.garmentAsset !== undefined);
  return surface;
};

/** How far the straps' faces stand off the clothes (m), least and most often, and how wide and long their pieces are. */
const strapsOf = (d: Dressed) => {
  const shape = d.shape!;
  const surface = clothesOf(d);
  const [offs, widths]: [number[], number[]] = [[], []];
  for (let i = 0; i + 3 < shape.at.length; i++) {
    if (shape.stuff[i] !== "strap") continue;
    const [a, b, c, e] = [0, 1, 2, 3].map((k) => shape.at[i + k]!) as [Vector3, Vector3, Vector3, Vector3];
    i += 3;
    widths.push(Vector3.Distance(a, e));
    const out = Vector3.Cross(b.subtract(a), e.subtract(a)).normalize();
    if (Vector3.Dot(out, shape.out[i - 3]!) < 0) out.scaleInPlace(-1);
    const middle = a.add(b).add(c).add(e).scaleInPlace(0.25);
    const near = surface.near(middle, out, 0.06);
    for (const u of [0.1, 0.5, 0.9]) for (const v of [0.05, 0.5, 0.95]) {
      const p = Vector3.Lerp(Vector3.Lerp(a, b, u), Vector3.Lerp(e, c, u), v);
      const hit = surface.hit(near, p.add(out.scale(0.03)), out.scale(-1), 0.1);
      if (hit) offs.push(hit.far - 0.03);
    }
  }
  offs.sort((a, b) => a - b);
  return { least: offs[0]!, middle: offs[offs.length >> 1]!, narrow: Math.min(...widths), wide: Math.max(...widths), pieces: widths.length };
};

describe("belts and holsters on the game's figures", () => {
  const CASES = [
    { name: "Seki, a rifle over a sheath", file: "seki.vrm", look: armed({ primary: "rifle", secondary: "pistol", melee: "blade" }), middle: 0.016, clear: 0.004, most: 548, lite: 250 },
    { name: "Seki, a shotgun and a baton", file: "seki.vrm", look: armed({ primary: "shotgun", secondary: "pistol", melee: "baton" }), middle: 0.016, clear: 0.003, most: 396, lite: 250 },
    { name: "a ganger in the Hebi jacket", file: "ganger.vrm", look: armed({ secondary: "pistol", melee: "baton" }, HEBI), middle: 0.016, clear: 0.0005, most: 600, lite: 250 },
  ] as const;
  for (const { name, file, look, middle, clear, most, lite } of CASES)
    it(`${name}: every strap is 34 mm wide and over the clothes, in as many draw calls`, async () => {
      const d = await dress(file, look);
      const shape = d.shape!;
      expect(d.loadouts.gear.trianglesOf(d.rig)).toBe(shape.faces.length);
      expect(shape.faces.length).toBeLessThanOrEqual(most);
      expect(shape.faces.length).toBeGreaterThan(300);
      // Of the trousers' own mesh: one stretch of it, its own triangles first.
      expect(d.legs.subMeshes).toHaveLength(d.bare.subMeshes);
      expect(d.legs.getTotalIndices()).toBe(d.bare.indices + shape.faces.length * 3);
      const s = strapsOf(d);
      expect(s.least).toBeGreaterThan(clear);
      expect(s.middle).toBeLessThan(middle);
      expect(s.narrow).toBeCloseTo(0.034, 4);
      expect(s.wide).toBeCloseTo(0.034, 4);
      // Taken off, the trousers are the file's again.
      expect(d.legs.geometry).toBe(d.bare.geometry);
      expect(d.legs.getTotalIndices()).toBe(d.bare.indices);
      expect(d.loadouts.gear.trianglesOf(d.rig)).toBe(0);
      const low = await dress(file, look, { lite: true });
      expect(low.shape!.faces.length).toBeLessThanOrEqual(lite);
      expect(low.shape!.faces.length).toBeGreaterThan(80);
    });

  it("an unarmed figure wears none", async () => {
    const d = await dress("seki.vrm", armed({}));
    expect(d.shape).toBeNull();
    expect(d.legs.geometry).toBe(d.bare.geometry);
  });

  it("the vest and the strap over it are the same on a figure that bent over as its file came", async () => {
    const pointsOf = (m: Mesh) => Array.from(m.getVerticesData(VertexBuffer.PositionKind)!);
    const at = (d: Dressed) => pointsOf(d.clothes.find((m: AbstractMesh) => /vest/.test(m.name)) as Mesh);
    const look = armed({ primary: "rifle" }, VEST);
    const [straight, bent, tipped] = [await dress("ganger.vrm", look), await dress("ganger.vrm", look, { bent: 0.5 }), await dress("ganger.vrm", look, { bent: 0.5, tipped: true })];
    const a = at(straight);
    // As cut on a figure standing upright, its trousers the file's.
    straight.loadouts.gear.takeOff(straight.rig);
    const upright = pointsOf(buildPlate(straight.scene, "upright", straight.model.meshes, straight.rig.body)!);
    for (const b of [upright, at(bent), at(tipped)]) {
      expect(b).toHaveLength(a.length);
      expect(Math.max(...a.map((x, i) => Math.abs(x - b[i]!)))).toBeLessThan(1e-4);
    }
    expect(tipped.rig.root.rotation.asArray()).toEqual([0.4, 0, 0.2]);
    // It bends over still.
    expect(bent.rig.body.rotation.x).toBe(0.5);
    expect(strapsOf(bent).least).toBeGreaterThan(0.002);
  });

  it("the jacket under straps is not drawn nearer than it is, and the cloth under it farther", async () => {
    const depth = async (weapons: Partial<Weapons>) => {
      const d = await dress("ganger.vrm", armed(weapons, HEBI));
      const zOf = (name: RegExp) => d.scene.meshes.filter((m) => name.test(m.name)).map((m) => m.material!.zOffset);
      return { jacket: zOf(/^c-jacket-techwear$/), under: zOf(/jacket-techwear-rest$/) };
    };
    const [armedOne, bare] = [await depth({ primary: "smg" }), await depth({})];
    expect(bare.jacket).toEqual([-2]);
    expect(bare.under.every((z) => z === 0)).toBe(true);
    expect(armedOne.jacket.map((z) => z + 0)).toEqual([0]);
    expect(armedOne.under.length).toBeGreaterThan(0);
    expect(armedOne.under.every((z) => z === 3)).toBe(true);
  });

  it("the jacket already on goes back under the straps of a weapon that comes, and forward when it goes", async () => {
    const d = await dress("ganger.vrm", armed({}, HEBI));
    const depths = () => [/^c-jacket-techwear$/, /jacket-techwear-rest$/].map((name) => [...new Set(d.scene.meshes.filter((m) => name.test(m.name)).map((m) => m.material!.zOffset + 0))]);
    const change = async (look: AppearanceDescriptor) => { d.loadouts.set(d.rig, look, "c"); await new Promise((r) => setTimeout(r, 0)); return depths(); };
    expect(depths()).toEqual([[-2], [0]]);
    expect(await change(armed({ primary: "smg" }, HEBI))).toEqual([[0], [3]]);
    expect(await change(armed({}, HEBI))).toEqual([[-2], [0]]);
  });

  it("the trousers of a figure that goes are the file's again, for the next in them", async () => {
    for (const go of [(d: Dressed) => d.loadouts.setModel(d.rig, null), (d: Dressed) => d.loadouts.dispose(d.rig)]) {
      const d = await dress("seki.vrm", armed({ secondary: "pistol" }));
      expect(d.legs.geometry).not.toBe(d.bare.geometry);
      go(d);
      expect(d.legs.geometry).toBe(d.bare.geometry);
    }
  });

  it("at the wheel the sheath is off and the belt stays, and it comes back after", async () => {
    const d = await dress("seki.vrm", armed({ primary: "rifle", secondary: "pistol", melee: "blade" }));
    const all = d.loadouts.gear.trianglesOf(d.rig);
    const holster = d.scene.getTransformNodeByName("c-holsterR") as TransformNode;
    const blade = d.scene.transformNodes.find((n) => n.name.startsWith("c-stowedMelee-"))!;
    expect(holster.parent?.name).toMatch(/Hips/);
    d.loadouts.sitAtWheel(d.rig, true);
    d.loadouts.update(d.rig);
    expect(blade.isEnabled()).toBe(false);
    expect(d.loadouts.gear.trianglesOf(d.rig)).toBeLessThan(all - 100);
    expect(d.loadouts.gear.trianglesOf(d.rig)).toBeGreaterThan(200);
    d.loadouts.sitAtWheel(d.rig, false);
    d.loadouts.update(d.rig);
    expect(blade.isEnabled()).toBe(true);
    expect(d.loadouts.gear.trianglesOf(d.rig)).toBe(all);
  });
});

/** The game's own way to a figure: its clothes read (`readFigure`), then the look, then the model; the jacket's file comes last. */
const streets = () => {
  serveFiles();
  /** What the scene was told of: it casts a shadow. */
  const brought: AbstractMesh[] = [];
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), (meshes) => brought.push(...meshes));
  let count = 0;
  const come = async (file: string, look: AppearanceDescriptor) => {
    const name = `f${count++}`;
    const model = await library.instantiate({ url: file }, name);
    const rig = file === "seki.vrm" ? buildHeroine(scene, materials, name) : buildCivilian(scene, materials, name, false);
    rig.armsOut = model.armsOut ?? rig.armsOut;
    readFigure(model.meshes);
    loadouts.set(rig, look, name);
    loadouts.setModel(rig, { retarget: HumanoidRetarget.create(rig, model.root, model.prefix)!, meshes: model.meshes });
    await loadouts.dress.settled();
    return { rig, name };
  };
  const jacketOn = ({ name }: { name: string }) => {
    const mesh = scene.getMeshByName(`${name}-jacket-techwear`) as Mesh;
    expect(brought).toContain(mesh);
    const rest = scene.meshes.filter((m) => m.name.startsWith(name) && m.name.endsWith("-jacket-techwear-rest"));
    return { at: Array.from(mesh.getVerticesData(VertexBuffer.PositionKind)!), weights: Array.from(mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)!), rest: rest.map((m) => m.getTotalIndices()) };
  };
  return { scene, loadouts, come, jacketOn };
};

/** The farthest two sets of points are from each other (m). */
const apart = (a: readonly number[], b: readonly number[]): number => {
  expect(b).toHaveLength(a.length);
  return a.reduce((most, x, i) => Math.max(most, Math.abs(x - b[i]!)), 0);
};

describe("clothes under belts are the clothes of an unarmed figure", () => {
  const JACKET = { torso: GARMENT_CATALOG.hebi_jacket.look };
  const ARMS: readonly (readonly [string, Partial<Weapons>])[] = [
    ["seki.vrm", { primary: "rifle", secondary: "pistol", melee: "blade" }],
    ["ganger.vrm", { primary: "smg", secondary: "pistol" }],
  ];
  for (const [file, weapons] of ARMS)
    it(`${file}: the jacket and the arms held off it, on the armed one and on the next of the same file`, async () => {
      const plain = streets();
      const unarmed = await plain.come(file, armed({}, JACKET));
      const want = plain.jacketOn(unarmed);
      const now = streets();
      const first = await now.come(file, armed(weapons, JACKET));
      expect(now.loadouts.gear.trianglesOf(first.rig)).toBeGreaterThan(100);
      const next = await now.come(file, armed({}, JACKET));
      // Bought later: the belts are on when the jacket comes.
      const later = streets();
      const buyer = await later.come(file, armed(weapons));
      later.loadouts.set(buyer.rig, armed(weapons, JACKET), buyer.name);
      await later.loadouts.dress.settled();
      expect(later.loadouts.gear.trianglesOf(buyer.rig)).toBeGreaterThan(100);
      for (const [on, who] of [[now, first], [now, next], [later, buyer]] as const) {
        const got = on.jacketOn(who);
        expect(apart(want.at, got.at)).toBe(0);
        expect(apart(want.weights, got.weights)).toBe(0);
        expect(got.rest).toEqual(want.rest);
        expect([who.rig.armsOut.walk, who.rig.armsOut.run]).toEqual([unarmed.rig.armsOut.walk, unarmed.rig.armsOut.run]);
        expect(JSON.stringify(who.rig.armsOut.room)).toBe(JSON.stringify(unarmed.rig.armsOut.room));
      }
    });

  it("the vest of a figure that gets its look again is where it was, and its belts are on", async () => {
    const { scene, loadouts, come } = streets();
    const look = armed({ primary: "rifle", secondary: "pistol" }, VEST);
    const { rig, name } = await come("ganger.vrm", look);
    const vest = () => Array.from(scene.getMeshByName(`${name}-vest-plate`)!.getVerticesData(VertexBuffer.PositionKind)!);
    const [was, gear] = [vest(), loadouts.gear.trianglesOf(rig)];
    loadouts.set(rig, { ...look }, name);
    expect(apart(was, vest())).toBe(0);
    expect(loadouts.gear.trianglesOf(rig)).toBe(gear);
  });

  it("the belts go back on where the jacket finds no body to go on", async () => {
    const calls: string[] = [];
    const assets = { template: () => Promise.resolve({}), again: () => null, wear: () => { calls.push("fit"); return null; } } as unknown as GarmentAssets;
    const wear = new GarmentWear(assets, () => null, () => undefined, { off: () => calls.push("off"), on: () => calls.push("on") });
    wear.sync({}, "c", armed({ secondary: "pistol" }, JACKET), []);
    await wear.settled();
    expect(calls).toEqual(["off", "fit", "on"]);
  });
});
