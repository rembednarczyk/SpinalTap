import type { ActivityId, ActivityOptions, EntityId } from "@seki/core";
import type { Mesh, Scene, TransformNode } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import { ACTIVITY_BLEND_SECONDS, type ActivityBlend, type ActivityProp, activityJoints, blendJoints, blendWeight, freshBlend, isCarry, isSeated, propsOf, setBlendTarget, stepBlend } from "./activity-poses";
import { ActivityProps, PROP_DRAW_DISTANCE, PROP_FIST, isLoad, phoneHoldOf } from "./activity-props";
import { applyActivityPose } from "./activity-rig";
import { handAtLips, layActivityClip, layCarryClip } from "./clips/activity-clips";
import { footUnder, levelToes, seatFeet, standOn } from "./clips/ground";
import { poseWake } from "./clips/wake-clip";
import { leaveBag } from "./carried-load";
import type { CharacterRig } from "./character-rig";
import { closeHand, gripFlat } from "./finger-pose";
import { seatHands } from "./hands-on-thighs";
import type { HumanoidRetarget } from "./model-rig";

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** Walking faster than this (m/s) holds an activity's pose out. */
const MOVING = 0.6;

/**
 * How long arms take down from an activity into the walk (s), slower than the body goes (`ACTIVITY_BLEND_SECONDS`):
 * with it a hand came from the ear to the hip in a third of a second, 25 cm in a frame, and the elbow through the chest (G-2096).
 * From a lap they go with the body: left behind, they went 12 cm in a frame against a figure getting up.
 */
const ARMS_DOWN_SECONDS = 1.6;

interface HeldProp {
  readonly kind: ActivityProp;
  readonly node: TransformNode;
  readonly meshes: Mesh[];
  readonly tip: Mesh | null;
  readonly hand: "left" | "right" | null;
  /** The imported model's hand it sits in, if moved there. */
  onModel: HumanoidRetarget | null;
}

interface Doing {
  readonly blend: ActivityBlend;
  props: HeldProp[];
  /** The activity the props were built for. */
  propsFor: ActivityId | null;
  /** No stool: the character sits on something of the scene (the metro bench, a bench of the map). */
  seated: boolean;
  /** The arms of the activity it was in last, on their way down: how far they are in it still (0..1), and the seconds into it. */
  readonly down: { activity: ActivityId | null; time: number; weight: number };
  /** 0 standing .. 1 walking, eased: a carrier's clip goes from its stand to its walk (ADR-0128). */
  stride: number;
}

/** Position of the camera, for the props' draw distance. */
export type CameraPosition = () => { readonly x: number; readonly y: number; readonly z: number };

/**
 * Activities of the characters (ADR-0040), a part behind the `BabylonRenderer` facade: the
 * blend from walking into an activity and between activities, the pose laid over the walk
 * animation each frame, and the things held (a cigarette with a glowing tip, a phone, a can,
 * a bowl, a broom, a stool to sit on). Poses are pure functions (activity-poses.ts).
 */
export class CharacterActivities {
  private readonly doing = new Map<EntityId, Doing>();
  /** Seconds into the first waking (decision of 17.12) of the characters in it: its own clip, outside the blend. */
  private readonly waking = new Map<EntityId, number>();
  private readonly props: ActivityProps;

  constructor(
    scene: Scene,
    materials: ToonMaterials,
    private readonly camera: CameraPosition,
  ) {
    this.props = new ActivityProps(scene, materials);
  }

  /** The character now does `activity` (null: back to walking and standing). */
  set(id: EntityId, activity: ActivityId | null, options: ActivityOptions = {}): void {
    if (activity === "wake") {
      if (!this.waking.has(id)) this.waking.set(id, 0);
      return;
    }
    this.waking.delete(id);
    let d = this.doing.get(id);
    if (!d) {
      if (activity === null) return;
      d = { blend: freshBlend(), props: [], propsFor: null, seated: options.seat === "scene", down: { activity: null, time: 0, weight: 0 }, stride: 0 };
      this.doing.set(id, d);
    }
    // From a bench to a doorway (or back) before the last activity has blended out: the stool follows the new place.
    const seated = options.seat === "scene";
    if (activity !== null && seated !== d.seated) {
      d.seated = seated;
      this.dropProps(d);
    }
    setBlendTarget(d.blend, activity);
  }

  /**
   * Those already sitting where `seat` finds a seat of the scene drop their stool: a seat drawn after they sat down
   * (the loungers before Centrum Kultury are made only as the eye comes near, ADR-0111 stage 3a).
   */
  seatOnScene(seat: (id: EntityId) => boolean): void {
    for (const [id, d] of this.doing) {
      const a = d.blend.target;
      if (d.seated || a === null || !isSeated(a) || !seat(id)) continue;
      d.seated = true;
      this.dropProps(d);
    }
  }

