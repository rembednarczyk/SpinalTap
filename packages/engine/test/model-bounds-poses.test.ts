import type { ActivityId, EntityId } from "@seki/core";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { type AbstractMesh, BoundingInfo, LoadAssetContainerAsync, type Mesh, type TransformNode, Vector3, VertexBuffer, loadGltfPlugin } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import { skinParts } from "../src/renderer/character-skin";
import { startStagger, startSwing } from "../src/renderer/characters";
import { type Doing, armScene } from "./arm-scene";
import { GAME, STAND } from "./finger-measure";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, readModelFile } from "./game-models";
import { planThrow, struckTransform } from "./struck-plan";

/**
 * A character at the edge of the screen: whatever it does, no mesh of it is left out that has a vertex in the picture
 * (G-2131), and the see-through ones are sorted as with the boxes Babylon measures itself, each file's by skinning all its
 * vertices (G-622).
 */

/** Who in the game wears each file. */
const WEARERS = { "seki.vrm": "seki", "civilian.vrm": "mei", "mori.vrm": "hana", "base-female.vrm": "ume", "ganger.vrm": "tetsu", "kaito.vrm": "kaito", "kurosawa.vrm": "kurosawa", "ripperdoc.vrm": "mori" };
/** The meshes a figure draws, at the least: the generator's files have eight, a VRoid one a mesh for each of its materials. */
const drawsOver = (cast: string, vroid: number): number => (Object.entries(WEARERS).some(([url, who]) => who === cast && isGenerated(url)) ? 7 : vroid);

type Dressed = Awaited<ReturnType<ReturnType<typeof armScene>["dressed"]>>;
interface Play {
  readonly begin?: (d: Dressed) => void;
  readonly doing: Doing | ((i: number) => Doing);
  /** The pictures looked at, frames from its start. */
  readonly at: readonly number[];
}

const [HIT, HARD] = [16, 30].map((speed) => planThrow({ speed, spin: 3 }));
const more = (of: object): Doing => ({ with: of as Doing["with"] & object });

/** What the easy room is for, faster than anyone of the game runs, and turning on the spot, which swings the hair. */
const AFOOT: Record<string, Play> = {
  standing: { doing: {}, at: [30, 60, 90] },
  walking: { doing: { speed: 1.4 }, at: [12, 16, 20, 24, 28] },
  "walking back": { doing: { speed: 1.4, way: [0, -1] }, at: [16, 24] },
  "walking aside": { doing: { speed: 1.4, way: [1, 0] }, at: [16, 24] },
  running: { doing: { speed: 7.5 }, at: [12, 15, 18, 21, 24, 27] },
  turning: { doing: { spin: 2.5 }, at: [10, 20, 30] },
  sitting: { doing: { activity: "sit" as ActivityId }, at: [15] },
  drinking: { doing: { activity: "drink" as ActivityId }, at: [15, 40, 70, 100] },
};

/** What carries a part the furthest off its place at rest, of all else the figures do (measured on every clip, 27.12). */
const PLAYS: Record<string, Play> = {
  kicking: { begin: (d) => startSwing(d.rig, 0, 0.35, 0.5, { move: "kick", own: true }), doing: more({ guard: 1 }), at: [6, 10, 12, 14] },
  struck: { begin: (d) => startStagger(d.rig, 0.7), doing: {}, at: [3, 8] },
  "knocked down": { begin: (d) => startStagger(d.rig, 5), doing: {}, at: [8, 14, 22, 40] },
  lying: { doing: more({ unconscious: true }), at: [10, 20, 45] },
  "hurt, crouching": { doing: more({ hurt: 1, crouch: 1 }), at: [15] },
  "behind a low wall": { doing: more({ crouch: 1, cover: { amount: 1, lateral: 0, low: true } }), at: [10, 30] },
  "on a ladder": { doing: more({ climb: 1 }), at: [10, 20] },
  "out of a car": { doing: (i) => more({ car: { act: "exit", t: i / 30, yaw: 0, seat: { x: 0.4, y: 0.33, z: 0 }, floor: 0 } }), at: [5, 12, 20, 28, 36] },
  "hit by a car": { doing: (i) => more(struckTransform(HIT!, i / 30)), at: [4, 10, 16, 22, 28, 40] },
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
  /** Its bones and their shares, four to a vertex: one set, two for a cloth on chains. */
  readonly by: readonly (readonly [joints: ArrayLike<number>, weights: ArrayLike<number>])[];
}
const skins = new WeakMap<AbstractMesh, Skin>();
/** Read once a mesh: a file's buffers are unpacked at every asking. */
const skinOf = (m: AbstractMesh): Skin => {
  const data = (kind: string) => m.getVerticesData(kind) ?? [];
  const skin = skins.get(m) ?? {
    own: [...new Set(m.getIndices()!)].filter((_, i) => i % STEP === 0),
    at: data(VertexBuffer.PositionKind),
    by: ([[VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind], [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind]] as const)
      .filter(([, weights]) => m.isVerticesDataPresent(weights))
      .map(([joints, weights]) => [data(joints), data(weights)]),
  };
  skins.set(m, skin);
  return skin;
};

