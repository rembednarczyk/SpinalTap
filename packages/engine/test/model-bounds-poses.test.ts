import type { ActivityId } from "@seki/core";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { type AbstractMesh, BoundingInfo, LoadAssetContainerAsync, type Mesh, Vector3, VertexBuffer, loadGltfPlugin } from "../src/babylon";
import { skinParts } from "../src/renderer/character-skin";
import { startStagger, startSwing } from "../src/renderer/characters";
import { type Doing, armScene } from "./arm-scene";
import { GAME_MODEL_FILES, disposeModelScenes, modelScene, readModelFile } from "./game-models";
import { planThrow, struckTransform } from "./struck-plan";

/**
 * A character at the edge of the screen: whatever it does, no mesh of it is left out that has a vertex in the picture
 * (G-2131), and the see-through ones are sorted as with the boxes Babylon measures itself, each file's by skinning all its
 * vertices (G-622).
 */

/** Who in the game wears each file. */
const WEARERS = { "seki.vrm": "seki", "civilian.vrm": "mei", "mori.vrm": "hana", "base-female.vrm": "ume", "ganger.vrm": "tetsu", "kaito.vrm": "kaito", "kurosawa.vrm": "kurosawa" };

type Dressed = Awaited<ReturnType<ReturnType<typeof armScene>["dressed"]>>;
interface Play {
  readonly begin?: (d: Dressed) => void;
  readonly doing: Doing | ((i: number) => Doing);
  /** The pictures looked at, frames from its start. */
  readonly at: readonly number[];
}

const HIT = planThrow({ speed: 16, spin: 3 });
const more = (of: object): Doing => ({ with: of as Doing["with"] & object });

/** What carries a part the furthest off its place at rest, of all the figures do (measured on every clip, 27.12). */
const PLAYS: Record<string, Play> = {
  sprinting: { doing: { speed: 6 }, at: [12, 15, 18, 21, 24] },
  kicking: { begin: (d) => startSwing(d.rig, 0, 0.35, 0.5, { move: "kick", own: true }), doing: more({ guard: 1 }), at: [6, 10, 12, 14] },
  struck: { begin: (d) => startStagger(d.rig, 0.7), doing: {}, at: [3, 8] },
  "knocked down": { begin: (d) => startStagger(d.rig, 5), doing: {}, at: [8, 14, 22, 40] },
  lying: { doing: more({ unconscious: true }), at: [10, 20, 45] },
  "hurt, crouching": { doing: more({ hurt: 1, crouch: 1 }), at: [15] },
  "behind a low wall": { doing: more({ crouch: 1, cover: { amount: 1, lateral: 0, low: true } }), at: [10, 30] },
  sitting: { doing: { activity: "sit" as ActivityId }, at: [15] },
  "on a ladder": { doing: more({ climb: 1 }), at: [10, 20] },
  "out of a car": { doing: (i) => more({ car: { act: "exit", t: i / 30, yaw: 0, seat: { x: 0.4, y: 0.33, z: 0 }, floor: 0 } }), at: [5, 12, 20, 28, 36] },
  "hit by a car": { doing: (i) => more(struckTransform(HIT, i / 30)), at: [4, 10, 16, 22, 28, 40] },
};

let scene: ReturnType<typeof armScene>;
let camera: FreeCamera;

beforeAll(async () => {
  await loadGltfPlugin();
  scene = armScene();
  await scene.warm();
  camera = new FreeCamera("edge", Vector3.Zero(), scene.stage.scene);
}, 20_000);
afterAll(() => {
  scene.stage.scene.getEngine().dispose();
  disposeModelScenes();
  vi.unstubAllGlobals();
});

/** Every so many of the vertices a mesh draws. */
const STEP = 12;
interface Skin {
  readonly own: readonly number[];
  readonly at: ArrayLike<number>;
  readonly joints: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
}
const skins = new WeakMap<AbstractMesh, Skin>();
/** Read once a mesh: a file's buffers are unpacked at every asking. */
const skinOf = (m: AbstractMesh): Skin => {
  const data = (kind: string) => m.getVerticesData(kind) ?? [];
  const skin = skins.get(m) ?? {
    own: [...new Set(m.getIndices()!)].filter((_, i) => i % STEP === 0),
    at: data(VertexBuffer.PositionKind),
    joints: data(VertexBuffer.MatricesIndicesKind),
    weights: data(VertexBuffer.MatricesWeightsKind),
  };
  skins.set(m, skin);
  return skin;
};

