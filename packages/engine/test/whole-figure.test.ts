// @ts-expect-error The engine is typed for the browser; the tests read the files off disk.
import { readFileSync } from "node:fs";
import type { AppearanceDescriptor, EntityId, Transform } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { normaliseBoneName } from "../src/renderer/bone-names";
import { startSwing } from "../src/renderer/characters";
import { findHumanoidBones, skeletonProblem } from "../src/renderer/model-rig";
import { ArmClearance, type ArmPart } from "./arm-clearance";
import { STAND, fingerStage } from "./finger-measure";
import { weightsOf as plain } from "./weights-of";

/*
 * A whole figure of the generator in the game's renderer (ADR-0132 E4): Mori's skin sewn to his head, his hands, shirt, boots, trousers and apron on chains.
 * `whole-figure.glb` is his file as it is built, written by `tools/blender/garments/test/test_whole.py --zapisz`; the same test, run by hand, says when it
 * is no longer what the generator builds. What the game reads of its look: `whole-figure-look.test.ts`.
 */

const FILE = (readFileSync as (u: URL) => Uint8Array<ArrayBuffer>)(new URL("./whole-figure.glb", import.meta.url));
/** ADR-0132, "Wartości": the whole figure, the body in its clothes and the hands (2126 there, parted at the wrist a little elsewhere). */
const [WHOLE, CLOTHED, HANDS] = [20_000, 9500, 2134];
/** A hand or a forearm in the body or the clothes (m), ADR-0132; measured 0 at 30 frames a second but for 1.5 mm as he starts to fall from a run; at 60 that one frame puts the right hand up to 23 mm in the trousers, on the donor's body too (28.12). */
const DEEP = 0.01;
/** How far from the floor the lower boot's sole may be (m), ADR-0132. */
const FLOOR = 0.02;

const URLS = { url: "whole-figure.glb" };
const stage = fingerStage(() => 999 as EntityId, { civilian: URLS, ganger: URLS } as unknown as Parameters<typeof fingerStage>[1], 12);
type Id = Parameters<typeof stage.views.move>[0];
/** One of the figure as the game has him in the street, and one who fights with bare fists. */
const [HE, BRAWLER] = [1 as Id, 2 as Id];
const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };
const meshesOf = (id: Id): AbstractMesh[] => stage.scene.meshes.filter((m) => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
let meshes: AbstractMesh[] = [];
const arms = new Map<Id, ArmClearance>();
const rig = (id: Id) => stage.views.rigOf(id)!;
const bone = (name: string, id: Id = HE): TransformNode => stage.scene.getTransformNodeByName(`e${id}-m-${name}`)!;
const part = (name: string): AbstractMesh => meshes.find((m) => m.name.endsWith(name))!;

beforeAll(async () => {
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(FILE).buffer) }));
  const spawn = (id: Id, view: unknown): void => stage.views.spawn(id, view as Parameters<typeof stage.views.spawn>[1], STAND);
  spawn(HE, { kind: "npc", preset: "civilian" });
  spawn(BRAWLER, { kind: "enemy", preset: "ganger" });
  stage.views.setAppearance(BRAWLER, FISTS);
  await stage.ready();
  meshes = meshesOf(HE);
  for (const id of [HE, BRAWLER]) arms.set(id, ArmClearance.of(meshesOf(id), `e${id}-m-`));
});
afterAll(() => {
  vi.unstubAllGlobals();
  stage.scene.getEngine().dispose();
});

const at = new Map<Id, number>();
const play = (id: Id, doing: Partial<Transform>, frames: number, each?: (i: number) => void): void => {
  for (let i = 0; i < frames; i++) {
    const z = (at.get(id) ?? 0) + (doing.speed ?? 0) / 30;
    at.set(id, z);
    stage.cam.set(0, 1.6, z - 4);
    stage.views.move(id, { ...STAND, position: { x: 0, y: 0, z }, ...doing } as Transform);
    stage.views.update(1 / 30);
    each?.(i);
  }
};
/** The deepest a hand or a forearm was in anything, looked at every `every` frames, and where. */
const deepest = (id: Id, doing: Partial<Transform>, frames: number, every: number): { depth: number; where: string } => {
  const seen = { depth: 0, where: "" };
  play(id, doing, frames, (i) => {
    if (i % every > 0) return;
    const now = arms.get(id)!.read();
    for (const k of ["hand", "fore"] as ArmPart[]) for (const r of now[k]) if (r.depth > seen.depth) Object.assign(seen, { depth: r.depth, where: `${r.of} in ${r.into}, frame ${i}` });
  });
  return seen;
};
/** Where the engine draws the points of a mesh now. */
const drawn = (m: AbstractMesh): Vector3[] => {
  m.computeWorldMatrix(true);
  m.skeleton!.prepare(true);
  const at = m.getPositionData(true, true)!;
  return Array.from({ length: at.length / 3 }, (_, v) => Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), m.getWorldMatrix()));
};
/** How high the lowest point of the boots is over the floor now (m). */
const sole = (): number => Math.min(...drawn(part("Ubranie_15_buty")).map((p) => p.y));