/** The vertices of a mesh as its bones carry them, in its box's own frame: skinned here, as the card does it. */
const posed = (m: AbstractMesh): Vector3[] => {
  const { own, at, by } = skinOf(m);
  if (!m.skeleton) return own.map((v) => new Vector3(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]));
  const bones = m.skeleton.getTransformMatrices(m as Mesh);
  return own.map((v) => {
    const out = [0, 0, 0, 0];
    for (const [joints, weights] of by) {
      for (let k = v * 4; k < v * 4 + 4; k++) {
        for (let r = 0; r < 4; r++) {
          const b = joints[k]! * 16 + r;
          out[r]! += weights[k]! * (bones[b]! * at[v * 3]! + bones[b + 4]! * at[v * 3 + 1]! + bones[b + 8]! * at[v * 3 + 2]! + bones[b + 12]!);
        }
      }
    }
    return new Vector3(out[0]! / out[3]!, out[1]! / out[3]!, out[2]! / out[3]!);
  });
};

/** Works out where a node and all that hangs on it are now, from the top. */
const settle = (n: TransformNode): void => {
  n.computeWorldMatrix(true);
  for (const child of n.getChildTransformNodes(true)) settle(child);
};
/** A figure's meshes as they stand now. */
const asTheyStand = (rig: CharacterRig, meshes: AbstractMesh[]): AbstractMesh[] => {
  settle(rig.root);
  for (const skeleton of new Set(meshes.flatMap((m) => m.skeleton ?? []))) skeleton.prepare(true);
  return meshes;
};
const drawnNow = (d: Dressed): AbstractMesh[] => asTheyStand(d.rig, scene.look(d).meshes.filter((m) => m.getTotalVertices() > 0));
/** Tells how deep the figure's body's box is (m): 0.6 less in the easy room than in the wide one. */
const depthOf = (d: Dressed): (() => number) => {
  const body = scene.look(d).meshes.find((m) => /-m-Body_primitive/.test(m.name))!;
  return () => body.getBoundingInfo().maximum.z - body.getBoundingInfo().minimum.z;
};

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

/** In parts: a figure's whole round of them takes some 5 s. */
const FALLS = ["struck", "knocked down", "lying", "hit by a car"];
const ROUNDS = Object.values(WEARERS).flatMap((cast) => [
  { cast, round: "struck, thrown and lying", names: FALLS },
  { cast, round: "kicking, crouching and climbing", names: Object.keys(PLAYS).filter((name) => !FALLS.includes(name)) },
]);

it.each(ROUNDS)("$cast keeps within its meshes' boxes $round, and back on its feet in the smaller ones again (G-2131)", async ({ cast, names }) => {
  const d = await scene.dressed(cast);
  const keeps = (name: string): void => {
    const meshes = drawnNow(d);
    expect(meshes.length).toBeGreaterThan(drawsOver(cast, 8));
    expect([name, meshes.flatMap((m) => past(m, posed(m)))]).toEqual([name, []]);
  };
  const depth = depthOf(d);
  scene.go(d, {}, 1);
  const easy = depth();
  for (const name of names) {
    play(d, PLAYS[name]!, () => keeps(name));
    expect([name, Math.round((depth() - easy) * 1e4) / 1e4]).toEqual([name, 0.6]);
    // Only a fighter's blow runs out by itself.
    if (!d.rig.aiming) d.rig.swing = null;
    // To the first frame in the smaller ones, the move ended and eased out.
    for (let i = 0; i < 240 && depth() > easy + 0.3; i++) scene.go(d, {}, 1);
    expect([name, Math.round((depth() - easy) * 1e4) / 1e4]).toEqual([name, 0]);
    keeps(`${name}, and up again`);
  }
  scene.leave(d);
});

it.each(Object.values(WEARERS).concat("setsuko"))("%s stands, walks, runs, turns and goes about its day within the smaller boxes (G-2131)", async (cast) => {
  const d = await scene.dressed(cast);
  const depth = depthOf(d);
  scene.go(d, {}, 1);
  const easy = depth();
  for (const [name, does] of Object.entries(AFOOT)) {
    play(d, does, () => {
      expect(depth()).toBeCloseTo(easy, 5);
      expect([name, drawnNow(d).flatMap((m) => past(m, posed(m)))]).toEqual([name, []]);
    });
  }
  scene.leave(d);
});

it("a head has no more room aside than its figure's day takes (G-2131)", async () => {
  const d = await scene.dressed("mori");
  let left = Infinity;
  for (const does of Object.values(AFOOT)) {
    play(d, does, () => {
      const hair = drawnNow(d).find((m) => /-m-Body_primitive1$/.test(m.name))!;
      const [{ minimum, maximum }, points] = [hair.getBoundingInfo(), posed(hair).map((p) => p.x)];
      left = Math.min(left, maximum.x - Math.max(...points), Math.min(...points) - minimum.x);
    });
  }
  expect(left).toBeGreaterThan(0);
  expect(left).toBeLessThan(0.03);
  scene.leave(d);
});

