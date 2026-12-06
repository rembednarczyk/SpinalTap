import type { Transform } from "@seki/core";
import type { WallProbe } from "../body-lay";
import type { CharacterRig } from "../character-rig";
import { type Ragdoll, type RagdollMode, type RagdollWorld, advance, leadOf, ragdollOf } from "./drive";
import { type RigPose, capturePose, easeFrom, lyingWay, poseRig, yawAboutHips } from "./pose-rig";

/*
 * The ragdolls of the struck (ADR-0118 stage 2), a part behind `CharacterViews` (and so behind
 * `BabylonRenderer`'s facade): one per rig while the simulation has it on a throw, and on after its
 * death until it sinks. At most `bodies` run at once (ADR-0075 §4: 3 on phones, 6 on computers);
 * one more freezes the oldest running in its pose. Asleep ones do not count. Getting up, the rig
 * eases from the ragdoll's last pose into the get-up clip's over `GETUP_EASE`.
 */

export interface RagdollBudget {
  /** Ragdolls running at once. */
  readonly bodies: number;
  /** Passes of the rods each step. */
  readonly iterations: number;
}

export const RAGDOLLS_DESKTOP: RagdollBudget = { bodies: 6, iterations: 8 };

export interface RagdollsDeps {
  readonly ground?: (x: number, z: number) => number | null;
  readonly wall?: WallProbe;
  readonly budget?: RagdollBudget;
}

/**
 * Seconds the rig eases from the ragdoll into the get-up clip's first frame; and over how long the
 * clip, turned at first to lie the way the ragdoll lies, comes round to the simulation's facing.
 */
export const GETUP_EASE = 0.3;
const GETUP_TURN = 1;

interface Entry {
  readonly rd: Ragdoll;
  /** Getting up: the ragdoll's last pose, how long ago the clip took over and how far it was turned then. */
  from: RigPose | null;
  since: number;
  turn: number;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

const gettingUp = (t: Transform): boolean => t.struck?.up !== undefined && t.struck.t >= t.struck.up;
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** The rig on the ragdoll's particles, the hips where the picture has them on the track. */
const lay = (rig: CharacterRig, rd: Ragdoll): void => poseRig(rig, rd.p.pos, rd.build, rd.yaw, leadOf(rd));

export class Ragdolls {
  /** Oldest first (a map keeps the order things went in). */
  private readonly bodies = new Map<CharacterRig, Entry>();
  private readonly world: RagdollWorld;
  private readonly most: number;

  constructor(deps: RagdollsDeps) {
    const budget = deps.budget ?? RAGDOLLS_DESKTOP;
    this.most = budget.bodies;
    this.world = { iterations: budget.iterations, ...(deps.ground ? { ground: deps.ground } : {}), ...(deps.wall ? { wall: deps.wall } : {}) };
  }

  /** Ragdolls running now. */
  get running(): number {
    let n = 0;
    for (const e of this.bodies.values()) if (e.rd.mode === "live") n++;
    return n;
  }

  /** How `rig`'s ragdoll is (running, asleep, frozen over the budget), null without one. */
  modeOf(rig: CharacterRig): RagdollMode | null {
    return this.bodies.get(rig)?.rd.mode ?? null;
  }

  /**
   * After the clips posed `rig` for `t` (the old clip of the throw, `Transform.car`): a struck one
   * lies on its ragdoll's pose instead, and getting up eases from it into the clip. Off its throw
   * the ragdoll goes.
   */
  follow(rig: CharacterRig, t: Transform, dt: number): void {
    const s = t.struck;
    const e = this.bodies.get(rig);
    if (!s) {
      if (e) this.bodies.delete(rig);
      return;
    }
    if (gettingUp(t)) {
      if (e) this.easeUp(rig, e, dt);
      return;
    }
    const entry = e ?? this.start(rig, t);
    entry.rd.yaw = t.yaw;
    // A new one is where the plan has it now: its time runs from the next frame.
    advance(entry.rd, this.world, e ? dt : 0, s);
    this.keepBudget();
    lay(rig, entry.rd);
  }

  /** `rig` removed by the simulation while on its throw (dead): its ragdoll stays to lie on (made now if it had none). False when it is not on a throw. */
  keep(rig: CharacterRig, t: Transform): boolean {
    if (!t.struck || gettingUp(t)) return false;
    if (!this.bodies.has(rig)) this.start(rig, t);
    return true;
  }

  /** A dead one's ragdoll run on by `dt` and laid on its rig; false without one. */
  hold(rig: CharacterRig, dt: number): boolean {
    const e = this.bodies.get(rig);
    if (!e) return false;
    advance(e.rd, this.world, dt);
    this.keepBudget();
    lay(rig, e.rd);
    return true;
  }

  drop(rig: CharacterRig): void {
    this.bodies.delete(rig);
  }

  private start(rig: CharacterRig, t: Transform): Entry {
    const entry: Entry = { rd: ragdollOf(rig, t.struck!, t.yaw, this.world), from: null, since: 0, turn: 0 };
    this.bodies.set(rig, entry);
    return entry;
  }

  /** Over the budget the oldest running ones freeze in their pose. */
  private keepBudget(): void {
    let over = this.running - this.most;
    for (const e of this.bodies.values()) {
      if (over <= 0) return;
      if (e.rd.mode !== "live") continue;
      e.rd.mode = "frozen";
      over--;
    }
  }

  /**
   * The clip of getting up laid on the rig now, eased from the ragdoll's last pose. The clip lies
   * the simulation's way and the ragdoll `rest.yaw`'s: the clip is turned about the hips to lie as
   * the ragdoll does, and comes round as she gets up (people turn as they rise), so the ease
   * moves the limbs, not the whole body round.
   */
  private easeUp(rig: CharacterRig, e: Entry, dt: number): void {
    if (!e.from) {
      const clip = capturePose(rig);
      lay(rig, e.rd);
      e.from = capturePose(rig);
      const lying = lyingWay(rig);
      easeFrom(rig, clip, 0);
      const rising = lyingWay(rig);
      e.turn = lying === null || rising === null ? 0 : wrap(lying - rising);
    } else e.since += dt;
    yawAboutHips(rig, e.turn * (1 - smooth(Math.min(1, e.since / GETUP_TURN))));
    const k = e.since / GETUP_EASE;
    if (k < 1) easeFrom(rig, e.from, smooth(k));
  }
}
