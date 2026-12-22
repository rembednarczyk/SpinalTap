import type { StruckPose, Vec3 } from "@seki/core";
import type { WallProbe } from "../body-lay";
import type { CharacterRig } from "../character-rig";
import { type Build, J, PARTICLES, bodyParticles, buildOf, layOut, linksOf, lyingAt, uprightAt } from "./skeleton";
import { holdTorso } from "./torso";
import { blowShare, landingOf, roadAt, trackAt } from "./track";
import { type Link, type Particles, type Wall, collide, fastest, finite, integrate, kick, relax, rub, sampleGround, shift, still } from "./verlet";

/*
 * A struck body's ragdoll led by the simulation's track (ADR-0118 stage 2; powered ragdoll: the
 * root kinematic, the limbs free). While carried, in flight and sliding the hips' middle is pinned
 * to the track at the time; the car's blows kick the particle nearest to them; in the air the
 * body turns by the plan's `spin` about its left-right axis; on the car the upper body lies on
 * the bonnet. From the landing it is turned toward the way its head is to lie (`rest.yaw`), and
 * after the rest it is free and falls asleep. Fixed steps of 1/60 s, so the same plan and frames
 * give the same pose.
 */

export const STEP = 1 / 60;
/** At most this many steps a frame; a longer frame jumps the rest. */
const MOST_STEPS = 8;
/** Air's share of the velocity lost each step, and the ground's friction: the share of the speed along it kept each step. */
const DRAG = 0.002;
const GRIP = 0.85;
/** The picture's ground further than this from the track's road (m) is not this body's (a bridge, a set piece's own floor). */
const PAVING = 0.3;
/** Asleep after this long under `QUIET` m/s, or this long after the rest at most (ADR-0075 §4). */
const QUIET = 0.05;
const QUIET_FOR = 0.5;
const SETTLE = 3;
/** How quickly the body on the ground turns to `rest.yaw` (rad/s), once its neck is this far from over its hips (m). */
const TURN = 5;
const LAID = 0.15;
/** How far under the hips the bonnet holds the upper body (m). */
const BONNET = 0.1;
/**
 * Walls round the body: rays this long, at this height over the hips, again after this far or this
 * long, but no sooner than `WALL_EVERY` (the scene's ray is dear: at most 80 rays a second a body).
 */
const WALL_REACH = 1.4;
const WALL_UP = 0.2;
const WALL_MOVED = 0.3;
const WALL_AGE = 0.25;
const WALL_EVERY = 0.1;
const WALL_RAYS = 8;
/** The upper body: what lies on the bonnet while carried. */
const UPPER = [J.head, J.neck, J.shL, J.shR, J.elL, J.elR, J.haL, J.haR] as const;

export interface RagdollWorld {
  /** The drawn ground at (x, z) (the terrain and its paving), null where the picture has none. */
  readonly ground?: (x: number, z: number) => number | null;
  readonly wall?: WallProbe;
  /** Passes of the rods each step (4 on phones, 8 on computers). */
  readonly iterations: number;
}

export type RagdollMode = "live" | "asleep" | "frozen";

export interface Ragdoll {
  readonly p: Particles;
  readonly links: readonly Link[];
  readonly build: Build;
  struck: StruckPose;
  /** The figure's facing from the simulation: the rig's root keeps it. */
  yaw: number;
  /** Seconds from the contact: the picture's (the simulation's, run on between its steps) and the body's steps'. */
  goal: number;
  t: number;
  mode: RagdollMode;
  /** Seconds still, and free since the rest. */
  quiet: number;
  free: number;
  /** The blows taken (their indices in `struck.hits`). */
  readonly applied: Set<number>;
  walls: Wall[];
  probe: { readonly x: number; readonly z: number; readonly t: number } | null;
}

export const hipsMid = (p: Particles): Vec3 => ({
  x: (p.pos[J.hipL * 3]! + p.pos[J.hipR * 3]!) / 2,
  y: (p.pos[J.hipL * 3 + 1]! + p.pos[J.hipR * 3 + 1]!) / 2,
  z: (p.pos[J.hipL * 3 + 2]! + p.pos[J.hipR * 3 + 2]!) / 2,
});

/** The ground the body lies on: the picture's where it is near the track's road, the road's where not. */
const groundOf = (rd: Ragdoll, world: RagdollWorld): ((x: number, z: number) => number) => {
  const road = roadAt(rd.struck, rd.t);
  return (x, z) => {
    const g = world.ground?.(x, z);
    return g === null || g === undefined || Math.abs(g - road) > PAVING ? road : g;
  };
};

