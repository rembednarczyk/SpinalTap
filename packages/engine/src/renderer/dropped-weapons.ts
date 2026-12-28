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
 * at once, with no flight. Not a ragdoll: it does not count against their budget (ADR-0075 §4).
 */

/** Half each weapon's thickness across its side (the files' Z, metres): lying on its side, its grip is this high over the ground. */
export const HALF_THICK: Readonly<Record<WeaponLook, number>> = { pistol: 0.014, revolver: 0.02, smg: 0.024, shotgun: 0.021, rifle: 0.022, baton: 0.021, blade: 0.034, fists: 0 };

const GRAVITY = 9.81;
/** Longest flight (s): past it the weapon lies on the ground under it. */
const MAX_FLIGHT = 1.2;
/** Let go: out from the body (m/s, along the ground) and down. */
const RELEASE = { side: 0.6, down: 0.4 } as const;
/** Thrown along the hit's or the throw's way (m/s). */
const THROW = 1.2;
/** It flies no further than this from the body (m, along the ground). */
const REACH = 1.6;
/** The drawn terrain counts as the ground within this of the body's feet (m); further (a floor over the street) the feet are the ground. */
const GROUND_TRUST = 0.35;
/** Turn about the vertical over the flight (rad). */
const SPIN = 1.1;
/** Laid beside a body made dead (a load): to its right and a little ahead (m), the barrel this far off its facing (rad). */
const BESIDE = { right: 0.55, ahead: 0.25, turn: 0.6 } as const;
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

  constructor(private readonly deps: DroppedWeaponsDeps = {}) {}

  /** The weapon on the ground of a body, while its view is there (null: none fell). */
  of(rig: CharacterRig): TransformNode | null {
    return this.weapons.get(rig)?.node ?? null;
  }

  /** At the death: the weapon leaves the hand where it was and falls, pushed along `push` (unit, along the ground) when given. */
  drop(rig: CharacterRig, loose: LooseWeapon, push: Vector3 | null): void {
    const { node, look } = loose;
    const scale = new Vector3();
    const rot = new Quaternion();
    const pos = new Vector3();
    freshWorld(node).decompose(scale, rot, pos);
    this.unhook(node, pos, rot, scale);
    const root = rig.root.position;
    const feet = root.y;
    const side = flat(pos.x - root.x, pos.z - root.z) ?? new Vector3(Math.cos(rig.root.rotation.y), 0, -Math.sin(rig.root.rotation.y));
    const vel = side.scale(RELEASE.side).addInPlace(push ? push.scale(THROW) : Vector3.Zero());
    vel.y = -RELEASE.down;
    // It comes down on the side nearer the ground, the barrel turned about the vertical as it goes.
    const barrel = Vector3.Down().applyRotationQuaternion(rot);
    const sideUp = new Vector3(1, 0, 0).applyRotationQuaternion(rot).y >= 0 ? 1 : -1;
    const heading = flat(barrel.x, barrel.z) ?? side;
    const spin = Vector3.Cross(side, heading).y >= 0 ? SPIN : -SPIN;
    const to = lying(heading.applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Up(), spin)), sideUp);
    const half = HALF_THICK[look];
    const drop = Math.max(0, pos.y - (this.groundAt(pos.x, pos.z, feet) + half));
    const over = Math.min(MAX_FLIGHT, (vel.y + Math.sqrt(vel.y * vel.y + 2 * GRAVITY * drop)) / GRAVITY) || 1e-3;
    this.weapons.set(rig, { node, look, half, feet, from: { x: root.x, z: root.z }, vel, turn: { from: rot, to, over }, t: 0, landed: false });
  }

  /** A body made dead (a load, a chunk back): its weapon lies where it lay (`was`), else beside it, flat, with no flight. */
  lay(rig: CharacterRig, loose: LooseWeapon, was: Lying | null = null): void {
    const { node, look } = loose;
    const root = rig.root.position;
    const yaw = rig.root.rotation.y;
    const ahead = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    // To its right; past a wall there, to its left.
    const wall = this.deps.wall?.({ x: root.x, y: root.y + PROBE.height, z: root.z }, { x: right.x, y: 0, z: right.z }, BESIDE.right + PROBE.margin);
    const side = wall === null || wall === undefined ? BESIDE.right : -BESIDE.right;
    const at = root.add(right.scale(side)).addInPlace(ahead.scale(BESIDE.ahead));
    at.y = this.groundAt(at.x, at.z, root.y) + HALF_THICK[look];
    const barrel = ahead.applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Up(), BESIDE.turn));
    this.unhook(node, was?.at ?? at, was?.turn ?? lying(barrel, 1), Vector3.One());
    this.weapons.set(rig, { node, look, half: HALF_THICK[look], feet: root.y, from: { x: root.x, z: root.z }, vel: Vector3.Zero(), turn: { from: node.rotationQuaternion!, to: node.rotationQuaternion!, over: 1 }, t: 0, landed: true });
  }

  /** The falling weapons fly on and land; those far from the camera at `eye` are not drawn (ADR-0040). */
  update(dt: number, eye: { readonly x: number; readonly z: number }): void {
    for (const w of this.weapons.values()) {
      const near = withinDrawDistance(w.node.position, eye);
      if (w.node.isEnabled(false) !== near) w.node.setEnabled(near);
      if (!w.landed) this.fly(w, dt);
    }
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

  /** The ground under (x, z): the drawn terrain near the body's feet, else the feet's height. */
  private groundAt(x: number, z: number, feet: number): number {
    const g = this.deps.ground?.(x, z) ?? null;
    return g !== null && Math.abs(g - feet) <= GROUND_TRUST ? g : feet;
  }

  /** One step of the flight: it moves, stopped along the ground by a wall or at `REACH`, and lands flat. */
  private fly(w: Falling, dt: number): void {
    const p = w.node.position;
    w.t += dt;
    const step = Math.hypot(w.vel.x, w.vel.z) * dt;
    const way = flat(w.vel.x, w.vel.z);
    const hit = way && this.deps.wall?.({ x: p.x, y: p.y, z: p.z }, { x: way.x, y: 0, z: way.z }, step + PROBE.margin);
    if (way && (typeof hit === "number" || Math.hypot(p.x + way.x * step - w.from.x, p.z + way.z * step - w.from.z) > REACH)) w.vel.set(0, w.vel.y, 0);
    w.vel.y -= GRAVITY * dt;
    p.addInPlace(w.vel.scale(dt));
    const ground = this.groundAt(p.x, p.z, w.feet) + w.half;
    if (p.y <= ground || w.t >= MAX_FLIGHT) {
      p.y = ground;
      w.landed = true;
    }
    w.node.rotationQuaternion = Quaternion.Slerp(w.turn.from, w.turn.to, w.landed ? 1 : smooth(Math.min(1, w.t / w.turn.over)));
  }
}
