import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId, Transform } from "@seki/core";
import { Quaternion, Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { readModelFile, serveModels } from "./game-models";

/** Measuring the fingers of the game's models (G-2017): how far each is bent from the file's own bind pose. */

export const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
/** What bends on a hand, as `BENDS_OF_HAND`: its bone and the joints of it. */
const BENDS = [["Thumb", [1]], ["Thumb", [2, 3]], ["Index", [1, 2, 3]], ["Middle", [1, 2, 3]], ["Ring", [1, 2, 3]], ["Little", [1, 2, 3]]] as const;
/** The name of value `i` of both hands' (`bentOf`, `rig.hands.fingers`). */
export const bendName = (i: number): string => `${i < BENDS.length ? "left" : "right"} ${["thumb's root", ...FINGERS][i % BENDS.length]}`;
export const STAND: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

export const fingerStage = (followed: () => EntityId, models = GAME, sheetReach = 0, dentReach = 16, fullMotion = true) => {
  serveModels();
  const scene = new Scene(new NullEngine());
  const cam = new Vector3(0, 1.6, -4);
  const acts = new CharacterActivities(scene, new ToonMaterials(scene), () => cam);
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: cam }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: followed,
    lift: () => 0,
    sheetReach,
    dentReach,
    fullMotion,
    pose: (id, rig, speed, dt, retarget, clock) => acts.apply(id, rig, speed, dt, retarget, clock),
  });
  views.setCharacterModels(models);
  const ready = async (): Promise<void> => {
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  };
  return { scene, acts, views, cam, ready };
};

const binds = new Map<string, Map<string, Quaternion>>();
/** The bones' own turns in the file, by name. */
const bindOf = (url: string): Map<string, Quaternion> => {
  let out = binds.get(url);
  if (!out) {
    const b = readModelFile(url);
    const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
    const { nodes } = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as { nodes: { name?: string; rotation?: [number, number, number, number] }[] };
    out = new Map(nodes.flatMap((n) => (n.name ? [[n.name, new Quaternion(...(n.rotation ?? [0, 0, 0, 1]))] as const] : [])));
    binds.set(url, out);
  }
  return out;
};

/** Degrees each of `BENDS_OF_HAND` is bent from the bind pose, its joints summed: the left hand's, then the right's. */
export const bentOf = (scene: Scene, id: EntityId, url: string): number[] =>
  (["L", "R"] as const).flatMap((s) =>
    BENDS.map(([f, joints]) =>
      joints.reduce((sum, i) => {
        const bone = `J_Bip_${s}_${f}${i}`;
        const q = scene.getTransformNodeByName(`e${id}-m-${bone}`)!.rotationQuaternion!;
        const turned = Quaternion.Inverse(bindOf(url).get(bone)!).multiply(q);
        return sum + 2 * Math.acos(Math.min(1, Math.abs(turned.w))) * (180 / Math.PI);
      }, 0),
    ),
  );

/** How far to the thumb's side of the hand's middle line its tip is, over the wrist to the middle knuckle: the left hand's, the right's. */
export const thumbsAside = (scene: Scene, id: EntityId): [number, number] => {
  const side = (s: "L" | "R"): number => {
    const bone = (name: string): TransformNode => scene.getTransformNodeByName(`e${id}-m-J_Bip_${s}_${name}`)!;
    const at = (n: TransformNode): Vector3 => n.computeWorldMatrix(true).getTranslation();
    const wrist = at(bone("Hand"));
    const hand = at(bone("Middle1")).subtract(wrist);
    const along = hand.normalizeToNew();
    const across = at(bone("Index1")).subtract(at(bone("Little1")));
    across.subtractInPlace(along.scale(Vector3.Dot(across, along))).normalize();
    const tip = bone("Thumb3").getChildren((n): n is TransformNode => "position" in n, true)[0]!;
    return Vector3.Dot(at(tip).subtract(wrist), across) / hand.length();
  };
  return [side("L"), side("R")];
};
