import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor, Transform } from "@seki/core";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, FreeCamera, type Mesh, MeshBuilder, Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MoonShadow } from "../src/npr/moon-shadow";
import { SETTLE_FRAMES } from "../src/npr/shadow-maps";
import { ToonMaterials } from "../src/npr/toon-material";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { CharacterViews } from "../src/renderer/character-views";
import { type CharacterModelManifest, toonSourceOf } from "../src/renderer/model-library";
import { GAME_MODEL_FILES, disposeModelScenes, isGenerated, modelScene, serveModels } from "./game-models";
import { planThrow, struckTransform } from "./struck-plan";

/**
 * ADR-0079 E3b, stage 2 (docs/plany/odchudzanie-miasta.md): the moon shadow draws a figure only while it is in the square
 * the maps cover (6 to 28 m from the focus along the light's axes, and 3 m kept round it), in both maps; the rest always.
 */

/** Seen only by the moon camera: the main view does not count in the meshes' draws. */
const SHADOW_ONLY = 0x10000000;
const FAR = 28;
const KEPT = 3;
const HER = 1;
const NPC = 7;

const setup = (scene: Scene = new Scene(new NullEngine({ renderWidth: 320, renderHeight: 200, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 1 }))) => {
  const main = new FreeCamera("main", new Vector3(0, 30, -30), scene);
  main.setTarget(Vector3.Zero());
  scene.activeCamera = main;
  const shadow = new MoonShadow(scene, NIGHT_RIG, FAR, 256);
  const [right, up] = [Vector3.Right(), Vector3.Up()].map((v) => scene.getCameraByName("moon-camera")!.getDirection(v)) as [Vector3, Vector3];
  /** The point of the ground (y 0) at (x, y) along the light's axes. */
  const ground = (x: number, y: number): Vector3 => {
    const flat = new Vector3(up.x, 0, up.z).normalize();
    return right.scale(x).add(flat.scale(y / Vector3.Dot(flat, up)));
  };
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow,
    camera: { camera: { position: new Vector3(0, 4, 0) }, setHeldWeapon: () => undefined } as unknown as CameraRig,
    cameraTarget: () => HER,
    lift: () => 0,
    ragdolls: { ground: () => 0 },
  });
  const at = (p: Vector3, more: Partial<Transform> = {}): Transform => ({ position: { x: p.x, y: p.y, z: p.z }, yaw: 0, pitch: 0, speed: 0, ...more });
  const watched = new Map<AbstractMesh, number>();
  const watch = (m: AbstractMesh): void => {
    if (watched.has(m)) return;
    watched.set(m, 0);
    m.layerMask = SHADOW_ONLY;
    (m as Mesh).onBeforeRenderObservable.add(() => watched.set(m, watched.get(m)! + 1));
  };
  /** One frame with the shadow round `focus`; `near`: under a camera that looks down from 2 m over it. */
  const frame = (focus: Vector3 = Vector3.Zero(), near = false): void => {
    if (near) {
      main.position.copyFrom(focus).addInPlaceFromFloats(0, 2, 0);
      main.rotation.set(Math.PI / 2, 0, 0);
    }
    shadow.update(focus, near ? main : undefined);
    scene.render();
  };
  /** The draws of each of `meshes` in the next frame. */
  const draws = (meshes: readonly AbstractMesh[], focus?: Vector3, near = false): number[] => {
    meshes.forEach(watch);
    const before = meshes.map((m) => watched.get(m)!);
    frame(focus, near);
    return meshes.map((m, i) => watched.get(m)! - before[i]!);
  };
  const person = (p: Vector3, id = NPC): AbstractMesh[] => {
    views.spawn(id, { kind: "npc", preset: "civilian", umbrella: false }, at(p));
    return views.rigOf(id)!.meshes;
  };
  return { scene, shadow, views, ground, right, at, frame, draws, person };
};

const all = (n: number) => (d: readonly number[]) => d.length > 0 && d.every((k) => k === n);
const [ONCE, NEVER] = [all(1), all(0)];