/** The vertices of a mesh as its bones carry them, in its box's own frame: skinned here, as the card does it. */
const posed = (m: AbstractMesh): Vector3[] => {
  const { own, at, joints, weights } = skinOf(m);
  if (!m.skeleton) return own.map((v) => new Vector3(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]));
  const bones = m.skeleton.getTransformMatrices(m as Mesh);
  return own.map((v) => {
    const out = [0, 0, 0, 0];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      for (let r = 0; r < 4; r++) {
        const b = joints[k]! * 16 + r;
        out[r]! += weights[k]! * (bones[b]! * at[v * 3]! + bones[b + 4]! * at[v * 3 + 1]! + bones[b + 8]! * at[v * 3 + 2]! + bones[b + 12]!);
      }
    }
    return new Vector3(out[0]! / out[3]!, out[1]! / out[3]!, out[2]! / out[3]!);
  });
};

/** The meshes as they stand now, all they hang on worked out. */
const asTheyStand = (meshes: AbstractMesh[]): AbstractMesh[] => {
  for (const skeleton of new Set(meshes.flatMap((m) => m.skeleton ?? []))) {
    for (const b of skeleton.bones) b.getTransformNode()?.computeWorldMatrix(true);
    skeleton.prepare(true);
  }
  for (const m of meshes) m.computeWorldMatrix(true);
  return meshes;
};
const drawnNow = (d: Dressed): AbstractMesh[] => asTheyStand(scene.look(d).meshes.filter((m) => m.getTotalVertices() > 0));

/** The figure built of parts, which the model stands for once it is there: it moves on underneath. */
const partsNow = (d: Dressed): AbstractMesh[] => asTheyStand(d.rig.root.getChildMeshes(false).filter((m) => skinParts(m as Mesh).length > 0));

/** How far (m, in the file's size) a mesh's vertices are past its box, by the mesh; nothing within a millimetre. */
const past = (m: AbstractMesh, points: readonly Vector3[]): string[] => {
  const { minimum: lo, maximum: hi } = m.getBoundingInfo();
  const off = Math.max(...points.flatMap((p) => [lo.x - p.x, lo.y - p.y, lo.z - p.z, p.x - hi.x, p.y - hi.y, p.z - hi.z]));
  return off > 0.001 ? [`${m.name} ${off.toFixed(2)}`] : [];
};

/** The outermost of the points, a few to a side: what comes into the picture first. */
const outermost = (points: readonly Vector3[]): Vector3[] =>
  [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => points.reduce((a, b) => (b.x * x + b.y * y + b.z * z > a.x * x + a.y * y + a.z * z ? b : a)))));

/** Runs a play from standing, `see` at each of its pictures. */
const play = (d: Dressed, { begin, doing, at }: Play, see: () => void): void => {
  scene.go(d, {}, 6);
  begin?.(d);
  for (let i = 0; i <= at.at(-1)!; i++) {
    scene.go(d, typeof doing === "function" ? doing(i) : doing, 1);
    if (at.includes(i)) see();
  }
};

it("has a wearer for every file of the game", () => {
  expect(Object.keys(WEARERS).sort()).toEqual(GAME_MODEL_FILES);
});

/** In two halves: a figure's whole round of them takes some 4 s. */
const FALLS = ["struck", "knocked down", "lying", "hit by a car"];
const ROUNDS = Object.values(WEARERS).flatMap((cast) => [
  { cast, round: "struck, thrown and lying", names: FALLS },
  { cast, round: "on its feet, sitting and climbing", names: Object.keys(PLAYS).filter((name) => !FALLS.includes(name)) },
]);

it.each(ROUNDS)("$cast keeps within its meshes' boxes $round (G-2131)", async ({ cast, names }) => {
  const d = await scene.dressed(cast);
  for (const name of names) {
    play(d, PLAYS[name]!, () => {
      const meshes = drawnNow(d);
      expect(meshes.length).toBeGreaterThan(8);
      const parts = partsNow(d);
      expect(parts.length).toBeGreaterThan(0);
      expect([name, [...meshes, ...parts].flatMap((m) => past(m, posed(m)))]).toEqual([name, []]);
    });
  }
  scene.leave(d);
});

const piece = (id: string, point: string, mesh: string) => ({ id, tint: "jacket-hebi", attachments: [{ point, mesh }] });
const HELMET = piece("helmet", "head", "helmet");

