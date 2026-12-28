import type { ActivityId } from "@seki/core";
import { Color3, type Mesh, MeshBuilder, Quaternion, type Scene, StandardMaterial, TransformNode, Vector3 } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import type { ActivityProp } from "./activity-poses";
import { BAG, CRATE, placeCrate, takeBag } from "./carried-load";
import type { CharacterRig, Grip } from "./character-rig";
import { typesOnPhone } from "./clips/activity-clips";
import type { HumanoidRetarget } from "./model-rig";

/** Forearm plus hand over upper arm, from the humanoid build (0.305 s over 0.28 s). */
const HAND_REACH = 0.305 / 0.28;

/** How far each hand closes on the thing of an activity whose clip does not show it (the procedural poses'; G-2017), left then right. */
export const PROP_FIST: Partial<Readonly<Record<ActivityId, readonly [number, number]>>> = { drink: [0, 0.5], eat: [0.35, 0], sweep: [0.85, 0.85], carry_bag: [0, 0.8], carry_box: [0.12, 0.12] };

/** Where a phone lies in a model's right hand, and how the hand goes round it. */
export interface PhoneHold extends Grip {
  /** A spot of a hand whose `palmLength` is `HAND`, going with the hand's size, and the spot of the phone there, from its middle: across it, along it and out of its screen. */
  readonly hand: readonly [number, number, number];
  readonly phone: readonly [number, number, number];
  /** The ways across the phone and out of its screen. */
  readonly wide: readonly [number, number, number];
  readonly screen: readonly [number, number, number];
}

const HAND = 0.0553;
/**
 * How a model's right hand holds its phone (G-2032), in the forearm's axes from the wrist (-Y to the fingers, -X out of the palm, +Z to the
 * thumb), in metres: through neither the hand nor the head. One who types has it across the fingers, the screen before the eyes and the
 * thumb over it as the clip moves it. In a call the hand comes to the cheek nearer than a phone in the palm is thick: it holds the phone's
 * front edge between the thumb and the index finger, upright from the ear to the jaw, and the other fingers are the clip's.
 */
export const PHONE_HOLD = {
  typing: { hand: [-0.027, -0.108, 0], phone: [0, 0, -0.0054], wide: [0.29, 0.96, -0.06], screen: [-0.89, 0.29, 0.36], fingers: [0.14, 0.2, 0.3, 0.32], thumb: [[0, 0.5], [0, 1]] },
  call: { hand: [-0.0164, -0.0696, 0.0115], phone: [-0.0441, -0.0436, -0.0057], wide: [-0.032, 0.223, 0.974], screen: [-0.976, -0.215, 0.018], fingers: [0.21, null, null, null], thumb: [[0.03, 0.03], [0, 0]] },
} as const satisfies Readonly<Record<string, PhoneHold>>;
/** The hold of the clip a figure has on the phone. */
export const phoneHoldOf = (rig: CharacterRig): PhoneHold => PHONE_HOLD[typesOnPhone(rig) ? "typing" : "call"];

/** Beyond this distance from the camera the held things are not drawn (a few pixels each). */
export const PROP_DRAW_DISTANCE = 16;

/** A load the arms are laid for each frame (ADR-0128). */
export const isLoad = (kind: ActivityProp): boolean => kind === "crate" || kind === "bag";