/** Along each axis of the light, both ways. */
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

describe("a figure casts its shadow while it is in the square", () => {
  it("40 m towards a corner of the 28 m square: drawn once, though farther than the square's half", () => {
    const t = setup();
    const far = t.ground(1, 1).normalize().scale(40);
    const meshes = t.person(far);
    expect(far.length()).toBeGreaterThan(FAR + KEPT);
    for (let i = 0; i < SETTLE_FRAMES + 4; i++) expect(t.draws(meshes), `frame ${i}`).toSatisfy(ONCE);
  });

  it("past a side: drawn to 3 m over it, not beyond, walking as standing", () => {
    for (const [x, y] of SIDES) {
      const t = setup();
      const inside = t.person(t.ground(x * (FAR + KEPT - 0.1), y * (FAR + KEPT - 0.1)), 7);
      const outside = t.person(t.ground(x * (FAR + KEPT + 0.1), y * (FAR + KEPT + 0.1)), 8);
      const side = `side ${x},${y}`;
      // The first frames have every caster in one map, the later ones the moving casters in a map of their own.
      for (let i = 0; i < SETTLE_FRAMES + 4; i++) {
        expect(t.draws(inside), `${side}, frame ${i}: 0.1 m inside`).toSatisfy(ONCE);
        expect(t.draws(outside), `${side}, frame ${i}: 0.1 m outside`).toSatisfy(NEVER);
      }
      expect(t.shadow.settled).toBe(true);
    }
  });

  it("with the square at its smallest (6 m) 10 m off along the light's right is out, 9 m the edge", () => {
    const t = setup();
    const ids = [10, 9.1, 8.9].map((d, i) => t.person(t.ground(d, 0), 7 + i));
    for (let i = 0; i < SETTLE_FRAMES + 4; i++) {
      const drawn = ids.map((m) => t.draws(m, Vector3.Zero(), true));
      expect(t.shadow.coverage).toBe(12);
      expect(drawn[0], "10 m").toSatisfy(NEVER);
      expect(drawn[1], "9.1 m").toSatisfy(NEVER);
      expect(drawn[2], "8.9 m").toSatisfy(ONCE);
    }
  });

  it("walking, standing and walking again: the figures left out are counted out in every frame", () => {
    const t = setup();
    const inside = t.person(t.ground(FAR + KEPT - 0.6, 0), 7);
    const outside = t.person(t.ground(FAR + KEPT + 0.6, 0), 8);
    const block = MeshBuilder.CreateBox("block", { size: 4 }, t.scene);
    t.shadow.addStaticCaster(block);
    // 0.3 m to and fro: more than a texel of 0.22 m, so the square moves every frame and the figures stay on their side.
    const walk = (n: number) => {
      for (let i = 1; i <= n; i++) {
        const focus = t.right.scale(i % 2 ? 0.3 : 0);
        expect(t.draws(inside, focus)).toSatisfy(ONCE);
        expect(t.draws(outside, focus.add(t.right.scale(-0.3)))).toSatisfy(NEVER);
        // One map with everything: the statics' proxy too.
        expect(t.shadow.passMeshes).toBe(inside.length + 1);
      }
    };
    walk(4);
    for (let i = 0; i < 10; i++) {
      expect(t.draws(inside)).toSatisfy(ONCE);
      expect(t.draws(outside)).toSatisfy(NEVER);
    }
    expect(t.shadow.passMeshes).toBe(inside.length);
    walk(4);
  });

  it("the square goes with the focus: a figure left 50 m behind is out, one by the new focus in", () => {
    const t = setup();
    // Far along the up axis alone: the two axes must not change places, nor the middle stay at 0 on one.
    const there = t.ground(10, 45);
    const [here, by] = [t.person(Vector3.Zero(), 7), t.person(there, 8)];
    for (const [focus, atHome] of [[Vector3.Zero(), true], [there, false], [Vector3.Zero(), true]] as const) {
      for (let i = 0; i < SETTLE_FRAMES + 2; i++) {
        expect(t.draws(here, focus)).toSatisfy(atHome ? ONCE : NEVER);
        expect(t.draws(by, focus)).toSatisfy(atHome ? NEVER : ONCE);
      }
    }
  });

  it("the light's up axis counts the height: 20 m up a figure from past the near side is in, one from the middle at 60 m out", () => {
    const t = setup();
    const raised = (p: Vector3, y: number) => p.add(new Vector3(0, y, 0));
    const past = t.ground(0, -(FAR + KEPT + 5));
    const [below, above, high] = [t.person(past, 7), t.person(raised(past, 20), 8), t.person(raised(Vector3.Zero(), 60), 9)];
    for (let i = 0; i < SETTLE_FRAMES + 2; i++) {
      expect(t.draws(below)).toSatisfy(NEVER);
      expect(t.draws(above)).toSatisfy(ONCE);
      expect(t.draws(high)).toSatisfy(NEVER);
    }
  });

  it("walks into the square and out of it while it stands", () => {
    const t = setup();
    const meshes = t.person(t.ground(FAR + KEPT + 5, 0));
    for (let i = 0; i < 8; i++) t.frame();
    expect(t.draws(meshes)).toSatisfy(NEVER);
    t.views.move(NPC, t.at(t.ground(FAR, 0)));
    expect(t.draws(meshes)).toSatisfy(ONCE);
    t.views.move(NPC, t.at(t.ground(FAR + KEPT + 5, 0)));
    expect(t.draws(meshes)).toSatisfy(NEVER);
  });
});