  /** What the character is doing now (debug and tests). */
  activityOf(id: EntityId): ActivityId | null {
    return this.waking.has(id) ? "wake" : (this.doing.get(id)?.blend.target ?? null);
  }

  /** Seconds into the first waking of the character, null when it is not waking. */
  wakeOf(id: EntityId): number | null {
    return this.waking.get(id) ?? null;
  }

  get count(): number {
    return this.doing.size;
  }

  /** Drops a character's activity and its props, before its rig (or its model) goes. */
  forget(id: EntityId): void {
    this.waking.delete(id);
    const d = this.doing.get(id);
    if (!d) return;
    this.dropProps(d);
    this.doing.delete(id);
  }

  clear(): void {
    for (const id of [...this.doing.keys()]) this.forget(id);
    this.waking.clear();
  }

  /**
   * One frame of a character, right after `animateRig`: eases the blend and lays the pose over
   * the walk. `retarget` is the imported model dressed over the rig, if any.
   */
  apply(id: EntityId, rig: CharacterRig, speed: number, dt: number, retarget: HumanoidRetarget | null, clock = dt): void {
    const waking = this.waking.get(id);
    if (waking !== undefined) {
      this.waking.set(id, waking + dt);
      poseWake(rig, waking + dt);
      return;
    }
    const d = this.doing.get(id);
    if (!d) return;
    const b = d.blend;
    const moving = speed > MOVING;
    // A carrier keeps the load on the move (ADR-0128); the other activities blend out into the walk.
    const showing = stepBlend(b, dt, moving && !isCarry(b.target ?? b.current), clock);
    const ease = Math.min(1, dt / ACTIVITY_BLEND_SECONDS);
    d.stride += ((moving ? 1 : 0) - d.stride) * ease;
    const joints = blendJoints(b);
    const w = blendWeight(b);
    // Walking with a load the walk keeps the legs: the procedural pose only where the carrier stands.
    const arms = lowerArms(d, dt, clock, showing);
    const still = arms > 0 && showing && d.down.activity === b.current;
    if (arms > 0 && !still) layArms(rig, d.down.activity!, d.down.time, arms);
    const own = still ? Math.max(w, arms) : w;
    const before = footUnder(rig);
    applyActivityPose(rig, joints ?? zeroJoints, showing && joints ? w * (isCarry(b.current) ? 1 - d.stride : 1) : 0, showing && joints ? own * (isCarry(b.current) ? 1 - d.stride : 1) : 0);
    // The activity's Mixamo clip over its pose (ADR-0090), as it blends in from the walk or the one before.
    if (showing) layClips(rig, b, w, own, d.stride);
    if (showing) holdThings(rig, b, w, retarget);
    // Off the lap before the thighs drop from under the hands.
    const seat = showing ? w * w * seatedShare(b) : 0;
    if (seat > 0) seatHands(rig, seat);
    // A load on the move leaves the legs to the walk.
    if (showing && rig.dying === null) groundFeet(rig, before, w * (isCarry(b.current) ? 1 - d.stride : 1), w > 0 && seatedShare(b) > 0);
    rig.doing = showing ? doingOf(d.blend) : [];
    if (!showing && arms <= 0) {
      // A frame that moves no time (a frozen game on the simulation's clock, ADR-0128) cannot have blended it out: a new one waits to blend in.
      if (dt > 0 || d.blend.target === null) this.forget(id);
      return;
    }
    this.updateProps(d, rig, retarget);
  }

  private updateProps(d: Doing, rig: CharacterRig, retarget: HumanoidRetarget | null): void {
    const b = d.blend;
    // A thing in the hand goes away as the hand comes down with it, not up at the ear.
    const held = isCarry(d.down.activity) || (d.down.activity !== null && isSeated(d.down.activity)) ? 0 : d.down.weight;
    const wanted = b.weight > 0.5 ? b.current : held > 0.5 ? d.down.activity : null;
    if (wanted !== d.propsFor) {
      this.dropProps(d);
      d.propsFor = wanted;
      const kinds = wanted ? propsOf(wanted).filter((k) => !(k === "stool" && d.seated)) : [];
      d.props = kinds.map((kind) => ({ ...this.props.build(kind, rig, rig.root.name), kind, onModel: null }));
    }
    const c = this.camera();
    const p = rig.root.position;
    const near = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) <= PROP_DRAW_DISTANCE;
    for (const h of d.props) {
      if (h.node.isEnabled() !== near) h.node.setEnabled(near);
      if (!near) leaveBag(rig, h.node);
      if (retarget && h.hand === "right" && h.onModel !== retarget && this.props.holdOnModel(rig, h.node, h.kind, h.meshes, retarget)) h.onModel = retarget;
      // A load is placed between the hands only where it is drawn (G-1401: three world matrices a frame).
      if (near && isLoad(h.kind)) this.props.holdLoad(rig, h.node, h.kind);
      // The cigarette glows as the hand brings it to the lips (the smoking clip's drags).
      this.props.update(rig, h.kind === "stool" ? h.node : null, h.tip, h.tip ? 0.35 + 0.65 * handAtLips(rig) : 0);
    }
  }

  private dropProps(d: Doing): void {
    for (const h of d.props) {
      h.onModel?.release(h.node);
      h.node.dispose(false, false);
    }
    d.props = [];
    d.propsFor = null;
  }
}

