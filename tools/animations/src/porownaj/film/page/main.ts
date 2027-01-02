/**
 * The page of the film of the trial (G-2252): the game's renderer plays the takes, as today or with every bone (as today `?ruch=dawny`), or
 * three.js the original, X Bot under the same clip at the same moment (`?oryginal`). `film.ts` drives it through `window.ruch`.
 */
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { type AppearanceDescriptor, ENEMY_TYPES, type EntityId, type Transform, type ViewDescriptor, WEAPON_CATALOG, appearanceOfEnemy } from "../../../../../../packages/core/src/index.ts";
import { Quaternion } from "../../../../../../packages/engine/src/babylon.ts";
import { BabylonRenderer, Stage } from "../../../../../../packages/engine/src/index.ts";
import { setWeaponDrawn } from "../../../../../../packages/engine/src/renderer/character-animation.ts";
import type { CharacterRig } from "../../../../../../packages/engine/src/renderer/character-rig.ts";
import { BODY_CLIPS } from "../../../../../../packages/engine/src/renderer/clips/body-clips.generated.ts";
import type { BodyClip } from "../../../../../../packages/engine/src/renderer/clips/body-clip.ts";
import { sampleBody } from "../../../../../../packages/engine/src/renderer/clips/body-sample.ts";
import { CROUCHING } from "../../kucanie.ts";
import { GOES, type Go } from "../../przejscia.ts";
import { FISTS, TAKES, UNARMED } from "../../takes.ts";
import type { Skin } from "../xbot.ts";
import { CAST_SIZE, type Mark, type Place, type Round, SIZE as HERS, type Shot, picturesOf } from "../shots.ts";

let random = 1;
Math.random = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296);
const params = new URLSearchParams(location.search);
const SIZE = params.has("obsada") ? CAST_SIZE : HERS;
const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
canvas.style.width = `${SIZE.width}px`;
canvas.style.height = `${SIZE.height}px`;
const nap = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const patiently = async (what: string, ready: () => boolean): Promise<void> => {
  for (let i = 0; !ready(); i++) {
    if (i > 3000) throw new Error(`${what}: brak odpowiedzi`);
    await nap(20);
  }
};

/** Whom a shot is of, as the game has them come. */
const viewOf = (who?: string): ViewDescriptor =>
  (!who ? { kind: "heroine" } : who === "guard" ? { kind: "enemy", preset: "corpo", look: 5 } : who === "ganger" || who === "corpo" ? { kind: "enemy", preset: who, look: 5 } : who.startsWith("look") ? { kind: "npc", preset: "civilian", look: Number(who.slice(4)), body: Number(who.slice(4)) % 2 ? "man" : "woman" } : { kind: "npc", preset: "civilian", cast: who }) as ViewDescriptor;

/** What they hold: a guard his own gun and clothes, Seki with a gun her pistol. */
const wornBy = (shot: Shot, take: Go): AppearanceDescriptor =>
  shot.who === "guard" ? appearanceOfEnemy(ENEMY_TYPES.tessen_guard) : take.armed ? { ...UNARMED, weapons: { ...UNARMED.weapons, secondary: WEAPON_CATALOG.unity9.look, active: "secondary" } } : take.fists ? FISTS : UNARMED;

/** How far the body goes round a joint (m): the skull with its hair round the head's, the skirt and the apron round a thigh's, the palm and the boot round the rest. */
const roundOf = (joint: string): number => (joint.endsWith("C_Head") ? 0.27 : /_(UpperLeg|LowerLeg)$/.test(joint) ? 0.16 : 0.09);