/** Each corner's bones and weights, eight at most; the room its clothes give way in taken out (`cloth-room.ts`). */
const weightsOf = (m: AbstractMesh): [string, number][][] => {
  const rows = ([[VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind], [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind]] as const).map(([j, w]) => [m.getVerticesData(j), w === VertexBuffer.MatricesWeightsKind ? plain(m) : m.getVerticesData(w)] as const);
  return Array.from({ length: m.getTotalVertices() }, (_, v) =>
    rows.flatMap(([j, w]) => (j && w ? [0, 1, 2, 3].filter((k) => w[v * 4 + k]! > 0).map((k): [string, number] => [normaliseBoneName(m.skeleton!.bones[j[v * 4 + k]!]!.name), w[v * 4 + k]!]) : [])),
  );
};

describe("a whole figure of the generator, its file", () => {
  it("has the bones the rig drives and both hands' fingers", () => {
    expect(skeletonProblem(meshes[0]!.parent as TransformNode, `e${HE}-m-`)).toBeNull();
    const found = findHumanoidBones(stage.scene.transformNodes, `e${HE}-m-`);
    expect(Object.keys(found)).toHaveLength(9);
    for (const s of ["L", "R"]) for (const f of ["Hand", "Foot", "ToeBase", ...["Thumb", "Index", "Middle", "Ring", "Little"].flatMap((n) => [1, 2, 3].map((k) => `${n}${k}`))]) expect(bone(`J_Bip_${s}_${f}`), `${s} ${f}`).toBeTruthy();
  });

  it("stays in the triangles of the card: the whole, the clothed body and the hands", () => {
    const count = (m: AbstractMesh): number => m.getTotalIndices() / 3;
    const skin = part("Body_primitive0");
    const hand = weightsOf(skin).map((w) => w.reduce((sum, [b, k]) => sum + (/hand|thumb|index|middle|ring|little/.test(b) ? k : 0), 0) > 0.5);
    const at = skin.getIndices()!;
    let hands = 0;
    for (let i = 0; i < at.length; i += 3) if (hand[at[i]!] && hand[at[i + 1]!] && hand[at[i + 2]!]) hands++;
    const clothes = meshes.filter((m) => m.name.includes("Ubranie_"));
    expect(clothes).toHaveLength(4);
    expect(hands).toBeGreaterThan(2000);
    expect(hands).toBeLessThanOrEqual(HANDS);
    expect(count(skin) - hands + clothes.reduce((sum, m) => sum + count(m), 0)).toBeLessThanOrEqual(CLOTHED);
    expect(meshes.reduce((sum, m) => sum + count(m), 0)).toBeLessThanOrEqual(WHOLE);
  });

  it("holds each point whole by four bones at most, the apron's sheet on chains by eight", () => {
    for (const m of meshes) {
      const rows = weightsOf(m);
      expect(Math.max(...rows.map((r) => r.length)), m.name).toBeLessThanOrEqual(m.name.endsWith("fartuch") ? 8 : 4);
      const sums = rows.map((r) => r.reduce((sum, [, w]) => sum + w, 0));
      expect(Math.max(...sums.map((s) => Math.abs(s - 1))), m.name).toBeLessThan(1e-4);
    }
    // The dent is told in four weights: the sheet on eight has none written into them and stays stiff.
    const [sheet, more] = [VertexBuffer.MatricesWeightsKind, VertexBuffer.MatricesWeightsExtraKind].map((k) => part("Ubranie_30_fartuch").getVerticesData(k)!) as unknown as [ArrayLike<number>, ArrayLike<number>];
    for (let v = 0; v < sheet.length; v += 4) expect([0, 1, 2, 3].reduce((sum, k) => sum + sheet[v + k]! + more[v + k]!, 0)).toBeCloseTo(1, 4);
    const shirt = part("Ubranie_10_koszula").getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    expect(shirt[0]! + shirt[1]! + shirt[2]! + shirt[3]!).toBeGreaterThan(1.999);
  });

  it("has a boot on each foot, held by its own leg alone", () => {
    const boots = part("Ubranie_15_buty");
    const at = boots.getVerticesData(VertexBuffer.PositionKind)!;
    const seen = [new Set<string>(), new Set<string>()];
    weightsOf(boots).forEach((r, v) => r.forEach(([b]) => seen[at[v * 3]! < 0 ? 0 : 1]!.add(b)));
    for (const [k, s] of ["l", "r"].entries()) expect([...seen[k]!].sort()).toEqual([`${s}foot`, `${s}lowerleg`, `${s}toebase`]);
  });

  it("the head's skin and the body's are one at the neck: the same places, normals and weights, from the throat round to the nape", () => {
    const [head, skin] = [part("Face_primitive0"), part("Body_primitive0")];
    const [p, q] = [head, skin].map((m) => m.getVerticesData(VertexBuffer.PositionKind)!) as unknown as [ArrayLike<number>, ArrayLike<number>];
    const [n, o] = [head, skin].map((m) => m.getVerticesData(VertexBuffer.NormalKind)!) as unknown as [ArrayLike<number>, ArrayLike<number>];
    const [w, u] = [weightsOf(head), weightsOf(skin)];
    const key = (a: ArrayLike<number>, i: number): string => `${a[i * 3]},${a[i * 3 + 1]},${a[i * 3 + 2]}`;
    const there = new Map(w.map((_, i) => [key(p, i), i]));
    const round: number[] = [];
    u.forEach((mine, i) => {
      const j = there.get(key(q, i));
      if (j === undefined) return;
      // The sheet's egg gives a neck its own normals back, brought to length one again: the same but for the last bit (ADR-0142).
      for (const k of [0, 1, 2]) expect(Math.abs(o[i * 3 + k]! - n[j * 3 + k]!)).toBeLessThan(1e-6);
      expect(new Map(mine)).toEqual(new Map(w[j]));
      round.push((Math.atan2(q[i * 3]!, -q[i * 3 + 2]!) * 180) / Math.PI);
    });
    round.sort((a, b) => a - b);
    expect(round.length).toBeGreaterThan(20);
    // Aside, over the arms' joints, the belt is left out under the shirt.
    const gaps = round.map((a, i) => (i ? a - round[i - 1]! : a + 360 - round.at(-1)!));
    expect(Math.max(...gaps)).toBeLessThan(60);
  });
});