const BUILT = { seki: { kind: "heroine" }, "a civilian with an umbrella": { kind: "npc", preset: "civilian" }, "an elder": { kind: "npc", preset: "elder" }, "a ganger": { kind: "enemy" } };
/** What swings a thing in the hand the furthest, of all that people do by day. */
const BUSY = Object.fromEntries((["phone", "smoke", "carry_box"] as const).map((activity): [string, Play] => [activity, { doing: { activity }, at: [10, 40, 80, 120] }]));
const car = (act: string): Play => ({ doing: (i) => more({ car: { act, t: i / 30, yaw: 0, seat: { x: 0.4, y: 0.33, z: 0 }, floor: 0 } }), at: [5, 12, 20, 28, 36, 48, 60] });

it.each(Object.entries(BUILT))("%s built of parts, till the file is there, keeps within its boxes (G-2131)", (_, view) => {
  const { stage } = scene;
  const id = 1 as EntityId;
  stage.views.setCharacterModels({});
  stage.views.spawn(id, view as never, STAND);
  const d = { id, rig: stage.views.rigOf(id)! } as Dressed;
  for (const [name, does] of Object.entries({ ...AFOOT, ...BUSY, ...PLAYS, "into a car": car("enter"), "thrown out": car("thrown"), "up off the road": car("getup") })) {
    play(d, does, () => {
      const parts = asTheyStand(d.rig, d.rig.root.getChildMeshes(false).filter((m) => skinParts(m as Mesh).length > 0));
      expect(parts.length).toBeGreaterThan(0);
      expect([name, parts.flatMap((m) => past(m, posed(m)))]).toEqual([name, []]);
    });
    scene.go(d, {}, 62);
  }
  scene.leave(d);
  stage.views.setCharacterModels(GAME);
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
  // Nor more room than what they hang on needs: standing, the body's leaves 0.1 m over a garment, the head's 0.35 ahead at most.
  scene.go(d, {}, 6);
  for (const m of drawnNow(d).filter((x) => made.some((end) => x.name.endsWith(`-${end}`)))) {
    const over = m.getBoundingInfo().maximum.subtract(posed(m).reduce((a, b) => Vector3.Maximize(a, b)));
    expect([m.name, over.y < 0.6, !/-(helmet|under)$/.test(m.name) || over.z < 0.6, over]).toEqual([m.name, true, true, over]);
  }
  const worn: Record<string, Play> = { running: AFOOT.running!, "hit hard by a car": { doing: (i) => more(struckTransform(HARD!, i / 30)), at: [10, 16, 22, 28] } };
  for (const name of ["kicking", "knocked down", "out of a car"]) worn[name] = PLAYS[name]!;
  for (const [name, does] of Object.entries(worn)) {
    play(d, does, () => expect([name, drawnNow(d).flatMap((m) => past(m, posed(m)))]).toEqual([name, []]));
  }
  scene.leave(d);
});

it.each(Object.entries(WEARERS))("%s: %s is drawn at the edges of the screen, each mesh with a vertex in it, sorted as with Babylon's own boxes", async (url, cast) => {
  const file = await LoadAssetContainerAsync(readModelFile(url), modelScene(), { pluginExtension: ".glb" });
  const babylons = new Map(file.meshes.filter((m) => m.skeleton).map((m) => [m.name, m.getBoundingInfo()]));
  const d = await scene.dressed(cast);
  for (const [name, does] of Object.entries({ running: AFOOT.running!, kicking: PLAYS.kicking! })) {
    play(d, { ...does, at: [12] }, () => {
      const pairs = drawnNow(d).flatMap((m) => {
        const own = babylons.get(m.name.replace(/^e\d+-m-/, ""));
        return own ? [{ m, own: new BoundingInfo(own.minimum, own.maximum, m.getWorldMatrix()), points: outermost(posed(m).map((p) => Vector3.TransformCoordinates(p, m.getWorldMatrix()))) }] : [];
      });
      expect(pairs.length).toBeGreaterThan(drawsOver(cast, 10));
      // Only see-through meshes are sorted: the generator's files have none, and their body and clothes share a box (`shareBodyBox`).
      expect(pairs.some(({ m }) => m.material!.needAlphaBlending())).toBe(!isGenerated(url));
      const at = d.rig.root.getAbsolutePosition().add(new Vector3(0, 0.9, 0));
      let [some, none] = [0, 0];
      for (let side = 0; side < 8; side++) {
        const from = at.add(new Vector3(Math.sin((side * Math.PI) / 4) * 4, 0.4, Math.cos((side * Math.PI) / 4) * 4));
        const order = (of: (p: (typeof pairs)[number]) => BoundingInfo) => pairs.map((p) => Vector3.Distance(of(p).boundingSphere.centerWorld, from));
        const [ours, babylonsOrder] = [order((p) => p.m.getBoundingInfo()), order((p) => p.own)];
        if (!isGenerated(url)) ours.forEach((x, i) => expect(x).toBeCloseTo(babylonsOrder[i]!, 5));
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