/** Lays the body as it is at `s.t`: standing on the track facing `yaw`, or lying at the rest past it. */
const layAt = (rd: Ragdoll, world: RagdollWorld): void => {
  const s = rd.struck;
  if (rd.t >= s.rest.t) {
    const r = s.rest.at;
    layOut(rd.p, rd.build, lyingAt(s.rest.yaw), r.x, groundOf(rd, world)(r.x, r.z) + 0.1, r.z);
  } else {
    const c = trackAt(s.track, rd.t);
    layOut(rd.p, rd.build, uprightAt(rd.yaw), c.x, c.y, c.z);
  }
};

/**
 * A new ragdoll for `s`: laid as the plan has the body now, or in `pose` (particles where the rig
 * was shown, `particlesOfRig`) moved whole to put the hips on the track, at rest.
 */
export const ragdollOf = (rig: CharacterRig, s: StruckPose, yaw: number, world: RagdollWorld, pose?: Float64Array): Ragdoll => {
  const build = buildOf(rig);
  const rd: Ragdoll = { p: bodyParticles(), links: linksOf(build), build, struck: s, yaw, goal: s.t, t: s.t, mode: "live", quiet: 0, free: 0, applied: new Set(), walls: [], probe: null };
  // Blows before the picture began are spent: the body starts as the plan has it now.
  s.hits.forEach((h, i) => h.t < s.t - STEP && rd.applied.add(i));
  layAt(rd, world);
  if (pose && pose.every(Number.isFinite) && rd.t < s.rest.t) {
    const at = trackAt(s.track, rd.t);
    rd.p.pos.set(pose);
    const m = hipsMid(rd.p);
    for (let i = 0; i < PARTICLES; i++) shift(rd.p, i, at.x - m.x, at.y - m.y, at.z - m.z, false);
    rd.p.prev.set(rd.p.pos);
  }
  return rd;
};

/**
 * The same throw: the simulation sends a new pose every step with the plan's own track and rest. A
 * car hitting the body again (while it gets up) makes a new plan from its start.
 */
export const samePlan = (a: StruckPose, b: StruckPose): boolean => {
  if (a.track === b.track) return true;
  const p = a.track[0];
  const q = b.track[0];
  return a.rest.t === b.rest.t && a.track.length === b.track.length && !!p && !!q && p.t === q.t && p.at.x === q.at.x && p.at.y === q.at.y && p.at.z === q.at.z;
};

/** The end of the car's blows: the body leaves the car then (its launch). */
const launchOf = (s: StruckPose): number => s.hits.reduce((t, h) => (blowShare(h.part) === 1 ? Math.max(t, h.t) : t), 0);

/** Every particle turned by `angle` about the hips' left-right axis through their middle (velocities turned with them). */
const spin = (p: Particles, angle: number): void => {
  const m = hipsMid(p);
  let kx = p.pos[J.hipR * 3]! - p.pos[J.hipL * 3]!;
  let ky = p.pos[J.hipR * 3 + 1]! - p.pos[J.hipL * 3 + 1]!;
  let kz = p.pos[J.hipR * 3 + 2]! - p.pos[J.hipL * 3 + 2]!;
  const len = Math.hypot(kx, ky, kz);
  if (len < 1e-6) return;
  kx /= len;
  ky /= len;
  kz /= len;
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  for (const arr of [p.pos, p.prev]) {
    for (let i = 0; i < PARTICLES; i++) {
      const o = i * 3;
      const x = arr[o]! - m.x;
      const y = arr[o + 1]! - m.y;
      const z = arr[o + 2]! - m.z;
      const dot = kx * x + ky * y + kz * z;
      // Rodrigues: v cos + (k × v) sin + k (k·v)(1 − cos).
      arr[o] = m.x + x * c + (ky * z - kz * y) * sn + kx * dot * (1 - c);
      arr[o + 1] = m.y + y * c + (kz * x - kx * z) * sn + ky * dot * (1 - c);
      arr[o + 2] = m.z + z * c + (kx * y - ky * x) * sn + kz * dot * (1 - c);
    }
  }
};

/** The hips' middle onto `at`: both hips moved by the same, so the pair still turns freely. */
const pinHips = (p: Particles, at: Vec3): void => {
  const m = hipsMid(p);
  for (const i of [J.hipL, J.hipR]) shift(p, i, at.x - m.x, at.y - m.y, at.z - m.z, false);
};

/** On the car: the upper body no lower than the bonnet under the hips (a floor moving with them). */
const bonnetFloor = (p: Particles): void => {
  const floor = hipsMid(p).y - BONNET;
  for (const i of UPPER) if (p.pos[i * 3 + 1]! < floor) p.pos[i * 3 + 1] = floor;
};

