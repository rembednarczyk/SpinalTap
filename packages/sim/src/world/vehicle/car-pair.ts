import { CRASH_SPEC, type EntityId, bodySpec, crashShares } from "@seki/core";
import { inertia } from "./body";
import { type V3, add, cross, dot, scale, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import { ram } from "./rammed";
import { wake } from "./step";
import { bodyCircles, pushAside } from "./world-car";

/*
 * Two cars with physics against each other (ADR-0116 §3 pkt 11, stage 6e): her car, the cars she left and Tessen's
 * units with a body. A port of PodRcr's `PodCollisionSolver` and `applyPairImpulse`: the bodies' circles
 * (`bodyCircles`) kept apart, each moved back by the other's share of the masses, and an impulse at the point of
 * contact with restitution and Coulomb's friction. Different from PodRcr: the impulse acts at the height of the centre
 * of mass through the body's whole inertia tensor (its frame's, `inertia`), not as a turn about the vertical alone.
 * The masses are the crash table's (ADR-0130 §2), the tensor scaled to them; each car's hit is its share of the crash
 * (`crashShares`) at the closing speed at the point of contact.
 *
 * Her car and one of the world's while it is slowed (ADR-0136 stage 4b): each keeps its speed in its own time, so the
 * crash is worked out in the speeds seen (own × `pace`, as `realVelocity`) and each gets its change back in its own
 * time (÷ `pace`). Two at one pace crash in their own time: the same crash, watched slower. But one her crash threw
 * (`rammed.ts`) crashes on in the speeds seen, as the crash it comes of.
 */

/** Restitution of a car into a car (PodRcr's `RESTITUTION`). */
export const PAIR_BOUNCE = 0.35;
/** Coulomb's friction at the contact (PodRcr's `CONTACT_FRICTION`). */
export const PAIR_FRICTION = 0.3;

/** A car's hardest hit by another in the step: the closing speed at the contact (m/s), whom, its share of the energy and the other's (J). */
export interface PairHit {
  readonly speed: number;
  readonly other: EntityId;
  readonly energy: number;
  readonly theirs: number;
}

export interface PairCar {
  readonly id: EntityId;
  readonly car: CarState;
}

/** The pace a car goes at (`carPace`): its own seconds in one of hers. */
export type PaceOf = (id: EntityId) => number;

interface Side {
  readonly car: CarState;
  readonly mass: number;
  /** The inertia in the body's frame, at the crash table's mass. */
  readonly I: V3;
  /** Its seconds in one of the crash's: 1 where the two crash in their own time. */
  readonly pace: number;
}

const sideOf = (car: CarState, pace: number): Side => {
  const spec = bodySpec(car.model);
  const mass = CRASH_SPEC[car.model].mass;
  const i = inertia(spec);
  const k = mass / spec.mass;
  return { car, mass, I: v3(i.x * k, i.y * k, i.z * k), pace };
};

/** The change of the angular velocity (world) for the moment of an impulse `m` (world), through the tensor in the body's frame. */
const spin = (s: Side, m: V3): V3 => {
  const b = toBody(s.car.q, m);
  return toWorld(s.car.q, v3(b.x / s.I.x, b.y / s.I.y, b.z / s.I.z));
};

/** The inverse of the effective mass of the point at arm `r` along `d`. */
const inverseMass = (s: Side, r: V3, d: V3): number => 1 / s.mass + dot(cross(spin(s, cross(r, d)), r), d);

/** The velocity of the point at arm `r` in the crash's time. */
const pointVelocity = (s: Side, r: V3): V3 => scale(add(s.car.vel, cross(s.car.ang, r)), s.pace);

/** The impulse `p` (in the crash's time) at arm `r`, the change of its motion in its own. */
const kick = (s: Side, r: V3, p: V3): void => {
  s.car.vel = add(s.car.vel, scale(scale(p, 1 / s.mass), 1 / s.pace));
  s.car.ang = add(s.car.ang, scale(spin(s, cross(r, p)), 1 / s.pace));
  ram(s.car, s.pace);
};

/**
 * The impulse along `n` (from `a` to `b`, level) at the arms `ra` and `rb`, and Coulomb's friction across it; returns
 * the closing speed at the contact before it (m/s), 0 when the points part.
 */
const pairImpulse = (a: Side, b: Side, ra: V3, rb: V3, n: V3): number => {
  const rel = (): V3 => {
    const va = pointVelocity(a, ra);
    const vb = pointVelocity(b, rb);
    return v3(va.x - vb.x, va.y - vb.y, va.z - vb.z);
  };
  const vn = dot(rel(), n);
  if (vn <= 0) return 0;
  const j = ((1 + PAIR_BOUNCE) * vn) / (inverseMass(a, ra, n) + inverseMass(b, rb, n));
  kick(a, ra, scale(n, -j));
  kick(b, rb, scale(n, j));
  const t = v3(-n.z, 0, n.x);
  const vt = dot(rel(), t);
  const limit = PAIR_FRICTION * j;
  const jt = Math.max(-limit, Math.min(limit, -vt / (inverseMass(a, ra, t) + inverseMass(b, rb, t))));
  kick(a, ra, scale(t, jt));
  kick(b, rb, scale(t, -jt));
  return vn;
};

/** Keeps the harder of a car's hits. */
const keep = (hits: Map<EntityId, PairHit>, id: EntityId, hit: PairHit): void => {
  if (hit.speed > (hits.get(id)?.speed ?? 0)) hits.set(id, hit);
};

/** One pair: each circle of the one against each of the other's. Whether either took an impulse. */
const pair = (a: PairCar, b: PairCar, hits: Map<EntityId, PairHit>, paceOf: PaceOf): boolean => {
  const [ha, hb] = [bodySpec(a.car.model).half, bodySpec(b.car.model).half];
  const reach = ha.z + hb.z + ha.x + hb.x;
  if (Math.hypot(b.car.pos.x - a.car.pos.x, b.car.pos.z - a.car.pos.z) > reach) return false;
  // One over the other (a ramp, a deck): they pass.
  if (Math.abs(a.car.pos.y - b.car.pos.y) > ha.y + hb.y) return false;
  let kicked = false;
  const [pa, pb] = [paceOf(a.id), paceOf(b.id)];
  const own = pa === pb && a.car.marks?.rammed === undefined && b.car.marks?.rammed === undefined;
  const [sa, sb] = [sideOf(a.car, own ? 1 : pa), sideOf(b.car, own ? 1 : pb)];
  const shareA = sb.mass / (sa.mass + sb.mass);
  // The other's circles once a pair (G-1829, a chain's sweeps): offsets by its heading, which the pair leaves alone.
  const theirs = bodyCircles(b.car);
  for (const ca of bodyCircles(a.car)) {
    for (const cb of theirs) {
      const centre = v3(a.car.pos.x + ca.at.x, 0, a.car.pos.z + ca.at.z);
      const dx = b.car.pos.x + cb.at.x - centre.x;
      const dz = b.car.pos.z + cb.at.z - centre.z;
      const least = ca.r + cb.r;
      const d = Math.hypot(dx, dz);
      if (d >= least || d < 1e-6) continue;
      const n = v3(dx / d, 0, dz / d);
      const over = least - d;
      pushAside(a.car, scale(n, -over * shareA));
      pushAside(b.car, scale(n, over * (1 - shareA)));
      // The point of contact on a's circle, at the height of each centre of mass.
      const at = v3(a.car.pos.x + ca.at.x + n.x * ca.r, 0, a.car.pos.z + ca.at.z + n.z * ca.r);
      const ra = v3(at.x - a.car.pos.x, 0, at.z - a.car.pos.z);
      const rb = v3(at.x - b.car.pos.x, 0, at.z - b.car.pos.z);
      const speed = pairImpulse(sa, sb, ra, rb, n);
      if (speed <= 0) continue;
      kicked = true;
      wake(a.car);
      wake(b.car);
      const share = crashShares(sa.mass, sb.mass, speed);
      keep(hits, a.id, { speed, other: b.id, energy: share.a, theirs: share.b });
      keep(hits, b.id, { speed, other: a.id, energy: share.b, theirs: share.a });
    }
  }
  return kicked;
};

/** Did a car of pair `(i, j)` take an impulse from another pair of `struck` (each `a * n + b`)? */
const kickedElsewhere = (struck: readonly number[], n: number, i: number, j: number): boolean => {
  for (const k of struck) {
    const a = Math.floor(k / n);
    const b = k % n;
    if (k !== i * n + j && (a === i || a === j || b === i || b === j)) return true;
  }
  return false;
};

/**
 * Every pair of the cars, in their ids' order, then again those with a car that took an impulse from another pair:
 * a car rammed into one standing by it meets that one in the same step, whatever their ids (G-1829). A chain of `n`
 * cars takes `n - 1` sweeps at most; a pair alone, one. The hardest hit of each car hit. `paceOf`: each car's pace, one
 * time for all by default.
 */
export const collideCars = (cars: readonly PairCar[], paceOf: PaceOf = () => 1): Map<EntityId, PairHit> => {
  const hits = new Map<EntityId, PairHit>();
  const sorted = [...cars].sort((a, b) => a.id - b.id);
  const n = sorted.length;
  // The pairs that took an impulse in the last sweep, as `i * n + j`; none made while nothing meets (a step's cost).
  let struck: number[] | null = null;
  for (let sweep = 0; sweep < n - 1 && (sweep === 0 || struck !== null); sweep++) {
    const last: number[] | null = struck;
    struck = null;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (last !== null && !kickedElsewhere(last, n, i, j)) continue;
        if (pair(sorted[i]!, sorted[j]!, hits, paceOf)) (struck ??= []).push(i * n + j);
      }
    }
  }
  return hits;
};
