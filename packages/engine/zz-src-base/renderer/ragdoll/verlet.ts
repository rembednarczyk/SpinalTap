/*
 * Verlet particles held by distance constraints and relaxed a few times a step (Jakobsen 2001,
 * “Advanced Character Physics”, the ragdolls of Hitman: Codename 47; ADR-0075 §4, ADR-0118
 * stage 2). The velocity is implicit (position minus the last one); a constraint, the ground and
 * the walls move the particles straight out, weighted by their inverse mass. Plain arrays, no
 * Babylon: the steps are fixed and the same input gives the same pose.
 */

const G = 9.81;
/** No particle goes faster than this (m/s): a blow or a tight corner must not blow the body up. */
export const MAX_SPEED = 30;

export interface Particles {
  /** x, y, z of every particle, now and a step ago. */
  readonly pos: Float64Array;
  readonly prev: Float64Array;
  /** Inverse masses (0: pinned) and radii against the ground and the walls (m). */
  readonly inv: Float64Array;
  readonly radius: Float64Array;
  /** The ground under each particle this step (m), from `Surroundings.ground`. */
  readonly floor: Float64Array;
}

/** A rod between two particles of `len` (m); `min`: only no closer than that (a joint's limit). */
export interface Link {
  readonly a: number;
  readonly b: number;
  readonly len: number;
  readonly min: boolean;
}

/** A wall as a half-space on the ground: the body keeps `nx·x + nz·z >= d`. */
export interface Wall {
  readonly nx: number;
  readonly nz: number;
  readonly d: number;
}

export interface Surroundings {
  /** The ground's height at (x, z). */
  ground(x: number, z: number): number;
  readonly walls: readonly Wall[];
}

export const particles = (n: number): Particles => ({
  pos: new Float64Array(n * 3),
  prev: new Float64Array(n * 3),
  inv: new Float64Array(n),
  radius: new Float64Array(n),
  floor: new Float64Array(n),
});

export const count = (p: Particles): number => p.inv.length;

/** Moves every particle by its velocity and gravity's over `h` seconds, less `drag` of the velocity. */
export const integrate = (p: Particles, h: number, drag: number): void => {
  const most = MAX_SPEED * h;
  for (let i = 0; i < count(p); i++) {
    const o = i * 3;
    let vx = (p.pos[o]! - p.prev[o]!) * (1 - drag);
    let vy = (p.pos[o + 1]! - p.prev[o + 1]!) * (1 - drag);
    let vz = (p.pos[o + 2]! - p.prev[o + 2]!) * (1 - drag);
    const v = Math.hypot(vx, vy, vz);
    if (v > most) {
      vx *= most / v;
      vy *= most / v;
      vz *= most / v;
    }
    p.prev[o] = p.pos[o]!;
    p.prev[o + 1] = p.pos[o + 1]!;
    p.prev[o + 2] = p.pos[o + 2]!;
    p.pos[o] = p.pos[o]! + vx;
    p.pos[o + 1] = p.pos[o + 1]! + vy - G * h * h;
    p.pos[o + 2] = p.pos[o + 2]! + vz;
  }
};

/** The ground under every particle, once a step (the terrain's lookup is the dear part). */
export const sampleGround = (p: Particles, world: Surroundings): void => {
  for (let i = 0; i < count(p); i++) p.floor[i] = world.ground(p.pos[i * 3]!, p.pos[i * 3 + 2]!);
};

const satisfyLink = (p: Particles, l: Link): void => {
  const a = l.a * 3;
  const b = l.b * 3;
  const dx = p.pos[b]! - p.pos[a]!;
  const dy = p.pos[b + 1]! - p.pos[a + 1]!;
  const dz = p.pos[b + 2]! - p.pos[a + 2]!;
  const d = Math.hypot(dx, dy, dz);
  if (d < 1e-9 || (l.min && d >= l.len)) return;
  const w = p.inv[l.a]! + p.inv[l.b]!;
  if (w <= 0) return;
  const k = (d - l.len) / (d * w);
  const ka = k * p.inv[l.a]!;
  const kb = k * p.inv[l.b]!;
  p.pos[a] = p.pos[a]! + dx * ka;
  p.pos[a + 1] = p.pos[a + 1]! + dy * ka;
  p.pos[a + 2] = p.pos[a + 2]! + dz * ka;
  p.pos[b] = p.pos[b]! - dx * kb;
  p.pos[b + 1] = p.pos[b + 1]! - dy * kb;
  p.pos[b + 2] = p.pos[b + 2]! - dz * kb;
};

