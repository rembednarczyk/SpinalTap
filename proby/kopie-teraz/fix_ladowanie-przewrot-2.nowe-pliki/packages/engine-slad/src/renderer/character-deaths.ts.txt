import { deathSink } from "./character-animation";
import type { Transform } from "@seki/core";
import { type WallProbe, laidAt, layBody } from "./body-lay";
import { type CharacterRig, animateRig, deathFinished, startDeath } from "./characters";
import { CorpseMemory, layCorpse } from "./corpse-memory";
import { slackHands } from "./finger-pose";
import { deathClipEnd, deathPosed, dieFromHere, poseDeathFromClip } from "./clips/death-clips";
import { deathReach } from "./clips/death-reach";
import { endKnockdown, poseKnockdown } from "./clips/knockdown-clips";
import { wrap } from "./clips/lay-frame";
import { skirtOverLegs } from "./skirt-legs";

/**
 * Seconds at most a kept body lies on its ragdoll before it holds the pose though the ragdoll has
 * not gone to sleep (frozen over the budget, ADR-0075 §4): the throw is over by then.
 */
const RAGDOLL_HOLD = 8;

/**
 * A corpse the simulation cleared away (ADR-0119 §3, E2) sinks into the ground this long, at
 * `SINK_SPEED` m/s, before it goes: as the bodies sank before E0 (`deathSink`, 0.6 m).
 */
export const CORPSE_SINK_SECONDS = 1.2;
const SINK_SPEED = 0.5;

/** Seconds after the death over which the hands go slack: they let go of what the death clip's figure holds. */
const SLACK_SECONDS = 0.6;
/** The ground is looked for no further down than this (m). */
const GROUND_WITHIN = 60;
/** Feet this high over the ground are on a step of it (m): one that was not in the air falls from no lower. */
const ON_STEP = 0.2;
const GRAVITY = 9.81;
/** Bodies a frame looks round for walls for: some hundred rays each. Of many felled at once the others wait, on their feet yet. */
const LOOKS = 2;

const slackOf = (dying: number): number => Math.min(1, dying / SLACK_SECONDS);

/** Where one fell: on the ground under it, off whose walls it is laid (G-1152), and how far that is under the feet it died on. */
interface Place {
  readonly at: Transform;
  readonly from: number;
  drop: number;
  /** How high the simulation has a kept body now, as the picture lifts it (G-2195); null for one it removed. */
  body: number | null;
  /** It has looked for the walls round it. */
  looked: boolean;
}

/**
 * Characters playing their death fall, a part behind `CharacterViews`. After the simulation
 * removed one, a rig whose fall ended, or every one on `clear`, goes to `dispose`. One killed on a
 * car's throw (ADR-0118) has no fall: its ragdoll (`hold`, stage 2) runs on to its rest and lies
 * there, then sinks as the others do.
 *
 * A body the simulation keeps (`Transform.dead`, ADR-0119 E0) stays in its view: the fall or the
 * ragdoll plays to its end and the rig then holds that last pose, unanimated, for as long as the
 * view is there (hold last frame); nothing sinks and nothing is disposed here. A view made dead
 * (a load, a chunk back) lies in that last pose from the start (`lay`, G-1169).
 *
 * One killed in the air or on a ladder falls to the ground under it as it goes down (G-481); one
 * the simulation keeps, to where it has the body, never under it (G-2195).
 * Once the simulation clears a corpse away (E2), its rig sinks into the ground and then goes.
 */
export class CharacterDeaths {
  private readonly dying: CharacterRig[] = [];
  /** The dead on a throw, lying on their ragdolls. */
  private readonly lying = new WeakSet<CharacterRig>();
  /** Bodies kept in their views, and whether each lies still in its last pose yet. */
  private readonly kept = new Map<CharacterRig, boolean>();
  /** Corpses cleared away, sinking, and for how long yet (s). */
  private readonly sinking = new Map<CharacterRig, number>();

  /** Where each fell with the clip. */
  private readonly places = new WeakMap<CharacterRig, Place>();

  /** How the corpses whose views went lay, for when they are back (G-1169). */
  readonly corpses = new CorpseMemory();
  /** How many more may look round for walls now. */
  private looks = LOOKS;