/** Small things a character holds in an activity, built on demand and kept while it lasts. */
export class ActivityProps {
  private readonly ember: StandardMaterial;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
  ) {
    this.ember = new StandardMaterial("activity-ember", scene);
    this.ember.disableLighting = true;
    this.ember.emissiveColor = Color3.FromHexString("#ff6a1a");
  }

  /** The prop's node, posed in the hand (or under the hips), with its meshes. */
  build(kind: ActivityProp, rig: CharacterRig, name: string): { node: TransformNode; meshes: Mesh[]; tip: Mesh | null; hand: "left" | "right" | null } {
    const node = new TransformNode(`${name}-${kind}`, this.scene);
    const meshes: Mesh[] = [];
    let tip: Mesh | null = null;
    const box = (w: number, h: number, d: number, preset: Parameters<ToonMaterials["get"]>[0], x = 0, y = 0, z = 0): Mesh => {
      const m = MeshBuilder.CreateBox(`${name}-${kind}-${meshes.length}`, { width: w, height: h, depth: d }, this.scene);
      m.material = this.materials.get(preset);
      m.parent = node;
      m.position.set(x, y, z);
      m.isPickable = false;
      meshes.push(m);
      return m;
    };
    switch (kind) {
      case "cigarette": {
        box(0.012, 0.012, 0.08, "umeHair", 0, 0, 0.05);
        tip = MeshBuilder.CreateSphere(`${name}-ember`, { diameter: 0.018, segments: 4 }, this.scene);
        tip.material = this.ember;
        tip.parent = node;
        tip.position.set(0, 0, 0.092);
        tip.isPickable = false;
        meshes.push(tip);
        break;
      }
      case "phone":
        box(0.07, 0.14, 0.012, "gun", 0, -0.02, 0.03);
        break;
      case "can":
        box(0.065, 0.12, 0.065, "umbrella", 0, -0.02, 0.04);
        break;
      case "bowl":
        box(0.15, 0.06, 0.15, "umeJacket", 0, -0.01, 0.06);
        break;
      case "broom":
        box(0.03, 1.25, 0.03, "fixerJacket", 0, -0.35, 0);
        box(0.3, 0.12, 0.08, "umeHair", 0, -0.98, 0);
        break;
      case "stool":
        box(1, 1, 1, "metal");
        break;
      // The loads (ADR-0128): kit blocks, a crate and a paper bag on its handle, until a model of the props files.
      case "crate":
        box(CRATE.w, CRATE.h, CRATE.d, "fixerJacket");
        break;
      case "bag":
        box(BAG.w, BAG.h, BAG.d, "fixerSkin", 0, -BAG.drop - BAG.h / 2, 0);
        // Its handle, a loop up into the fist.
        for (const z of [-BAG.d / 5, BAG.d / 5]) box(0.008, BAG.drop, 0.012, "fixerJacket", 0, -BAG.drop / 2, z);
        box(0.01, 0.012, (BAG.d * 2) / 5 + 0.012, "fixerJacket");
        break;
    }
    const hand = kind === "stool" || isLoad(kind) ? null : kind === "bowl" ? "left" : "right";
    if (hand) {
      const elbow = hand === "left" ? rig.elbowL : rig.elbowR;
      node.parent = elbow;
      node.position.set(0, elbow.position.y * HAND_REACH, 0);
    } else node.parent = rig.root;
    // The broom hangs down from the fist, tipped forward towards the floor.
    if (kind === "broom") node.rotation.x = 0.5;
    return { node, meshes, tip, hand };
  }

  /** Moves a right-hand prop into an imported model's hand (it follows the rig forearm's turn). */
  holdOnModel(rig: CharacterRig, node: TransformNode, kind: ActivityProp, meshes: readonly Mesh[], retarget: HumanoidRetarget): boolean {
    if (kind !== "phone") return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));
    const hold = phoneHoldOf(rig);
    const screen = new Vector3(...hold.screen).normalize();
    const long = Vector3.Cross(screen, new Vector3(...hold.wide)).normalize();
    const wide = Vector3.Cross(long, screen);
    const [x, y, z] = hold.phone;
    const [phone] = meshes;
    phone!.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(wide, long, screen);
    phone!.position.set(...hold.hand).scaleInPlace(retarget.palmLength / HAND);
    phone!.position.subtractInPlace(wide.scale(x)).subtractInPlace(long.scale(y)).subtractInPlace(screen.scale(z));
    return retarget.holdInRightHand(node, Vector3.Zero());
  }

  /** Each frame: a crate before the belly, level (G-1399); a bag waits on the rig until its arm hangs (`hangBag`). */
  holdLoad(rig: CharacterRig, node: TransformNode, kind: ActivityProp): void {
    if (kind === "bag") takeBag(rig, node);
    else placeCrate(rig, node);
  }

  /** Each frame: the stool under the hips, the cigarette's glow (0.35 at rest .. 1 at the height of a drag). */
  update(rig: CharacterRig, stool: TransformNode | null, tip: Mesh | null, glow: number): void {
    if (stool) {
      const seat = Math.max(0.2, rig.legL.position.y + rig.body.position.y - 0.1);
      stool.position.set(0, seat / 2, rig.body.position.z);
      stool.scaling.set(0.42, seat, 0.4);
    }
    if (tip) tip.scaling.setAll(0.7 + 0.6 * glow);
  }
}
