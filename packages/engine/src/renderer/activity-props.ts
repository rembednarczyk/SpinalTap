import type { ActivityId } from "@seki/core";
import { Color3, type Mesh, MeshBuilder, Quaternion, type Scene, StandardMaterial, TransformNode, Vector3 } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import type { ActivityProp } from "./activity-poses";
import { BAG, CRATE, placeCrate, takeBag } from "./carried-load";
import type { CharacterRig } from "./character-rig";
import type { HumanoidRetarget } from "./model-rig";

/** Forearm plus hand over upper arm, from the humanoid build (0.305 s over 0.28 s). */
const HAND_REACH = 0.305 / 0.28;

/** How far each hand closes on the thing of an activity whose clip does not show it (the procedural poses'; G-2017), left then right. */
export const PROP_FIST: Partial<Readonly<Record<ActivityId, readonly [number, number]>>> = { drink: [0, 0.5], eat: [0.35, 0], sweep: [0.85, 0.85], carry_bag: [0, 0.8], carry_box: [0.12, 0.12] };

/**
 * How a model's right hand holds its phone (G-2032), in the forearm's axes from the wrist (-Y to the fingers, -X out of the palm, +Z to the
 * thumb), in metres. The phone's middle is for a hand whose `reach.palm` is `HAND` and goes with its size; the phone does not. Its back lies,
 * `LIFT` off, across the fingers bent as `FINGERS` (index to little); its screen looks at the eyes of one who types and at the ear of one who
 * talks. The thumb keeps the clip's movement over the screen, its root folded no further than `THUMB`: past that it goes into the screen.
 */
export const PHONE_HOLD = {
  HAND: 0.0553,
  MIDDLE: [-0.027, -0.108, 0],
  LIFT: 0.0054,
  WIDE: [0.29, 0.96, -0.06],
  SCREEN: [-0.89, 0.29, 0.36],
  FINGERS: [0.14, 0.2, 0.3, 0.32],
  THUMB: 0.5,
} as const;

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
  holdOnModel(node: TransformNode, kind: ActivityProp, meshes: readonly Mesh[], retarget: HumanoidRetarget): boolean {
    if (kind !== "phone") return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));
    const screen = new Vector3(...PHONE_HOLD.SCREEN).normalize();
    const long = Vector3.Cross(screen, new Vector3(...PHONE_HOLD.WIDE)).normalize();
    const [phone] = meshes;
    phone!.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(Vector3.Cross(long, screen), long, screen);
    phone!.position.set(...PHONE_HOLD.MIDDLE).scaleInPlace(retarget.reach.palm.length() / PHONE_HOLD.HAND).addInPlace(screen.scale(PHONE_HOLD.LIFT));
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
