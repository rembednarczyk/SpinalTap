import type { Transform, WeaponLook } from "@seki/core";
import { Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { WallProbe } from "./body-lay";
import type { CharacterRig } from "./character-rig";
import type { Lying } from "./corpse-memory";
import { withinDrawDistance } from "./character-lod";
import { lastHitOf } from "./clips/death-clips";

/*
 * Weapons the dead let fall (the user 13.12): at a death the weapon in hand leaves the hand
 * (`Loadouts.letGo`) and lies on the ground beside the body, instead of staying stiff in the
 * dead hand. A part behind `CharacterViews`: only the picture, no item of the simulation. The
 * weapon keeps the world pose it had in the hand, gets a small push (out to the side of the body
 * and down; with the last hit's way or a car's throw, along it), turns over its flight onto its
 * side and lies flat where it lands, until the body's view goes. Deterministic: the same death,
 * the same frames give the same place. A body made dead by a load has its weapon laid beside it
 * at once by the hip it is carried on, with no flight; it goes no further than the edge of what the
 * body lies on (G-1301). Not a ragdoll: it does not count against their budget (ADR-0075 §4).
 */

/** Half each weapon's thickness across its side (the files' Z, metres): lying on its side, its grip is this high over the ground. */
export const HALF_THICK: Readonly<Record<WeaponLook, number>> = { pistol: 0.014, revolver: 0.02, smg: 0.024, shotgun: 0.021, rifle: 0.022, baton: 0.021, blade: 0.034, fists: 0 };

const GRAVITY = 9.81;
/** Let go: out from the body (m/s, along the ground) and down. */
const RELEASE = { side: 0.6, down: 0.4 } as const;
/**
 * Let go on its way from the back or the belt (ADR-0132 E14j): it goes straight out from the body, seen from `middle` (m from
 * the grip), to land `out` from where the body stood (m); further before the belly, where the body may fall on it. The hand's
 * fling clears the body in the first frames and dies away (`slows`, 1/s): at one pace it either lay a metre and a half off or
 * went into the back. No faster than `most` (m/s), and its tip turns no further than `turn` (rad).
 */
const ON_WAY = { middle: 0.2, out: { blade: 0.55, baton: 1 }, slows: 5, most: 3, turn: 1.6 } as const;
/** Thrown along the hit's or the throw's way (m/s). */
const THROW = 1.2;
/** It flies no further than this from the body (m, along the ground). */
const REACH = 1.6;
/** The drawn terrain counts as the ground within this of the body's feet (m); further (a floor over the street) the feet are the ground. */
const GROUND_TRUST = 0.35;
/** Turn about the vertical over the flight (rad). */
const SPIN = 1.1;
/** Laid beside a body made dead (a load): this far out from the hip it is carried on (m), the barrel this far off the body's facing (rad). */
const BESIDE = { out: 0.3, turn: 0.6 } as const;
/** Weapons carried on the left hip; the others are on the right one, the long ones over the back. */
const ON_LEFT: ReadonlySet<WeaponLook> = new Set(["baton", "blade"]);
/** From how high over the feet the ground under a weapon is looked for, and how far down for one who died off it (m). */
const LOOK_DOWN = { over: 0.3, within: 60 } as const;
/** Let go past an edge, it is brought back in steps this long (m). */
const BACK = 0.1;
/** The wall probe's height over the ground (m) and how far ahead of the move it looks. */
const PROBE = { height: 0.15, margin: 0.05 } as const;

export interface DroppedWeaponsDeps {
  /** The drawn ground at (x, z), the ragdolls' (`RagdollsDeps.ground`). */
  readonly ground?: (x: number, z: number) => number | null;
  readonly wall?: WallProbe;
}

/** A weapon taken out of a hand: its holder (hand frame: the barrel along -Y, the side along X) and its look. */
export interface LooseWeapon {
  readonly node: TransformNode;
  readonly look: WeaponLook;
}

interface Falling {
  readonly node: TransformNode;
  readonly look: WeaponLook;
  readonly half: number;
  /** The body's feet when it died, and where it stood (along the ground). */
  readonly feet: number;
  readonly from: { readonly x: number; readonly z: number };
  readonly vel: Vector3;
  /** How fast its way along the ground dies away (1/s). */
  readonly slows: number;
  /** Let go past the edge the body is on: it goes back over it, stopped by nothing. */
  readonly back: boolean;
  readonly turn: { readonly from: Quaternion; readonly to: Quaternion; readonly over: number };
  t: number;
  landed: boolean;
}

const smooth = (k: number): number => k * k * (3 - 2 * k);
const flat = (x: number, z: number): Vector3 | null => {
  const n = Math.hypot(x, z);
  return n > 1e-3 ? new Vector3(x / n, 0, z / n) : null;
};
/** The rotation that lays a hand mount on its side, the barrel along `barrel` (horizontal), the side's `up` (±1) upward. */
export const lying = (barrel: Vector3, up: number): Quaternion => {
  const x = new Vector3(0, up, 0);
  const y = barrel.scale(-1);
  return Quaternion.RotationQuaternionFromAxis(x, y, Vector3.Cross(x, y));
};
/** The node's world matrix now, its parents' first: the rig posed this frame. */
export const freshWorld = (node: TransformNode) => {
  const chain: TransformNode[] = [];
  for (let n: TransformNode | null = node; n; n = n.parent as TransformNode | null) chain.unshift(n);
  for (const n of chain) n.computeWorldMatrix(true);
  return node.getWorldMatrix();
};

/**
 * The way a death drives the weapon along the ground (unit), or null: from where the last hit
 * landed on the body through it (`noteHit`), or the way a car throws it (ADR-0118).
 */
export const pushOf = (rig: CharacterRig, t: Transform): Vector3 | null => {
  const p = rig.root.position;
  const rest = t.struck?.rest.at;
  if (rest) return flat(rest.x - p.x, rest.z - p.z);
  const hit = lastHitOf(rig);
  return hit ? flat(p.x - hit.at.x, p.z - hit.at.z) : null;
};

export class DroppedWeapons {
  private readonly weapons = new Map<CharacterRig, Falling>();
  /** Those whose bodies were carried off and hidden: each lies on while it is near enough to be drawn. */
  private readonly left = new Set<Falling>();

  constructor(private readonly deps: DroppedWeaponsDeps = {}) {}

  /** The weapon on the ground of a body, while its view is there (null: none fell). */
  of(rig: CharacterRig): TransformNode | null {
    return this.weapons.get(rig)?.node ?? null;
  }

  /** At the death: the weapon leaves the hand where it was and falls, pushed along `push` (unit, along the ground) when given; `onWay`: a hand that was drawing it, and it goes clear of the body, its tip turning away from it. */
  drop(rig: CharacterRig, loose: LooseWeapon, push: Vector3 | null, onWay = false): void {
    const { node, look } = loose;
    const scale = new Vector3();
    const rot = new Quaternion();
    const pos = new Vector3();
    freshWorld(node).decompose(scale, rot, pos);
    this.unhook(node, pos, rot, scale);
    const root = rig.root.position;
    // Killed off the ground, its body falls to it (G-481), and so does the weapon.
    const under = this.solidUnder(root.x, root.z, root.y, LOOK_DOWN.within);
    const feet = under !== null && root.y - under > GROUND_TRUST ? under : root.y;
    const barrel = Vector3.Down().applyRotationQuaternion(rot);
    const from = onWay ? pos.add(barrel.scale(ON_WAY.middle)) : pos;
    const gone = Math.hypot(from.x - root.x, from.z - root.z);
    const side = flat(from.x - root.x, from.z - root.z) ?? new Vector3(Math.cos(rig.root.rotation.y), 0, -Math.sin(rig.root.rotation.y));
    // It comes down on the side nearer the ground, the barrel turned about the vertical as it goes.
    const sideUp = new Vector3(1, 0, 0).applyRotationQuaternion(rot).y >= 0 ? 1 : -1;
    const heading = flat(barrel.x, barrel.z) ?? side;
    const off = Math.atan2(Vector3.Cross(side, heading).y, Vector3.Dot(side, heading));
    const spin = onWay ? Math.min(ON_WAY.turn, Math.max(-ON_WAY.turn, -off)) : off >= 0 ? SPIN : -SPIN;
    const to = lying(heading.applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Up(), spin)), sideUp);
    const half = HALF_THICK[look];
    const drop = Math.max(0, pos.y - (this.groundAt(pos.x, pos.z, feet) + half));
    const over = (Math.sqrt(RELEASE.down ** 2 + 2 * GRAVITY * drop) - RELEASE.down) / GRAVITY || 1e-3;
    const slows = onWay ? ON_WAY.slows : 0;
    const fling = onWay ? Math.min(ON_WAY.most, Math.max(RELEASE.side, ((ON_WAY.out[look === "blade" ? look : "baton"] - gone) * slows) / (1 - Math.exp(-slows * over)))) : RELEASE.side;
    const vel = side.scale(fling).addInPlace(push && !onWay ? push.scale(THROW) : Vector3.Zero());
    vel.y = -RELEASE.down;
    const on = this.backOver(pos, root, feet);
    const back = on !== pos;
    if (back) vel.set((on.x - pos.x) / over, vel.y, (on.z - pos.z) / over);
    this.weapons.set(rig, { node, look, half, feet, from: { x: root.x, z: root.z }, vel, slows: back ? 0 : slows, back, turn: { from: rot, to, over }, t: 0, landed: false });
  }

  /** A body made dead (a load, a chunk back): its weapon lies where it lay (`was`), else beside it, flat, with no flight. */
  lay(rig: CharacterRig, loose: LooseWeapon, was: Lying | null = null): void {
    const { node, look } = loose;
    const root = rig.root.position;
    const yaw = rig.root.rotation.y;
    const ahead = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const hips = [rig.legL, rig.legR].map((leg) => Vector3.TransformCoordinates(Vector3.Zero(), freshWorld(leg)));
    if (ON_LEFT.has(look)) hips.reverse();
    const [other, own] = [hips[0]!, hips[1]!];
    const out = flat(own.x - other.x, own.z - other.z) ?? new Vector3(ahead.z, 0, -ahead.x);
    // By the hip it is carried on; past a wall there, by the other.
    const wall = this.deps.wall?.({ x: own.x, y: root.y + PROBE.height, z: own.z }, { x: out.x, y: 0, z: out.z }, BESIDE.out + PROBE.margin) ?? null;
    const at = this.backOver(wall === null ? own.add(out.scale(BESIDE.out)) : other.subtract(out.scale(BESIDE.out)), root, root.y);
    at.y = this.groundAt(at.x, at.z, root.y) + HALF_THICK[look];
    const barrel = ahead.applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Up(), BESIDE.turn));
    this.unhook(node, was?.at ?? at, was?.turn ?? lying(barrel, 1), Vector3.One());
    this.weapons.set(rig, { node, look, half: HALF_THICK[look], feet: root.y, from: { x: root.x, z: root.z }, vel: Vector3.Zero(), slows: 0, back: false, turn: { from: node.rotationQuaternion!, to: node.rotationQuaternion!, over: 1 }, t: 0, landed: true });
  }

  /** The falling weapons fly on and land; those far from the camera at `eye` are not drawn (ADR-0040). */
  update(dt: number, eye: { readonly x: number; readonly z: number }): void {
    for (const w of this.weapons.values()) {
      const near = withinDrawDistance(w.node.position, eye);
      if (w.node.isEnabled(false) !== near) w.node.setEnabled(near);
      if (!w.landed) this.fly(w, dt);
    }
    for (const w of this.left) {
      if (!w.landed) this.fly(w, dt);
      if (!withinDrawDistance(w.node.position, eye)) this.remove(w);
    }
  }

  /** The body goes without its weapon, carried off from it into a hiding place: the weapon lies on where it fell. */
  leave(rig: CharacterRig): void {
    const w = this.weapons.get(rig);
    if (w) this.left.add(w);
    this.weapons.delete(rig);
  }

  /** Those without a body go too. */
  clear(): void {
    for (const w of this.left) this.remove(w);
  }

  /** `dress` puts the model on every weapon on the ground: those let fall before the models were known are plain shapes. */
  redress(dress: (holder: TransformNode, look: WeaponLook) => void): void {
    for (const w of [...this.weapons.values(), ...this.left]) dress(w.node, w.look);
  }

  /** The weapon a body let fall, taken off it where it is now (a fallen weapon of the simulation's takes it over, ADR-0119 E3). */
  take(rig: CharacterRig): LooseWeapon | null {
    const w = this.weapons.get(rig);
    this.weapons.delete(rig);
    return w ? { node: w.node, look: w.look } : null;
  }

  /** The body's view goes: its weapon goes with it. */
  forget(rig: CharacterRig): void {
    this.weapons.get(rig)?.node.dispose();
    this.weapons.delete(rig);
  }

  /** Off the hand into the scene at the world pose given. */
  private unhook(node: TransformNode, pos: Vector3, rot: Quaternion, scale: Vector3): void {
    node.parent = null;
    node.position.copyFrom(pos);
    node.rotationQuaternion = rot.clone();
    node.scaling.copyFrom(scale);
    node.setEnabled(true);
  }

  private remove(w: Falling): void {
    w.node.dispose();
    this.left.delete(w);
  }

  /** The ground under (x, z): the drawn terrain near the body's feet, else what is under it there, else the feet's height. */
  private groundAt(x: number, z: number, feet: number): number {
    const g = this.deps.ground?.(x, z) ?? null;
    return g !== null && Math.abs(g - feet) <= GROUND_TRUST ? g : (this.solidUnder(x, z, feet, GROUND_TRUST) ?? feet);
  }

  /** How high what is under (x, z) is, `within` metres of the feet's height, no higher than they are; null for nothing there. */
  private solidUnder(x: number, z: number, feet: number, within: number): number | null {
    const down = this.deps.wall?.({ x, y: feet + LOOK_DOWN.over, z }, { x: 0, y: -1, z: 0 }, LOOK_DOWN.over + within) ?? null;
    return down === null ? null : feet - Math.max(0, down - LOOK_DOWN.over);
  }

  /** `at`, or past the edge of what the body at `root` lies on, the nearest place back towards it that is not. */
  private backOver(at: Vector3, root: Vector3, feet: number): Vector3 {
    const over = (p: Vector3): boolean => this.solidUnder(p.x, p.z, feet, GROUND_TRUST) === null;
    const far = Math.hypot(at.x - root.x, at.z - root.z);
    // A probe that knows no ground under the body itself knows no edge either.
    if (!over(at) || over(root)) return at;
    for (let k = far - BACK; k > 0; k -= BACK) {
      const p = Vector3.Lerp(root, at, k / far);
      if (!over(p)) return p;
    }
    return root.clone();
  }

  /** One step of the flight: it moves, stopped along the ground by a wall, an edge or at `REACH`, and lands flat. */
  private fly(w: Falling, dt: number): void {
    const p = w.node.position;
    w.t += dt;
    const step = Math.hypot(w.vel.x, w.vel.z) * dt;
    const way = flat(w.vel.x, w.vel.z);
    const hit = way && this.deps.wall?.({ x: p.x, y: p.y, z: p.z }, { x: way.x, y: 0, z: way.z }, step + PROBE.margin);
    const next = way && p.add(way.scale(step + PROBE.margin));
    if (next && !w.back && (typeof hit === "number" || Math.hypot(next.x - w.from.x, next.z - w.from.z) > REACH || this.backOver(next, p, w.feet) !== next)) w.vel.set(0, w.vel.y, 0);
    const left = Math.exp(-w.slows * dt);
    w.vel.set(w.vel.x * left, w.vel.y - GRAVITY * dt, w.vel.z * left);
    p.addInPlace(w.vel.scale(dt));
    const ground = this.groundAt(p.x, p.z, w.feet) + w.half;
    if (p.y <= ground) {
      p.y = ground;
      w.landed = true;
    }
    w.node.rotationQuaternion = Quaternion.Slerp(w.turn.from, w.turn.to, w.landed ? 1 : smooth(Math.min(1, w.t / w.turn.over)));
  }
}