/** Moves the arms of the last activity down by a frame, or keeps up with the one it is in; how far they are in it still, eased. */
const lowerArms = (d: Doing, dt: number, clock: number, showing: boolean): number => {
  const { blend: b, down } = d;
  if (showing && !isCarry(b.current) && b.weight >= (b.current === down.activity || down.weight <= 0 ? down.weight : 1)) [down.activity, down.time, down.weight] = [b.current, b.time, b.weight];
  else {
    down.weight = Math.max(0, down.weight - dt / (down.activity !== null && isSeated(down.activity) ? ACTIVITY_BLEND_SECONDS : ARMS_DOWN_SECONDS));
    down.time = b.current === down.activity ? b.time : down.time + clock;
  }
  return smoothstep(down.weight);
};

/** The arms alone of an activity already left. */
const layArms = (rig: CharacterRig, activity: ActivityId, t: number, w: number): void => {
  applyActivityPose(rig, activityJoints(activity, t), 0, w);
  layActivityClip(rig, activity, t, 0, w);
};

/** The clips of the blend over its pose: the current activity's, its arms `arms` of the way, and a load still fading out of the hands. */
const layClips = (rig: CharacterRig, b: ActivityBlend, w: number, arms: number, stride: number): void => {
  const cross = smoothstep(b.cross);
  if (isCarry(b.current)) layCarryClip(rig, b.current, b.time, w * cross, stride);
  else layActivityClip(rig, b.current, b.time, w * cross, arms * cross);
  if (cross < 1 && isCarry(b.from)) layCarryClip(rig, b.from, b.fromTime, w * (1 - cross), stride);
};

/**
 * The activity's legs and hips put the boots on the ground (ADR-0132 E7): laid for the rig's own shoes, they had the soles of
 * most of the cast 2 to 4 cm in it. The hips and the legs alone move, `w` of the way; the arms keep the turns they have.
 */
const groundFeet = (rig: CharacterRig, before: number, w: number, seated: boolean): void => {
  if (w < 1e-3) return;
  if (seated) seatFeet(rig, before, w);
  else standOn(rig, before, w);
  levelToes(rig, 1);
};

/** How much of the blend's arms is a seated activity's. */
const seatedShare = (b: ActivityBlend): number => {
  const cross = smoothstep(b.cross);
  return (b.current !== null && isSeated(b.current) ? cross : 0) + (b.from !== null && isSeated(b.from) ? 1 - cross : 0);
};

/** The hands close on the things of the blend's activities (`PROP_FIST`, `phoneHoldOf`); one on a weapon or its fore-end keeps that. */
const holdThings = (rig: CharacterRig, b: ActivityBlend, w: number, model: HumanoidRetarget | null): void => {
  const cross = smoothstep(b.cross);
  const armed = rig.hands.hold.map((h) => h > 0);
  for (const [activity, share] of [[b.from, 1 - cross], [b.current, cross]] as const) {
    const phone = activity === "phone" && model ? phoneHoldOf(rig) : null;
    if (phone) gripFlat(rig, phone, w * share);
    const fist = activity && PROP_FIST[activity];
    if (!fist) continue;
    for (const side of [0, 1] as const) if (fist[side] > 0 && !armed[side]) closeHand(rig, side, fist[side], w * share);
  }
};

/** The activities of a blend that shape the pose now: the one blending out, the current one and the one asked for. */
const doingOf = (b: ActivityBlend): ActivityId[] => {
  if (b.weight <= 0 && b.target === null) return [];
  const all = [b.cross < 1 ? b.from : null, b.current, b.target];
  return [...new Set(all.filter((a): a is ActivityId => a !== null))];
};

/** Neutral joints for the last frame of a blend (only the channels the walk never sets are read). */
const zeroJoints = {
  armLX: 0,
  armLOut: 0,
  elbowL: 0,
  armRX: 0,
  armROut: 0,
  elbowR: 0,
  legLX: 0,
  legRX: 0,
  kneeL: 0,
  kneeR: 0,
  spread: 0,
  lean: 0,
  twist: 0,
  back: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
};