/** Out of the ground and the walls, straight along their normals. */
export const collide = (p: Particles, walls: readonly Wall[]): void => {
  for (let i = 0; i < count(p); i++) {
    const o = i * 3;
    const r = p.radius[i]!;
    const low = p.floor[i]! + r;
    if (p.pos[o + 1]! < low) p.pos[o + 1] = low;
    for (const w of walls) {
      const s = w.nx * p.pos[o]! + w.nz * p.pos[o + 2]! - (w.d + r);
      if (s >= 0) continue;
      p.pos[o] = p.pos[o]! - w.nx * s;
      p.pos[o + 2] = p.pos[o + 2]! - w.nz * s;
    }
  }
};

/**
 * Relaxes the rods `iterations` times; after each pass `shape` (the rigid parts), the ground and the
 * walls, then `pin` (the kinematic parts).
 */
export const relax = (p: Particles, links: readonly Link[], walls: readonly Wall[], iterations: number, shape: () => void, pin: () => void): void => {
  for (let it = 0; it < iterations; it++) {
    for (const l of links) satisfyLink(p, l);
    shape();
    collide(p, walls);
    pin();
  }
};

/** Sliding friction of a body on the road (Searle's μ, ADR-0118). */
const MU = 0.6;

/**
 * Friction of the particles on the ground over a step of `h` seconds: Coulomb's, the speed along it
 * less μ·g·h (so a body on a gentle slope stands, rather than creeping at a viscous drag's terminal
 * speed), then `keep` of what is left; and no bounce.
 */
export const rub = (p: Particles, h: number, keep: number): void => {
  const stop = MU * G * h * h;
  for (let i = 0; i < count(p); i++) {
    const o = i * 3;
    if (p.pos[o + 1]! > p.floor[i]! + p.radius[i]! + 1e-3) continue;
    const dx = p.pos[o]! - p.prev[o]!;
    const dz = p.pos[o + 2]! - p.prev[o + 2]!;
    const way = Math.hypot(dx, dz);
    const k = way > stop ? ((way - stop) / way) * keep : 0;
    p.prev[o] = p.pos[o]! - dx * k;
    p.prev[o + 2] = p.pos[o + 2]! - dz * k;
    if (p.pos[o + 1]! > p.prev[o + 1]!) p.prev[o + 1] = p.pos[o + 1]!;
  }
};

/** The fastest particle's speed over the last step of `h` seconds (m/s). */
export const fastest = (p: Particles, h: number): number => {
  let most = 0;
  for (let i = 0; i < count(p); i++) {
    const o = i * 3;
    most = Math.max(most, Math.hypot(p.pos[o]! - p.prev[o]!, p.pos[o + 1]! - p.prev[o + 1]!, p.pos[o + 2]! - p.prev[o + 2]!) / h);
  }
  return most;
};

/** Stops every particle where it is. */
export const still = (p: Particles): void => {
  p.prev.set(p.pos);
};

/** Every coordinate a finite number. */
export const finite = (p: Particles): boolean => {
  for (const v of p.pos) if (!Number.isFinite(v)) return false;
  return true;
};

/** Gives particle `i` a velocity change `(x, y, z)` (m/s) over a step of `h` seconds. */
export const kick = (p: Particles, i: number, x: number, y: number, z: number, h: number): void => {
  const o = i * 3;
  p.prev[o] = p.prev[o]! - x * h;
  p.prev[o + 1] = p.prev[o + 1]! - y * h;
  p.prev[o + 2] = p.prev[o + 2]! - z * h;
};

/** Moves particle `i` by (x, y, z), its velocity kept (`prev` along) or not. */
export const shift = (p: Particles, i: number, x: number, y: number, z: number, keepVelocity: boolean): void => {
  const o = i * 3;
  p.pos[o] = p.pos[o]! + x;
  p.pos[o + 1] = p.pos[o + 1]! + y;
  p.pos[o + 2] = p.pos[o + 2]! + z;
  if (!keepVelocity) return;
  p.prev[o] = p.prev[o]! + x;
  p.prev[o + 1] = p.prev[o + 1]! + y;
  p.prev[o + 2] = p.prev[o + 2]! + z;
};