  /** `hold` runs a dead one's ragdoll on and lays the rig on it (false: it has none); `asleep`: its ragdoll lies still; `wall`: the walls round a fall and the ground under it; `lift`: how far the picture lifts feet there. */
  constructor(
    private readonly dispose: (rig: CharacterRig) => void,
    private readonly hold: (rig: CharacterRig, dt: number) => boolean = () => false,
    private readonly asleep: (rig: CharacterRig) => boolean = () => true,
    private readonly wall?: WallProbe,
    private readonly lift: (x: number, y: number, z: number) => number = () => 0,
  ) {}

  /** The rigs still falling after their removal, oldest first. */
  get rigs(): readonly CharacterRig[] {
    return this.dying;
  }

  fall(rig: CharacterRig): void {
    this.die(rig);
    this.dying.push(rig);
  }

  /** Dead on a throw: it lies on its ragdoll, which `hold` runs. */
  lie(rig: CharacterRig): void {
    this.onRagdoll(rig);
    this.fall(rig);
  }

  /** Dead and kept in its view (ADR-0119 E0): it falls, or lies on its ragdoll when `ragdoll`, then holds the pose. */
  keep(rig: CharacterRig, ragdoll: boolean): void {
    if (ragdoll) this.onRagdoll(rig);
    this.die(rig);
    this.kept.set(rig, false);
  }

  /** A corpse's view made (a load, a chunk back; `t` its transform): it lies still in the pose it was left in, not known, in the death clip's last, off the walls and on the ground. */
  lay(rig: CharacterRig, t: Transform): void {
    const was = this.corpses.recall(rig, t);
    startDeath(rig);
    this.fallTo(rig, false);
    this.follow(rig, t);
    this.looks = 1;
    if (was) {
      layCorpse(rig, was);
      // The nearest way round: the simulation's yaw runs on past half a turn, the one kept does not.
      laidAt(rig, { turn: wrap(rig.root.rotation.y - t.yaw), x: rig.root.position.x - t.position.x, z: rig.root.position.z - t.position.z });
    } else this.play(rig, this.restOf(rig), false);
    this.kept.set(rig, true);
  }

  /**
   * The simulation's body falls by itself, onto what stops its feet: a bench too, which the rays for walls pass (G-2195).
   * The picture comes down after it as a thing falls (`play` has it by the time since the death), and once it lies there goes where it goes.
   */
  follow(rig: CharacterRig, t: Transform): void {
    const place = this.places.get(rig);
    if (!place || this.lying.has(rig)) return;
    const { x, y, z } = t.position;
    const body = y + this.lift(x, y, z);
    rig.root.position.y += body - (place.body ?? body);
    place.body = body;
    place.drop = Math.max(0, place.from - body);
  }

  /** A kept body still falling with the clip is down at once. */
  settle(rig: CharacterRig): void {
    if (this.kept.get(rig) !== false || this.lying.has(rig)) return;
    this.looks = 1;
    this.play(rig, Math.max(0, this.restOf(rig) - (rig.dying ?? 0)), false);
    this.kept.set(rig, true);
  }

  /** Seconds after the death the figure lies still: the clip has played and it is down on the ground. */
  private restOf(rig: CharacterRig): number {
    return Math.max(deathClipEnd(rig), this.downAfter(rig));
  }

  /** Seconds after the death it has come down to the ground under it. */
  private downAfter(rig: CharacterRig): number {
    return Math.sqrt((2 * (this.places.get(rig)?.drop ?? 0)) / GRAVITY);
  }

  private die(rig: CharacterRig): void {
    dieFromHere(rig);
    startDeath(rig);
    this.fallTo(rig, rig.lastAir !== null || rig.climbBlend > 0);
  }

  /** Finds the ground the figure falls to: the first under its feet; `loose` when they stood on nothing. */
  private fallTo(rig: CharacterRig, loose: boolean): void {
    const { x, y, z } = rig.root.position;
    const over = 0.3;
    const down = this.wall?.({ x, y: y + over, z }, { x: 0, y: -1, z: 0 }, GROUND_WITHIN) ?? over;
    const ground = y + over - down;
    const drop = y - ground - this.lift(x, ground, z);
    const falls = drop > (loose ? 0 : ON_STEP);
    this.places.set(rig, { at: { position: { x, y: falls ? ground : y, z }, yaw: rig.root.rotation.y, pitch: 0, speed: 0, unconscious: true, dead: true }, from: y, drop: falls ? drop : 0, body: null, looked: false });
  }