/** What lies on the bonnet is carried along with the hips (`hipsVel`), its own sliding mostly lost. */
const bonnetGrip = (p: Particles, hipsVel: Vec3, h: number): void => {
  const floor = hipsMid(p).y - BONNET + 1e-3;
  for (const i of UPPER) {
    const o = i * 3;
    if (p.pos[o + 1]! > floor) continue;
    p.prev[o] = p.pos[o]! - (hipsVel.x * h + (p.pos[o]! - p.prev[o]! - hipsVel.x * h) * GRIP);
    p.prev[o + 2] = p.pos[o + 2]! - (hipsVel.z * h + (p.pos[o + 2]! - p.prev[o + 2]! - hipsVel.z * h) * GRIP);
  }
};

/** The blows due by `t`: the particle nearest each takes its push (the car's whole, the road's and a wall's a share). */
const blows = (rd: Ragdoll, t: number, h: number): void => {
  rd.struck.hits.forEach((hit, i) => {
    if (rd.applied.has(i) || hit.t > t) return;
    rd.applied.add(i);
    let best = 0;
    let near = Infinity;
    for (let j = 0; j < PARTICLES; j++) {
      const o = j * 3;
      const d = Math.hypot(rd.p.pos[o]! - hit.at.x, rd.p.pos[o + 1]! - hit.at.y, rd.p.pos[o + 2]! - hit.at.z);
      if (d < near) {
        near = d;
        best = j;
      }
    }
    const v = hit.speed * blowShare(hit.part);
    kick(rd.p, best, hit.dir.x * v, hit.dir.y * v, hit.dir.z * v, h);
    if (rd.mode === "asleep") rd.mode = "live";
    rd.quiet = 0;
  });
};

/**
 * Turns the body on the ground about its hips toward its head's way `yaw`, by `most` (rad) at most:
 * the whole of it, velocities too, so no link and no slide is disturbed and the hips stay put.
 */
const turnToward = (p: Particles, yaw: number, most: number): void => {
  const m = hipsMid(p);
  const n = J.neck * 3;
  const dx = p.pos[n]! - m.x;
  const dz = p.pos[n + 2]! - m.z;
  // Upright there is no way along the ground to turn.
  if (Math.hypot(dx, dz) < LAID) return;
  const off = yaw - Math.atan2(dx, dz);
  const a = Math.max(-most, Math.min(most, Math.atan2(Math.sin(off), Math.cos(off))));
  const c = Math.cos(a);
  const sn = Math.sin(a);
  for (const arr of [p.pos, p.prev]) {
    for (let i = 0; i < PARTICLES; i++) {
      const o = i * 3;
      const x = arr[o]! - m.x;
      const z = arr[o + 2]! - m.z;
      arr[o] = m.x + x * c + z * sn;
      arr[o + 2] = m.z - x * sn + z * c;
    }
  }
};

/** The walls round the hips from the probe's rays, again once the body has moved or a while has gone. */
const probeWalls = (rd: Ragdoll, world: RagdollWorld): void => {
  if (!world.wall) return;
  const m = hipsMid(rd.p);
  const pr = rd.probe;
  if (pr && (rd.t - pr.t < WALL_EVERY || (Math.hypot(m.x - pr.x, m.z - pr.z) < WALL_MOVED && rd.t - pr.t < WALL_AGE))) return;
  rd.probe = { x: m.x, z: m.z, t: rd.t };
  rd.walls = [];
  const o = { x: m.x, y: m.y + WALL_UP, z: m.z };
  for (let i = 0; i < WALL_RAYS; i++) {
    const a = (i / WALL_RAYS) * Math.PI * 2;
    const u = { x: Math.sin(a), y: 0, z: Math.cos(a) };
    const d = world.wall(o, u, WALL_REACH);
    if (d === null) continue;
    // The half-space before the hit, facing back along the ray.
    rd.walls.push({ nx: -u.x, nz: -u.z, d: -(u.x * (o.x + u.x * d) + u.z * (o.z + u.z * d)) });
  }
};

