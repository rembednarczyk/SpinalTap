import type { Transform } from "@seki/core";
import type { WallProbe } from "../body-lay";
import type { CharacterRig } from "../character-rig";
import { looseToes } from "../toes-up";
import { type Ragdoll, type RagdollMode, type RagdollWorld, advance, leadOf, ragdollOf, samePlan } from "./drive";
import { particlesOfRig } from "./from-rig";
import { type RigOff, type RigPose, capturePose, easeFrom, layOff, lyingWay, offOf, poseRig, yawAboutHips } from "./pose-rig";
import { PARTICLES } from "./skeleton";

/*
 * The ragdolls of the struck (ADR-0118 stage 2), a part behind `CharacterViews` (and so behind
 * `BabylonRenderer`'s facade): one per rig while the simulation has it on a throw, and on after its
 * death until it sinks. At most `bodies` run at once (ADR-0075 §4: 3 on phones, 6 on computers);
 * one more freezes the oldest running in its pose. Asleep ones do not count. Getting up, the rig
 * eases from the ragdoll's last pose into the get-up clip's over `GETUP_EASE`. Struck again (the
 * simulation lets a car hit one getting up, with a new plan from its start) the ragdoll begins anew
 * from the pose the rig was shown in.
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

/** Seconds of the throw over which a figure goes over into it from the pose it was struck in: down behind a cover it was put half a metre up at once (G-2300). */
export const CAUGHT = 0.3;

interface Entry {
  readonly rd: Ragdoll;
  /** The pose it was struck in; none struck again, which starts its ragdoll from where it was, nor first seen on its throw. */
  came: RigPose | null;
  /** How far that was off the ragdoll's first. */
  off: RigOff | null;
  /** How high its lowest particle was as it was struck (m). */
  low: number;
  /** Getting up: the ragdoll's last pose, how long ago the clip took over and how far it was turned then. */
  from: RigPose | null;
  since: number;
  turn: number;
  /** Getting up: the particles where the rig was shown last (`particlesOfRig`), to start from if struck again. */
  shown: Float64Array | null;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

const gettingUp = (t: Transform): boolean => t.struck?.up !== undefined && t.struck.t >= t.struck.up;
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** The rig on the ragdoll's particles, the hips where the picture has them on the track. */
const lay = (rig: CharacterRig, rd: Ragdoll): void => {
  poseRig(rig, rd.p.pos, rd.build, rd.yaw, leadOf(rd));
  looseToes(rig, 1);
};

const scratch = new Float64Array(PARTICLES * 3);
/** How high the lowest of the ragdoll's particles is as the rig is posed now (m). */
const lowest = (rig: CharacterRig, { build }: Ragdoll): number => {
  particlesOfRig(rig, build, scratch);
  return scratch.reduce((low, v, i) => (i % 3 === 1 ? Math.min(low, v) : low), Infinity);
};

export class Ragdolls {
  /** Oldest first (a map keeps the order things went in). */
  private readonly bodies = new Map<CharacterRig, Entry>();
  /** The poses those struck this frame were shown in. */
  private readonly caught = new WeakMap<CharacterRig, RigPose>();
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

  /** Before `rig` is moved from `was` to `t`: one struck now goes into its throw from the pose it is shown in. */
  catchPose(rig: CharacterRig, was: Transform, t: Transform): void {
    if (t.struck && !was.struck) this.caught.set(rig, capturePose(rig));
  }

  /**
   * After the clips posed `rig` for `t` (the old clip of the throw, `Transform.car`): a struck one
   * lies on its ragdoll's pose instead, and getting up eases from it into the clip. Off its throw
   * the ragdoll goes.
   */
  follow(rig: CharacterRig, t: Transform, dt: number): void {
    const s = t.struck;
    const old = this.bodies.get(rig);
    if (!s) {
      if (old) this.bodies.delete(rig);
      return;
    }
    // One from an earlier throw (struck again) is not this throw's: a new one starts from its pose.
    const e = old && samePlan(old.rd.struck, s) ? old : undefined;
    if (gettingUp(t)) {
      if (e) this.easeUp(rig, e, dt);
      return;
    }
    const entry = e ?? this.start(rig, t, old);
    entry.rd.yaw = t.yaw;
    // A new one is where the plan has it now: its time runs from the next frame.
    advance(entry.rd, this.world, e ? dt : 0, s);
    this.keepBudget();
    this.show(rig, entry);
  }

  /** `rig` removed by the simulation while on its throw (dead): its ragdoll stays to lie on (made now if it had none). False when it is not on a throw. */
  keep(rig: CharacterRig, t: Transform): boolean {
    if (!t.struck || gettingUp(t)) return false;
    const e = this.bodies.get(rig);
    if (!e || !samePlan(e.rd.struck, t.struck)) this.start(rig, t, e);
    return true;
  }

  /** A dead one's ragdoll run on by `dt` and laid on its rig; false without one. */
  hold(rig: CharacterRig, dt: number): boolean {
    const e = this.bodies.get(rig);
    if (!e) return false;
    advance(e.rd, this.world, dt);
    this.keepBudget();
    this.show(rig, e);
    return true;
  }

  drop(rig: CharacterRig): void {
    this.bodies.delete(rig);
  }

  /** The ragdoll on the rig, at first as far off it as the pose it was struck in. */
  private show(rig: CharacterRig, e: Entry): void {
    lay(rig, e.rd);
    if (e.rd.t >= CAUGHT) return;
    if (e.came) {
      const thrown = capturePose(rig);
      e.off = offOf(rig, e.came);
      easeFrom(rig, e.came, 0);
      e.low = lowest(rig, e.rd);
      easeFrom(rig, thrown, 0);
      e.came = null;
    }
    if (!e.off) return;
    layOff(rig, e.off, 1 - smooth(e.rd.t / CAUGHT));
    // Legs folded behind a cover straighten sooner than the hips are up: they do not go through the ground for it.
    rig.body.position.y += Math.max(0, e.low - lowest(rig, e.rd));
  }

  /** A ragdoll for `rig`'s throw now, the newest; struck again, it starts where `was` (the earlier throw's) was shown. */
  private start(rig: CharacterRig, t: Transform, was?: Entry): Entry {
    const pose = was ? (was.shown ?? was.rd.p.pos) : undefined;
    const entry: Entry = { came: (!was && this.caught.get(rig)) || null, off: null, low: 0, rd: ragdollOf(rig, t.struck!, t.yaw, this.world, pose), from: null, since: 0, turn: 0, shown: null };
    this.caught.delete(rig);
    this.bodies.delete(rig);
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
    if (k < 1) {
      easeFrom(rig, e.from, smooth(k));
      looseToes(rig, 1 - smooth(k));
    }
    particlesOfRig(rig, e.rd.build, (e.shown ??= new Float64Array(PARTICLES * 3)));
  }
}