describe("a whole figure of the generator in the game's clips", () => {
  it("the arms are measured against the clothes the engine draws, the apron's sheet by all its eight bones", () => {
    play(HE, { speed: 5.5 }, 20);
    arms.get(HE)!.read();
    for (const m of meshes.filter((m) => m.name.includes("Ubranie_"))) {
      const [seen, there] = [arms.get(HE)!.pointsOf(m.name), drawn(m)];
      // Every point drawn: 439 of the trousers', whose top under the shirt is not (G-2110).
      expect(seen.size, m.name).toBeGreaterThan(400);
      expect([...seen.keys()].sort((a, b) => a - b), m.name).toEqual([...new Set(m.getIndices()!)].sort((a, b) => a - b));
      expect(Math.max(...[...seen].map(([v, p]) => Vector3.Distance(p, there[v]!))), m.name).toBeLessThan(1e-4);
    }
  });

  it.each([["standing", 0], ["walking", 1.4], ["running", 5.5]] as const)("%s: the hands out of the body and the clothes, the boots not in the floor", (_, speed) => {
    play(HE, { speed }, 30);
    const seen = deepest(HE, { speed }, 30, 3);
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
    const soles: number[] = [];
    play(HE, { speed }, 30, () => soles.push(sole()));
    expect(Math.min(...soles)).toBeGreaterThan(-FLOOR);
    // Standing all along and in every stride of a walk; between two steps the clip lifts today's figures 8 cm too, and a run has both feet up.
    if (speed < 5) expect(speed > 0 ? Math.min(...soles) : Math.max(...soles)).toBeLessThan(FLOOR);
  });

  it("his fingers bend: at ease a little, a brawler's in his fists far more", () => {
    const bent = (id: Id): number =>
      ["Index", "Middle", "Ring", "Little"].flatMap((f) => [1, 2, 3].map((k) => 2 * Math.acos(Math.min(1, Math.abs(bone(`J_Bip_R_${f}${k}`, id).rotationQuaternion!.w))))).reduce((a, b) => a + b, 0) * (180 / Math.PI);
    play(HE, {}, 30);
    play(BRAWLER, {}, 30);
    expect(bent(HE)).toBeGreaterThan(100);
    expect(bent(BRAWLER)).toBeGreaterThan(1.8 * bent(HE));
  });

  it("a straight: the hands out of the body and the clothes", () => {
    play(BRAWLER, {}, 30);
    startSwing(rig(BRAWLER), 0, 0.45, 0.22, { own: false });
    const seen = deepest(BRAWLER, {}, 30, 2);
    expect(rig(BRAWLER).swing).toBeNull();
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
  });

  it("falls dead from standing: the hands out of the body and the clothes", () => {
    const seen = deepest(BRAWLER, { unconscious: true, dead: true } as Partial<Transform>, 90, 3);
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
  });

  it("falls dead straight from a run: the hands out of the body and the clothes", () => {
    play(HE, { speed: 5.5 }, 60);
    const seen = deepest(HE, { unconscious: true, dead: true } as Partial<Transform>, 90, 3);
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
  });
});
