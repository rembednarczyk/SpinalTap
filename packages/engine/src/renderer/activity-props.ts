import type { ActivityId } from "@seki/core";
import { Color3, type Mesh, MeshBuilder, type Scene, StandardMaterial, TransformNode, Vector3 } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import type { ActivityProp } from "./activity-poses";
import type { CharacterRig } from "./character-rig";
import type { HumanoidRetarget } from "./model-rig";

/** Forearm plus hand over upper arm, from the humanoid build (0.305 s over 0.28 s). */
const HAND_REACH = 0.305 / 0.28;

/**
 * How far each hand closes on the thing of an activity whose clip does not show it (the procedural
 * poses'; G-2017), left then right. A load is a block between the hands: they lie flat on its sides.
 */
export const PROP_FIST: Partial<Readonly<Record<ActivityId, readonly [number, number]>>> = {
  drink: [0, 0.5],
  eat: [0.35, 0],
  sweep: [0.85, 0.85],
  carry_bag: [0.1, 0.1],
  carry_box: [0.1, 0.1],
};

/** Beyond this distance from the camera the held things are not drawn (a few pixels each). */
export const PROP_DRAW_DISTANCE = 16;

/** The crate and the bag (m), before `holdLoad` stretches them across to the hands. */
const CRATE = { w: 0.42, h: 0.3, d: 0.32 } as const;
const BAG = { w: 0.4, h: 0.3, d: 0.2 } as const;
/** How far over the higher wrist the bag's top is (m). */
const LOAD_GRIP = 0.04;
/** The load's width over its own as the hands' gap gives it, at least and at most. */
const LOAD_SPAN = [0.6, 1.6] as const;
/** A load held in both hands, placed between them each frame (ADR-0128). */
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
      // The loads (ADR-0128): kit blocks between the hands, a crate and a paper bag, until a model of the props files.
      case "crate":
        box(CRATE.w, CRATE.h, CRATE.d, "fixerJacket");
        break;
      case "bag":
        box(BAG.w, BAG.h, BAG.d, "fixerSkin");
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
  holdOnModel(node: TransformNode, retarget: HumanoidRetarget): boolean {
    return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));
  }

  /**
   * Each frame: a load between the hands, turned with the figure. The hands hold its sides: it
   * spans the gap between the wrists, square to the line between them, its middle theirs (the
   * bag hangs from them, its top a little over their height). The clips hold them off the middle
   * (the crate's right hand lower, the bag on the left of the hips), so it follows the hands.
   */
  holdLoad(rig: CharacterRig, node: TransformNode, kind: ActivityProp): void {
    const inv = rig.root.computeWorldMatrix(true).clone().invert();
    const l = Vector3.TransformCoordinates(rig.wristL.computeWorldMatrix(true).getTranslation(), inv);
    const r = Vector3.TransformCoordinates(rig.wristR.computeWorldMatrix(true).getTranslation(), inv);
    const size = kind === "bag" ? BAG : CRATE;
    // The left hand holds an umbrella up (ADR-0041): the load hangs from the right one alone, square to the figure.
    if (rig.leftHold) {
      node.position.set(r.x, r.y + LOAD_GRIP - size.h / 2, r.z);
      node.rotation.y = 0;
      node.scaling.x = 1;
      return;
    }
    const mid = l.add(r).scale(0.5);
    if (kind === "bag") mid.y = Math.max(l.y, r.y) + LOAD_GRIP - size.h / 2;
    node.position.copyFrom(mid);
    const dx = r.x - l.x;
    const dz = r.z - l.z;
    node.rotation.y = Math.atan2(-dz, dx);
    node.scaling.x = Math.max(LOAD_SPAN[0], Math.min(LOAD_SPAN[1], Math.hypot(dx, dz) / size.w));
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
