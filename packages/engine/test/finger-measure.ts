import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { AppearanceDescriptor, EntityId, Transform } from "@seki/core";
import { Quaternion, Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { readModelFile, serveModels } from "./game-models";

/** Measuring the fingers of the game's models (G-2017): how far each is bent from the file's own bind pose. */

export const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
export const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
/** The heroine with nothing in her hands (the prologue). */
export const BARE: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: {}, implants: [] };
export const STAND: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

export const fingerStage = (followed: EntityId = 999) => {
  serveModels();
  const scene = new Scene(new NullEngine());
  const cam = new Vector3(0, 1.6, -4);
  const acts = new CharacterActivities(scene, new ToonMaterials(scene), () => cam);
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: cam }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined, holdNothing: () => undefined } as unknown as CameraRig,
    cameraTarget: () => followed,
    lift: () => 0,
    pose: (id, rig, speed, dt, retarget, clock) => acts.apply(id, rig, speed, dt, retarget, clock),
  });
  views.setCharacterModels(GAME);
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

/** Degrees each finger is bent from the bind pose, its joints summed (the thumb's two outer ones): the left hand's thumb to little finger, then the right's. */
export const bentOf = (scene: Scene, id: EntityId, url: string): number[] =>
  (["L", "R"] as const).flatMap((s) =>
    FINGERS.map((f) =>
      (f === "Thumb" ? [2, 3] : [1, 2, 3]).reduce((sum, i) => {
        const bone = `J_Bip_${s}_${f}${i}`;
        const q = scene.getTransformNodeByName(`e${id}-m-${bone}`)!.rotationQuaternion!;
        const turned = Quaternion.Inverse(bindOf(url).get(bone)!).multiply(q);
        return sum + 2 * Math.acos(Math.min(1, Math.abs(turned.w))) * (180 / Math.PI);
      }, 0),
    ),
  );