const game = async (models: object) => {
  const stage = new Stage(canvas, { reference: false, quality: (params.get("quality") ?? "high") as "high" });
  const renderer = new BabylonRenderer(stage, { world: [], farCity: false, fogScale: 0.35, cityKit: null, cityProps: null, detailTextures: null, fullMotion: params.get("ruch") !== "dawny" });
  for (const m of renderer.farCity.meshes) m.setEnabled(false);
  renderer.setWeather({ id: "clear", rain: 0, wetness: 0, cloud: 0.4, fog: 0, smog: 0 });
  renderer.loading.stepped = true;
  renderer.spawn(900, { kind: "block", size: { x: 80, y: 0.2, z: 80 }, material: "asphalt" }, { position: { x: 0, y: -0.1, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
  // Crouched, the feet go by lines half a metre apart on the ground: a slide shows against them.
  if (params.has("siatka")) {
    for (let i = -24; i <= 24; i++) {
      const line = (n: number, size: { x: number; y: number; z: number }, position: { x: number; y: number; z: number }): void => renderer.spawn(1000 + n, { kind: "block", size, material: "concrete" }, { position, yaw: 0, pitch: 0, speed: 0 });
      line(i + 24, { x: 24, y: 0.01, z: 0.02 }, { x: 0, y: -0.003, z: i / 2 });
      line(i + 124, { x: 0.02, y: 0.01, z: 24 }, { x: i / 2, y: -0.003, z: 0 });
    }
  }
  renderer.loading.setCharacterModels(models as never);
  stage.engine.setSize(SIZE.width, SIZE.height);
  renderer.playEffect({ kind: "time-of-day", daylight: 1, hour: 13 });
  const rigOf = (id: number): CharacterRig => (renderer as unknown as { characters: { rigOf(id: EntityId): CharacterRig } }).characters.rigOf(id as EntityId);
  let id = 0;
  /** Pictures of a shot from its first, and where the original is at each; `outline`: no pictures, but where the joints are at each. */
  return async (shot: Shot, outline = false): Promise<{ readonly pictures: string[]; readonly marks: (Mark | null)[]; readonly joints: Round[] }> => {
    const take: Go = [...TAKES, ...GOES, ...CROUCHING].find((x) => x.name === shot.take)!;
    if (id > 0) renderer.despawn(id, "unloaded");
    id++;
    random = 1;
    let x = 0;
    let z = -(take.before + shot.from) * (take.doing(-1).speed ?? 0);
    const at = (t: number): Transform => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0, ...take.doing(t, rigOf(id)) }) as Transform;
    renderer.spawn(id, viewOf(shot.who), at(-take.before));
    renderer.setAppearance(id, wornBy(shot, take));
    await patiently("model", () => renderer.stats.modelsLoading === 0);
    const rig = rigOf(id);
    if (!take.fists) setWeaponDrawn(rig, take.armed ?? false, true);
    const aim = (): void => {
      const point = ([aside, y, back]: Place) => ({ x: x + aside, y, z: z + back });
      renderer.rig.setReferenceView(point(shot.camera.from), point(shot.camera.to));
      renderer.frame(0);
      renderer.rig.camera.fov = shot.camera.fov;
    };
    const step = (t: number, dt: number): void => {
      const { speed = 0, yaw = 0 } = take.doing(t);
      const way = take.way ? yaw + take.way(t) : 0;
      x += Math.sin(way) * speed * dt;
      z += Math.cos(way) * speed * dt;
      renderer.updateTransform(id, at(t));
      renderer.frame(dt);
    };
    aim();
    // The camera goes along: left behind, it had one who runs up out of the reach of every bone, and they came back in the picture.
    for (let i = 1; i < take.before * 30; i++) {
      step(-take.before + i / 30, 1 / 30);
      aim();
    }
    // The first-person arms are the whole heroine, standing at the origin, till their own code has cut them, which this loop never lets go on.
    await nap(50);
    take.start?.(rig);
    const dt = 1 / 30 / shot.slow;
    for (let t = dt; t < shot.from; t += dt) step(t, dt);
    aim();
    if (!outline) {
      stage.scene.render();
      await patiently("shadery", () => stage.scene.isReady());
    }
    const [pictures, marks, joints]: [string[], (Mark | null)[], Round[]] = [[], [], []];
    const bones = outline ? rig.root.getDescendants(false) : [];
    for (let i = 0; i < picturesOf(shot); i++) {
      const t = shot.from + i * dt;
      step(t, dt);
      if (outline) {
        rig.root.computeWorldMatrix(true);
        // Parents come before their children, so each is told from this moment's.
        for (const n of bones) {
          const at = n.computeWorldMatrix(true).getTranslation();
          // The body's own: those of the springs stand far off it in some of the files.
          if (/-m-J_Bip_/.test(n.name)) joints.push([at.x, at.y, at.z - z, roundOf(n.name)]);
        }
        continue;
      }
      aim();
      stage.scene.render();
      pictures.push(canvas.toDataURL("image/jpeg", 0.92));
      const s = take.source(t, rig);
      if (!s || shot.who) {
        marks.push(null);
        continue;
      }
      const raw = sampleBody((BODY_CLIPS as unknown as Record<string, BodyClip>)[s.clip]!, s.t, shot.take === "chod" || shot.take === "bieg").chest;
      const turned = s.frame.chest.multiply(Quaternion.Inverse(raw));
      const hips = stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_C_Hips`)!.computeWorldMatrix(true).getTranslation();
      marks.push({ clip: s.clip, t: s.t, yaw: 2 * Math.atan2(turned.y, turned.w), x: hips.x, z: hips.z - z });
    }
    return { pictures, marks, joints };
  };
};

/** The leg of the game's heroine, hip to ankle (m): the original is as tall for it. */
const LEG = 0.82;
const original = async (skins: readonly Skin[], clips: Readonly<Record<string, { readonly url: string; readonly from: number }>>) => {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.setSize(SIZE.width, SIZE.height, false);
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb2c0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-3, 6, 3);
  sun.castShadow = true;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x6b7076 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const loader = new FBXLoader();
  const shown: THREE.SkinnedMesh[] = [];
  // The clips' files carry the bones alone, all the same: those of one, with X Bot's skin on them.
  const files = new Map<string, THREE.Group>();
  for (const [name, { url }] of Object.entries(clips)) files.set(name, await loader.loadAsync(url));
  const figure = [...files.values()][0]!;
  const bone = (name: string): THREE.Object3D => figure.getObjectByName(`mixamorig${name}`)!;
  for (const [i, skin] of skins.entries()) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(skin.at, 3));
    shape.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skin.index, 4));
    shape.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skin.weight, 4));
    shape.setIndex([...skin.faces]);
    shape.computeVertexNormals();
    const mesh = new THREE.SkinnedMesh(shape, new THREE.MeshStandardMaterial({ color: i === 0 ? 0xb9c4cc : 0x3c5a78, roughness: 0.7 }));
    mesh.bindMode = THREE.DetachedBindMode;
    mesh.bind(new THREE.Skeleton(skin.bones.map((b) => bone(b.name) as THREE.Bone), skin.bones.map((b) => new THREE.Matrix4().fromArray(b.inverse))), new THREE.Matrix4());
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    shown.push(mesh);
  }
  const holder = new THREE.Group();
  holder.add(figure);
  scene.add(holder);
  figure.updateMatrixWorld(true);
  const place = (name: string): THREE.Vector3 => bone(name).getWorldPosition(new THREE.Vector3());
  holder.scale.setScalar(LEG / (place("LeftUpLeg").distanceTo(place("LeftLeg")) + place("LeftLeg").distanceTo(place("LeftFoot"))));
  const mixer = new THREE.AnimationMixer(figure);
  const actions = new Map<string, THREE.AnimationAction>();
  for (const [name, file] of files) actions.set(name, mixer.clipAction(file.animations[0]!));
  /** One picture for each mark: the rig's left is -X and three's is +X, so x and the turn go over. */
  return (shot: Shot, marks: readonly (Mark | null)[]): string[] => {
    const camera = new THREE.PerspectiveCamera((shot.camera.fov * 180) / Math.PI, SIZE.width / SIZE.height, 0.05, 100);
    camera.position.set(-shot.camera.from[0], shot.camera.from[1], shot.camera.from[2]);
    camera.lookAt(-shot.camera.to[0], shot.camera.to[1], shot.camera.to[2]);
    return marks.map((m) => {
      for (const mesh of shown) mesh.visible = m !== null;
      if (m) {
        for (const [name, a] of actions) if (name !== m.clip) a.stop();
        actions.get(m.clip)!.play();
        mixer.setTime(clips[m.clip]!.from + m.t);
        holder.rotation.y = -m.yaw;
        holder.position.set(0, 0, 0);
        holder.updateMatrixWorld(true);
        const hips = place("Hips");
        holder.position.set(-m.x - hips.x, 0, m.z - hips.z);
        scene.updateMatrixWorld(true);
      }
      gl.render(scene, camera);
      return canvas.toDataURL("image/jpeg", 0.92);
    });
  };
};

let play: Awaited<ReturnType<typeof game>> | null = null;
let show: Awaited<ReturnType<typeof original>> | null = null;
const api = {
  async load(files: Parameters<typeof game>[0]): Promise<void> {
    play = await game(files);
  },
  async loadOriginal(...files: Parameters<typeof original>): Promise<void> {
    show = await original(...files);
  },
  shoot: (shot: Shot, outline?: boolean) => play!(shot, outline),
  shootOriginal: (shot: Shot, marks: readonly (Mark | null)[]): string[] => show!(shot, marks),
};
export type Ruch = typeof api;
declare global {
  interface Window {
    ruch?: Ruch;
  }
}
window.ruch = api;