/** Who wears what is made for the figure as it is dressed, and the ends of those meshes' names. */
const CLOTHES = [
  { cast: "seki", worn: "a techwear jacket and a helmet", torso: piece("hebi_jacket", "chest", "jacket-techwear"), made: ["jacket-techwear", "jacket-techwear-rest", "helmet", "under", "shorts"] },
  { cast: "seki", worn: "a ballistic vest and a helmet", torso: piece("ballistic_vest", "chest", "vest-plate"), made: ["vest-plate", "helmet", "under"] },
  { cast: "fumiko", worn: "an apron", torso: null, made: ["apron"] },
  { cast: "tomo", worn: "a vest", torso: null, made: ["vest"] },
];

it.each(CLOTHES)("$cast in $worn, from other files or cut to the figure, keeps within the boxes (G-2131)", async ({ cast, torso, made }) => {
  const d = await scene.dressed(cast);
  if (torso) scene.stage.views.setAppearance(d.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso, head: HELMET }, implants: [] } as never);
  const missing = () => made.filter((end) => !scene.look(d).meshes.some((m) => m.name.endsWith(`-${end}`)));
  await vi.waitFor(() => expect(missing()).toEqual([]), { interval: 5 });
  for (const name of ["sprinting", "kicking", "knocked down", "lying", "on a ladder", "out of a car"]) {
    play(d, PLAYS[name]!, () => expect([name, drawnNow(d).flatMap((m) => past(m, posed(m)))]).toEqual([name, []]));
  }
  scene.leave(d);
});

it.each(Object.entries(WEARERS))("%s: %s is drawn at the edges of the screen, each mesh with a vertex in it, sorted as with Babylon's own boxes", async (url, cast) => {
  const file = await LoadAssetContainerAsync(readModelFile(url), modelScene(), { pluginExtension: ".glb" });
  const babylons = new Map(file.meshes.filter((m) => m.skeleton).map((m) => [m.name, m.getBoundingInfo()]));
  const d = await scene.dressed(cast);
  for (const name of ["kicking", "out of a car"]) {
    play(d, { ...PLAYS[name]!, at: [12] }, () => {
      const pairs = drawnNow(d).flatMap((m) => {
        const own = babylons.get(m.name.replace(/^e\d+-m-/, ""));
        return own ? [{ m, own: new BoundingInfo(own.minimum, own.maximum, m.getWorldMatrix()), points: outermost(posed(m).map((p) => Vector3.TransformCoordinates(p, m.getWorldMatrix()))) }] : [];
      });
      expect(pairs.length).toBeGreaterThan(10);
      const at = d.rig.root.getAbsolutePosition().add(new Vector3(0, 0.9, 0));
      let [some, none] = [0, 0];
      for (let side = 0; side < 8; side++) {
        const from = at.add(new Vector3(Math.sin((side * Math.PI) / 4) * 4, 0.4, Math.cos((side * Math.PI) / 4) * 4));
        const order = (of: (p: (typeof pairs)[number]) => BoundingInfo) => pairs.map((p) => Vector3.Distance(of(p).boundingSphere.centerWorld, from));
        const [ours, babylonsOrder] = [order((p) => p.m.getBoundingInfo()), order((p) => p.own)];
        ours.forEach((x, i) => expect(x).toBeCloseTo(babylonsOrder[i]!, 5));
        // The figure over each edge of the screen, a step at a time until it is out of it.
        for (const [across, up] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          for (let step = 0; step < 8; step++) {
            const turn = 0.35 + step * 0.1;
            camera.position.copyFrom(from);
            camera.setTarget(at);
            camera.rotation.y += across * turn * 1.6;
            camera.rotation.x += up * turn;
            const planes = Frustum.GetPlanes(camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true)));
            const inPicture = pairs.filter(({ points }) => points.some((p) => planes.every((plane) => plane.dotCoordinate(p) >= 0)));
            expect([name, side, inPicture.filter((p) => !p.m.isInFrustum(planes)).map((p) => p.m.name)]).toEqual([name, side, []]);
            if (inPicture.length > 0) some++;
            if (pairs.some((p) => !p.m.isInFrustum(planes))) none++;
          }
        }
      }
      // The steps go over the edge: the figure is in the picture on some and left out on others.
      expect(Math.min(some, none)).toBeGreaterThan(20);
    });
  }
  scene.leave(d);
});