describe("what is no figure on its feet is always drawn", () => {
  it("a big mesh with its middle out of the square and its edge in", () => {
    const t = setup();
    const car = MeshBuilder.CreateBox("metro-car", { width: 40, height: 3, depth: 3 }, t.scene);
    car.position.copyFrom(t.ground(FAR + KEPT + 10, 0));
    t.shadow.addCaster(car);
    for (let i = 0; i < SETTLE_FRAMES + 4; i++) expect(t.draws([car])).toEqual([1]);
  });

  it("a body on its ragdoll, also thrown out of the square", () => {
    const t = setup();
    const away = t.ground(FAR + KEPT + 15, 0);
    const meshes = t.person(away);
    expect(t.draws(meshes)).toSatisfy(NEVER);
    const thrown = planThrow({ speed: 16 });
    const there = (p: { x: number; y: number; z: number }) => ({ x: p.x + away.x, y: p.y, z: p.z + away.z });
    const plan = { ...thrown, track: thrown.track.map((k) => ({ ...k, at: there(k.at) })), hits: thrown.hits.map((h) => ({ ...h, at: there(h.at) })), rest: { ...thrown.rest, at: there(thrown.rest.at) } };
    t.views.move(NPC, struckTransform(plan, 0.2));
    t.views.update(1 / 30);
    const root = t.views.rigOf(NPC)!.root.position;
    expect(Math.abs(Vector3.Dot(root, t.right)), "the root goes with the hips").toBeGreaterThan(FAR + KEPT + 5);
    for (let i = 0; i < SETTLE_FRAMES + 4; i++) expect(t.draws(meshes)).toSatisfy(ONCE);
    // Up again and off the throw: a figure as any other.
    t.views.move(NPC, t.at(away));
    t.views.update(1 / 30);
    expect(t.draws(meshes)).toSatisfy(NEVER);
  });

  it("a weapon fallen from a dead hand: in the hand it goes with the figure, on the ground it is no one's", () => {
    const t = setup();
    const LOOK: AppearanceDescriptor = { weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" }, garments: {}, implants: [] };
    const away = t.at(t.ground(FAR + KEPT + 6, 0));
    t.views.spawn(NPC, { kind: "enemy", preset: "ganger" }, away);
    t.views.setAppearance(NPC, LOOK);
    const rig = t.views.rigOf(NPC)!;
    setWeaponDrawn(rig, true);
    for (let i = 0; i < 30; i++) t.views.update(1 / 30);
    const holder = t.scene.transformNodes.find((n) => n.name === "e7-hand-pistol" && !n.isDisposed())!;
    const pistol = holder.getChildMeshes(false).filter((m) => m.getTotalVertices() > 0);
    expect(holder.isDescendantOf(rig.root)).toBe(true);
    expect(t.draws(pistol)).toSatisfy(NEVER);
    t.views.move(NPC, { ...away, dead: true });
    for (let i = 0; i < 60; i++) t.views.update(1 / 30);
    expect(holder.parent).toBeNull();
    expect(t.draws(pistol)).toSatisfy(ONCE);
    expect(t.draws(rig.meshes)).toSatisfy(NEVER);
  });
});

describe("the models' shadows", () => {
  beforeAll(serveModels);
  afterEach(disposeModelScenes);

  const manifestOf = (url: string): CharacterModelManifest => ({ civilian: { url } });
  const loaded = async (views: CharacterViews): Promise<void> => {
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(views.modelCounts).toEqual({ dressed: 1, loading: 0 });
  };
  /** The meshes of the model on the character, by the material they had in the file. */
  const modelOf = (t: ReturnType<typeof setup>, id: number): { readonly mesh: AbstractMesh; readonly material: string }[] =>
    t.views.rigOf(id)!.root.getChildMeshes(false).flatMap((mesh) => {
      const texture = toonSourceOf(mesh)?.source.texture?.name;
      return texture && mesh.getTotalVertices() > 0 ? [{ mesh, material: texture.replace(/ \(Base Color\)$/, "") }] : [];
    });

  it("a model back from the pool goes with the figure that wears it now", async () => {
    const t = setup(modelScene());
    t.views.setCharacterModels(manifestOf("civilian.vrm"));
    const [near, far] = [Vector3.Zero(), t.ground(FAR + KEPT + 6, 0)];
    t.person(near);
    await loaded(t.views);
    const casting = () => modelOf(t, NPC).filter((m) => /_(SKIN|CLOTH)$/.test(m.material)).map((m) => m.mesh);
    const worn = casting();
    expect(t.draws(worn)).toSatisfy(ONCE);
    for (const [place, drawn] of [[far, NEVER], [near, ONCE]] as const) {
      t.views.despawn(NPC, false);
      t.person(place);
      expect(casting(), "the same model").toEqual(worn);
      expect(t.draws(worn)).toSatisfy(drawn);
    }
  });

  it.each(GAME_MODEL_FILES)("%s: the mouth, brows, lashes and eyes cast none, the face's skin, the hair and the clothes do", async (url) => {
    const t = setup(modelScene());
    t.views.setCharacterModels(manifestOf(url));
    t.person(Vector3.Zero());
    await loaded(t.views);
    const parts = modelOf(t, NPC);
    const of = (re: RegExp) => parts.filter((p) => re.test(p.material));
    for (const layer of ["FaceMouth", "FaceBrow", "FaceEyelash", "FaceEyeline", "EyeWhite", "EyeIris", "EyeHighlight"]) expect(of(new RegExp(layer)), layer).toHaveLength(isGenerated(url) ? 0 : 1);
    const face = of(/_(FACE|EYE)$/);
    if (!isGenerated(url)) expect(t.draws(face.map((p) => p.mesh))).toSatisfy(NEVER);
    const rest = parts.filter((p) => !face.includes(p));
    // The generator's file has the face's skin and the hands' under one material, the features painted on it.
    for (const kept of [...(isGenerated(url) ? [/(Face|Body)_00_SKIN$/] : [/Face_00_SKIN$/, /Body_00_SKIN$/]), /_HAIR(_\d+)?$/, /_CLOTH$/]) expect(rest.some((p) => kept.test(p.material)), `${kept}`).toBe(true);
    expect(rest.filter((p) => !p.mesh.isEnabled()).map((p) => p.material)).toEqual([]);
    expect(t.draws(rest.map((p) => p.mesh))).toSatisfy(ONCE);
  });
});