  /** The ragdoll has the body from now on: a knockdown it was in does not come back when she picks it up (G-1366). */
  private onRagdoll(rig: CharacterRig): void {
    endKnockdown(rig);
    this.lying.add(rig);
  }

  /** A corpse the simulation cleared away (ADR-0119 E2): it sinks in the pose it lies in, then goes. */
  sink(rig: CharacterRig): void {
    this.sinking.set(rig, CORPSE_SINK_SECONDS);
  }

  /** The rig is a body this part poses (falling or held) while its view stays. */
  holds(rig: CharacterRig): boolean {
    return this.kept.has(rig);
  }

  /** The kept rig goes back to its view's own animation (carried off, or the view gone); false when it was not kept. */
  release(rig: CharacterRig): boolean {
    if (!this.kept.delete(rig)) return false;
    this.lying.delete(rig);
    rig.dying = null;
    return true;
  }

  /** Plays the falls; the finished ones of the removed go, the kept ones come to rest. */
  update(dt: number): void {
    this.looks = LOOKS;
    for (const [rig, left] of this.sinking) {
      rig.root.position.y -= SINK_SPEED * Math.min(dt, left);
      if (left > dt) this.sinking.set(rig, left - dt);
      else this.gone(rig);
    }
    for (const [rig, still] of this.kept) {
      if (still) continue;
      const ragdoll = this.play(rig, dt, false);
      if (!ragdoll && (rig.dying ?? 0) < this.downAfter(rig)) continue;
      if (ragdoll ? this.asleep(rig) || (rig.dying ?? 0) > RAGDOLL_HOLD : deathPosed(rig)) this.kept.set(rig, true);
    }
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const rig = this.dying[i];
      if (!rig) continue;
      this.play(rig, dt, true);
      if (deathFinished(rig)) {
        this.dispose(rig);
        this.dying.splice(i, 1);
      }
    }
  }

  /** Every falling and sinking rig of the removed goes at once. */
  clear(): void {
    for (const rig of this.dying.splice(0)) this.dispose(rig);
    for (const rig of [...this.sinking.keys()]) this.gone(rig);
  }

  private gone(rig: CharacterRig): void {
    this.sinking.delete(rig);
    this.dispose(rig);
  }

  /** One frame of the death: on the ragdoll (true) or the clip of the way the last hit came (ADR-0090); `sink` past the linger. */
  private play(rig: CharacterRig, dt: number, sink: boolean): boolean {
    skirtOverLegs(rig, dt);
    if (this.lying.has(rig) && this.hold(rig, dt)) {
      rig.dying = (rig.dying ?? 0) + dt;
      if (sink) rig.root.position.y -= deathSink(rig.dying);
      slackHands(rig, slackOf(rig.dying));
      return true;
    }
    const place = this.places.get(rig);
    if (place && place.drop > 0) rig.deathGround = place.from - Math.min(place.drop, (GRAVITY * ((rig.dying ?? 0) + dt) ** 2) / 2);
    animateRig(rig, 0, dt);
    // Killed while knocked down (ADR-0125 etap 3b): it lies on from the knockdown's pose, the death clip only straightens the root.
    poseKnockdown(rig);
    this.layFall(rig, dt);
    poseDeathFromClip(rig, dt);
    slackHands(rig, slackOf(rig.dying ?? 0));
    return false;
  }
  /** Turns the falling body and moves it off the walls as it goes down, so that it lies clear of them (`layBody`, G-1152). */
  private layFall(rig: CharacterRig, dt: number): void {
    const fell = this.places.get(rig);
    if (!fell || !this.wall || (!fell.looked && this.looks <= 0)) return;
    const reach = deathReach(rig);
    if (!reach) return;
    if (!fell.looked) this.looks--;
    fell.looked = true;
    const place = fell.at;
    const lay = layBody(rig, dt, place, false, this.wall, false, () => reach);
    if (!lay) return;
    rig.root.position.x = place.position.x + lay.x;
    rig.root.position.z = place.position.z + lay.z;
    rig.root.rotation.y = place.yaw + lay.turn;
  }
}