/** One fixed step of the body to `rd.t + h`. */
const step = (rd: Ragdoll, world: RagdollWorld, h: number): void => {
  const s = rd.struck;
  const from = rd.t;
  const t = from + h;
  rd.t = t;
  const p = rd.p;
  const driven = t < s.rest.t;
  const land = landingOf(s);
  probeWalls(rd, world);
  integrate(p, h, DRAG);
  sampleGround(p, { ground: groundOf(rd, world), walls: rd.walls });
  blows(rd, t, h);
  const launch = launchOf(s);
  if (s.spin !== 0 && t > launch && t <= land) spin(p, s.spin * h);
  const at = trackAt(s.track, Math.min(t, s.rest.t));
  const carried = driven && t <= launch;
  const pin = !driven ? () => undefined : carried ? () => (pinHips(p, at), bonnetFloor(p)) : () => pinHips(p, at);
  if (t >= land) turnToward(p, s.rest.yaw, TURN * h);
  relax(p, rd.links, rd.walls, world.iterations, () => holdTorso(p, rd.build), pin);
  if (carried) {
    const was = trackAt(s.track, from);
    bonnetGrip(p, { x: (at.x - was.x) / h, y: 0, z: (at.z - was.z) / h }, h);
  }
  rub(p, h, GRIP);
  if (!finite(p)) {
    layAt(rd, world);
    return;
  }
  if (driven) return;
  rd.free += h;
  rd.quiet = fastest(p, h) < QUIET ? rd.quiet + h : 0;
  if (rd.quiet >= QUIET_FOR || rd.free >= SETTLE) {
    rd.mode = "asleep";
    still(p);
  }
};

/** Frozen over the budget: the pose kept whole, carried along the track while it is led, on the ground. */
const carryFrozen = (rd: Ragdoll, world: RagdollWorld): void => {
  const s = rd.struck;
  const t = Math.min(rd.goal, s.rest.t);
  if (rd.t < s.rest.t) {
    const at = trackAt(s.track, t);
    const m = hipsMid(rd.p);
    for (let i = 0; i < PARTICLES; i++) shift(rd.p, i, at.x - m.x, at.y - m.y, at.z - m.z, true);
  }
  rd.t = rd.goal;
  sampleGround(rd.p, { ground: groundOf(rd, world), walls: [] });
  collide(rd.p, []);
  still(rd.p);
};

/**
 * Runs the body on to the picture's time: `s` the simulation's newest plan (its `t` the time), or
 * none (a dead one's, the simulation done with it) and the time runs on by `dt`.
 */
export const advance = (rd: Ragdoll, world: RagdollWorld, dt: number, s?: StruckPose): void => {
  if (s && s !== rd.struck) {
    rd.struck = s;
    rd.goal = s.t;
  } else rd.goal += dt;
  if (rd.mode === "frozen") {
    carryFrozen(rd, world);
    return;
  }
  // Blows that came while asleep (a wheel over the body) wake it.
  if (rd.mode === "asleep") blows(rd, rd.goal, STEP);
  if (rd.mode === "asleep") {
    rd.t = Math.max(rd.t, rd.goal);
    return;
  }
  let n = 0;
  while (rd.t + STEP <= rd.goal + 1e-9 && n < MOST_STEPS && rd.mode === "live") {
    step(rd, world, STEP);
    n++;
  }
  // Too far behind (a long frame): the rest is jumped, the body carried along the track whole.
  if (rd.goal - rd.t > STEP && rd.mode === "live") {
    const s0 = rd.struck;
    const a = trackAt(s0.track, Math.min(rd.t, s0.rest.t));
    const b = trackAt(s0.track, Math.min(rd.goal, s0.rest.t));
    for (let i = 0; i < PARTICLES; i++) shift(rd.p, i, b.x - a.x, b.y - a.y, b.z - a.z, true);
    rd.t = rd.goal;
  }
};

/** Where the picture has the hips' middle against the body's: the track run on from the body's last step to the picture's time. */
export const leadOf = (rd: Ragdoll): Vec3 => {
  const s = rd.struck;
  if (rd.t >= s.rest.t || rd.mode === "asleep") return { x: 0, y: 0, z: 0 };
  const a = trackAt(s.track, rd.t);
  const b = trackAt(s.track, Math.min(rd.goal, s.rest.t));
  return { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
};

/** Kinetic energy of the body over the last step (J for its relative masses in kg), for the tests and the budget. */
export const energyOf = (rd: Ragdoll): number => {
  let e = 0;
  for (let i = 0; i < PARTICLES; i++) {
    const o = i * 3;
    const v2 = ((rd.p.pos[o]! - rd.p.prev[o]!) ** 2 + (rd.p.pos[o + 1]! - rd.p.prev[o + 1]!) ** 2 + (rd.p.pos[o + 2]! - rd.p.prev[o + 2]!) ** 2) / (STEP * STEP);
    e += (0.5 * v2) / rd.p.inv[i]!;
  }
  return e;
};

