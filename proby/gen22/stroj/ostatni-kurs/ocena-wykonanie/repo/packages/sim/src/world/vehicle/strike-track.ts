import type { StrikeHit, StrikeKind, StrikeTrackPoint, Vec3 } from "@seki/core";
import { PEDESTRIAN, type StrikeFront } from "./strike-front";

/*
 * The track of a struck pedestrian's centre (ADR-0118), planned whole at the contact: carried by
 * the car (onto the bonnet and the windscreen, or the roof), the flight under gravity, the landing
 * with the friction's impulse and the slide to a stop (Searle 1983/1993), the city's walls stopping
 * it on the way. Fixed steps of 1/240 s, no clock and no shared randomness: the draws come from the
 * strike's own stream.
 */

const G = 9.81;
const DT = 1 / 240;
/** The track's points every this long (s); the phases' starts and the rest are points too. */
const SAMPLE = 1 / 30;
/** The lying body's centre over the road, and its radius against the walls (m). */
export const LYING = 0.15;
export const BODY_R = 0.25;
/** The flying body's crown over its centre: a solid's underside below it meets it (m). */
const CROWN = 0.3;
/**
 * An underside at most this far under the flying body's crown is a ceiling it flies on under, pressed down to it, not a wall
 * (G-1221): a step offset's mirror (`strikeWorld`'s `OVER` for a top), so a ceiling stepping down over the way, a ramp's
 * cover in steps, glances off the crown as the slope it stands for.
 */
export const DUCK = 0.1;
/** The crown stopped under an underside keeps this far under it (m): right at it, it rounds a hair into the slab (G-1218). */
const HAIR = 1e-6;
/** A wall gives back this share of the speed into it. */
const WALL_BOUNCE = 0.1;
/** A wall met slower than this (m/s) is a touch, not a blow (sliding along it). */
const WALL_FELT = 0.5;
/** Below this speed (m/s) the slide has stopped. */
const STOPPED = 0.05;
/**
 * The steepest ground a slide climbs (rise a metre; G-1197), read a metre before it: a character
 * controller's slope limit, its step offset the rise within the metre under it (a kerb, the feet's step).
 * Steeper is a wall. A metre, not the body's width: the terrain's paving lifts make a slope of 0.4 one of
 * 0.7 over a quarter of a metre.
 */
const CLIMB = 0.5;
const AHEAD = 1;
/** A bank's rise within `BODY_R` before the body that touches it: a solid's top this much over the floor is a wall (`hitWall`'s 0.1). */
const TOUCH = 0.1;
/**
 * The deepest step down the slide keeps to the floor (m; G-1223): the lying body's thickness, the step it lies across (`strikeWorld`'s
 * `LIES`), as a walker's step down within her step height (a stair's tread, a kerb). Deeper, it slides off the edge and falls.
 */
export const DROP = 2 * LYING;
/** The longest a throw lasts (s): a safety net for a body caught in a corner. */
const LONGEST = 8;
/** Sliding friction of a body on the road (Searle; Wood 1988): drawn in this span. */
export const MU = { from: 0.5, to: 0.7 } as const;

/** The floor under a throw's body is read from this far over its centre down: a kerb's rise within it is floor, not a wall. */
export const FLOOR_FROM = 0.5;

/** The world the body flies through: the floor under a point (from a height down, `FLOOR_FROM` over the body's centre), a wall's push out of a circle and the ceilings. */
export interface StrikeWorld {
  floor(x: number, z: number, from: number): number;
  /** The push (x, z) out of the solids for a circle of radius `r` at (x, z) spanning heights `low`..`high`, or null clear. */
  wall(x: number, z: number, r: number, low: number, high: number): { x: number; z: number } | null;
  /** The lowest underside of a solid over (x, z) above `low` up to `high`, or null (none: the open sky, a world without roofs). */
  ceiling?(x: number, z: number, low: number, high: number): number | null;
}

export interface StrikeStart {
  readonly kind: StrikeKind;
  /** The closing speed (m/s). */
  readonly speed: number;
  /** The pedestrian's feet at the contact. */
  readonly at: Vec3;
  /** The way the car pushes them (unit, on the ground), and the car's own velocity on the ground. */
  readonly push: { readonly x: number; readonly z: number };
  readonly carVel: { readonly x: number; readonly z: number };
  /** Away from the car's middle across the push (unit), for the fender vault. */
  readonly out: { readonly x: number; readonly z: number };
  readonly front: StrikeFront;
  readonly carMass: number;
  /** Uniform draws in [0, 1) from the strike's stream. */
  readonly draw: () => number;
}

export interface StrikePlan {
  readonly kind: StrikeKind;
  readonly track: StrikeTrackPoint[];
  readonly hits: StrikeHit[];
  /** When it leaves the car, lands and comes to rest (s from the contact). */
  readonly launchT: number;
  readonly landT: number;
  readonly rest: { readonly at: Vec3; readonly yaw: number; readonly t: number };
  /** Where and how fast it left the car (the projection speed, Searle's v). */
  readonly launch: { readonly at: Vec3; readonly vel: Vec3 };
  readonly mu: number;
  /** The fastest it went into a wall (m/s, 0 none). */
  readonly wall: number;
  readonly spin: number;
  /** Its momentum's share along the push the car lost (m/s of the pedestrian along it). */
  readonly taken: number;
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A point or a velocity stepped in place. */
type Mut = { x: number; y: number; z: number };
const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

/** How the throw of each class starts: the carried time, the blows on the car, the launch's height and velocity. */
interface Launch {
  readonly carry: number;
  readonly height: number;
  /** Ground speed along the push, across it (out), and up (m/s). */
  readonly along: number;
  readonly side: number;
  readonly up: number;
  readonly parts: readonly { readonly k: number; readonly part: StrikeHit["part"]; readonly y: number }[];
  readonly spin: number;
}

const launchOf = (s: StrikeStart): Launch => {
  const v = s.speed;
  const f = s.front;
  const momentum = s.carMass / (s.carMass + PEDESTRIAN.mass);
  switch (s.kind) {
    case "wrap": {
      // Projection efficiency 0.75-0.9 and a launch of 5-15° (Wood 1988; Searle's angles of a wrap).
      const along = v * lerp(0.75, 0.9, s.draw());
      const up = along * Math.tan(((5 + 10 * s.draw()) * Math.PI) / 180);
      const parts = [
        { k: 0, part: "bumper" as const, y: Math.min(0.5, f.edge) },
        { k: 0.35, part: "bonnet" as const, y: f.edge + 0.05 },
        { k: 1, part: "windscreen" as const, y: f.screen + 0.2 },
      ];
      return { carry: Math.min(0.3, Math.max(0.08, 1.6 / v)), height: f.screen + 0.25, along, side: 0, up, parts, spin: 0 };
    }
    case "roof": {
      const parts = [
        { k: 0, part: "bumper" as const, y: Math.min(0.5, f.edge) },
        { k: 0.25, part: "bonnet" as const, y: f.edge + 0.05 },
        { k: 0.6, part: "windscreen" as const, y: f.screen + 0.2 },
        { k: 1, part: "roof" as const, y: f.roof + 0.1 },
      ];
      const carry = Math.min(0.35, Math.max(0.1, (f.bonnet + 1) / v));
      return { carry, height: f.roof + 0.35, along: v * lerp(0.3, 0.4, s.draw()), side: 0, up: v * lerp(0.18, 0.25, s.draw()), parts, spin: -4 };
    }
    case "somersault": {
      const parts = [
        { k: 0, part: "bumper" as const, y: Math.min(0.5, f.edge) },
        { k: 1, part: "bonnet" as const, y: f.edge + 0.05 },
      ];
      return { carry: Math.min(0.15, Math.max(0.06, 1.2 / v)), height: f.edge + 0.4, along: v * lerp(0.6, 0.7, s.draw()), side: 0, up: v * lerp(0.25, 0.32, s.draw()), parts, spin: 0 };
    }
    case "fender":
      return { carry: 0, height: PEDESTRIAN.com, along: v * 0.5 * momentum, side: v * lerp(0.25, 0.35, s.draw()), up: v * 0.1, parts: [{ k: 0, part: "wing", y: Math.min(0.6, f.edge) }], spin: 0 };
    case "forward":
      // A high front: the pedestrian takes the car's speed (the momentum's share, a plastic contact) at the centre's height.
      return { carry: 0, height: PEDESTRIAN.com, along: v * momentum, side: 0, up: 0, parts: [{ k: 0, part: "bumper", y: Math.min(PEDESTRIAN.com, f.edge) }], spin: 0 };
  }
};

/** Plans the throw (pure but for `world` and `draw`; ADR-0118). */
export const planStrike = (s: StrikeStart, world: StrikeWorld): StrikePlan => {
  const l = launchOf(s);
  const track: StrikeTrackPoint[] = [];
  const hits: StrikeHit[] = [];
  const push = v3(s.push.x, 0, s.push.z);
  const startY = s.at.y + PEDESTRIAN.com;
  const lift = v3(s.at.x + s.carVel.x * l.carry, s.at.y + l.height, s.at.z + s.carVel.z * l.carry);
  // Carried by the car: its velocity on the ground, rising from the centre's height to the launch's, till a wall stops it.
  const carriedAt = (t: number): Vec3 =>
    t < l.carry ? v3(s.at.x + s.carVel.x * t, lerp(startY, lift.y, t / l.carry), s.at.z + s.carVel.z * t) : l.carry > 0 ? lift : v3(s.at.x, startY, s.at.z);
  const carry = carried(s, l.carry, carriedAt, world);
  for (let t = 0; t < carry; t += SAMPLE) track.push({ t, at: carriedAt(t) });
  for (const p of l.parts) {
    const t = l.carry * p.k;
    if (t > carry) continue;
    hits.push({ t, part: p.part, at: v3(s.at.x + s.carVel.x * t, s.at.y + p.y, s.at.z + s.carVel.z * t), dir: push, speed: s.speed });
  }
  const vel = { x: push.x * l.along + s.out.x * l.side, y: l.up, z: push.z * l.along + s.out.z * l.side };
  const launch = { at: carriedAt(carry), vel: { ...vel } };
  const mu = lerp(MU.from, MU.to, s.draw());
  const fly = flyAndSlide(launch.at, vel, carry, mu, world, track, hits);
  const yaw = Math.atan2(fly.dir.x, fly.dir.z) + (s.draw() - 0.5) * 1.2;
  const flight = fly.landT - carry;
  return {
    kind: s.kind,
    track,
    hits,
    launchT: carry,
    landT: fly.landT,
    rest: { at: fly.at, yaw, t: fly.restT },
    launch,
    mu,
    wall: fly.wall,
    spin: s.kind === "somersault" && flight > 0 ? (2 * Math.PI) / flight : l.spin,
    taken: l.along,
  };
};

/**
 * How long the car carries the body (G-1220, G-1217): `most`, or till the body on it meets a solid in the car's way, stepped
 * as the flight is (a swept circle, Ericson's conservative advancement). The car pins it to the wall there and it is
 * launched from the last step clear of it: carried on through, it came off inside a pillar or past a wall, and the pushes
 * out of solids too close together for it, one after another, sent it out through the wall's far side.
 */
const carried = (s: StrikeStart, most: number, at: (t: number) => Vec3, world: StrikeWorld): number => {
  const steps = Math.ceil(most / DT - 1e-9);
  for (let i = 1; i <= steps; i++) {
    const t = Math.min(most, i * DT);
    const p = at(t);
    const out = world.wall(p.x, p.z, BODY_R, p.y - LYING, p.y + CROWN);
    if (out && out.x * s.carVel.x + out.z * s.carVel.z < 0) return (i - 1) * DT;
    // An underside the crown would go on under (`DUCK`, G-1221): the car holds the body at its height, so it is launched under it.
    if ((world.ceiling?.(p.x, p.z, p.y + CROWN - DUCK, p.y + CROWN) ?? null) !== null) return (i - 1) * DT;
  }
  return most;
};

interface Flown {
  readonly at: Vec3;
  readonly landT: number;
  readonly restT: number;
  readonly wall: number;
  /** The way it last moved on the ground (unit), for the lying body's heading. */
  readonly dir: { readonly x: number; readonly z: number };
}

/** The flight from `at` with `vel` at time `t0`, the landing and the slide; writes the track and the blows. */
const flyAndSlide = (at: Vec3, vel: Vec3, t0: number, mu: number, world: StrikeWorld, track: StrikeTrackPoint[], hits: StrikeHit[]): Flown => {
  const p: Mut = { ...at };
  const v: Mut = { ...vel };
  let t = t0;
  let next = t0;
  let landT = -1;
  /** In the air: before the landing, and again off an edge deeper than `DROP` (G-1223). */
  let aloft = true;
  let wall = 0;
  let dir = { x: v.x, z: v.z };
  /** The ground's cos² under the slide, from its last slope's rise over its run (1 on the level): its speed in plan is this cos θ of the speed along the floor. */
  let cos2 = 1;
  let climb: SlideClimb | null = null;
  while (t < LONGEST) {
    if (t >= next - 1e-9) {
      track.push({ t, at: { ...p } });
      next = t + SAMPLE;
    }
    const flying = aloft;
    if (flying) v.y -= G * DT;
    else {
      // The slide: Coulomb friction against the way it goes, to a stop; on a slope cos²θ of the level's in plan (the ground presses with cos θ of the weight, the speed in plan is cos θ of the ground's).
      const speed = Math.hypot(v.x, v.z);
      if (speed < STOPPED) break;
      const k = Math.max(0, speed - mu * G * DT * cos2) / speed;
      v.x *= k;
      v.z *= k;
    }
    // A bank too steep to slide up stops the slide as a wall does, before it climbs it (G-1197).
    const bank = flying ? 0 : hitBank(p, v, world);
    const was = { ...p };
    p.x += v.x * DT;
    p.y += v.y * DT;
    p.z += v.z * DT;
    t += DT;
    const roof = flying ? hitCeiling(was, p, v, world) : 0;
    if (roof > WALL_FELT) {
      hits.push({ t, part: "wall", at: { ...p }, dir: { x: 0, y: -1, z: 0 }, speed: roof });
      wall = Math.max(wall, roof);
    }
    // The ground's wall before the solids': pushed out of a solid first, the body could stand over its crown and land on it.
    const ledge = flying ? hitLedge(was, p, v, world) : 0;
    const shove = hitWall(p, v, world);
    let floor = world.floor(p.x, p.z, p.y + FLOOR_FROM);
    let steep: number | null = null;
    if (climb && !flying) {
      const run = Math.hypot(p.x - was.x, p.z - was.z);
      steep = hitSteep(was, p, v, world, climb, floor);
      if (steep === null) climb.go(run, floor);
      else floor = was.y - LYING;
    }
    const into = Math.max(bank, ledge, shove, steep ?? 0);
    if (into > WALL_FELT) {
      hits.push({ t, part: "wall", at: { ...p }, dir: unitXZ(-v.x, -v.z), speed: into });
      wall = Math.max(wall, into);
    }
    if (flying && p.y <= floor + LYING) {
      // The landing (Searle): the fall's speed lost, and with it the friction's impulse off the speed along the road.
      const fall = -v.y;
      hits.push({ t, part: "ground", at: { x: p.x, y: floor, z: p.z }, dir: { x: 0, y: 1, z: 0 }, speed: Math.max(0, fall) });
      const speed = Math.hypot(v.x, v.z);
      const k = speed > 0 ? Math.max(0, speed - mu * Math.max(0, fall)) / speed : 0;
      v.x *= k;
      v.z *= k;
      v.y = 0;
      if (landT < 0) landT = t;
      aloft = false;
      climb = new SlideClimb(floor);
      cos2 = 1;
      track.push({ t, at: { x: p.x, y: floor + LYING, z: p.z } });
      next = t + SAMPLE;
    } else if (!flying && floor + LYING < p.y - DROP) {
      // Off an edge deeper than a step (G-1223): the floor is gone from under the body, as a walker's past her step down
      // (Unreal's PhysWalking → StartFalling): it falls from where it left the edge and lands as from the flight, not set
      // down metres lower in one step, the track's segment through the edge's corner.
      aloft = true;
      track.push({ t, at: { ...p } });
      next = t + SAMPLE;
    }
    if (!flying && !aloft && steep === null) cos2 = slope(v, was, p, floor + LYING, cos2);
    if (!aloft) p.y = floor + LYING;
    if (Math.hypot(v.x, v.z) > 0.2) dir = { x: v.x, z: v.z };
  }
  if (landT < 0) landT = t;
  const restAt = { ...p };
  const last = track[track.length - 1];
  if (!last || last.t < t) track.push({ t, at: restAt });
  const d = Math.hypot(dir.x, dir.z) || 1;
  return { at: restAt, landT, restT: t, wall, dir: { x: dir.x / d, z: dir.z / d } };
};

/**
 * The weight's share along the floor over a step of the slide from `a` to `b` (G-1206), kept as the speed
 * along the floor, `cos2` the ground's cos²θ under it till now: the speed along the floor loses 2g·rise of
 * its square, as a block's on an incline (a = g (sin θ − μ cos θ) down it), and keeps it over a kink, so
 * the speed in plan is its cos θ on the ground it goes on (a hump costs going up what it gives going down).
 * Steeper than 1 in 1 within a step is a step, not a slope (a kerb, a drop, a wall's push onto a ledge):
 * up one costs the same 2g·rise, down one gives nothing (the fall's speed goes into its landing), so no
 * run of kerbs up and ramps down pumps the slide on. The ground's cos² for the next step.
 */
const slope = (v: Mut, a: Mut, b: Mut, y: number, cos2: number): number => {
  const rise = y - a.y;
  if (rise === 0 && cos2 === 1) return 1;
  const run = Math.hypot(b.x - a.x, b.z - a.z);
  const step = Math.abs(rise) > run;
  if (step && rise < 0) return cos2;
  const next = step ? cos2 : (run * run) / (run * run + rise * rise);
  const sq = v.x * v.x + v.z * v.z;
  if (sq === 0) return next;
  const k = Math.sqrt((Math.max(0, sq / cos2 - 2 * G * rise) * next) / sq);
  v.x *= k;
  v.z *= k;
  return next;
};

const unitXZ = (x: number, z: number): Vec3 => {
  const d = Math.hypot(x, z) || 1;
  return { x: x / d, y: 0, z: z / d };
};

/** Out of the walls: moves `p` out, takes the velocity into the wall away (a little bounce); the speed it had into it. */
const hitWall = (p: Mut, v: Mut, world: StrikeWorld): number => {
  const out = world.wall(p.x, p.z, BODY_R, p.y - LYING, p.y + CROWN);
  if (!out) return 0;
  const len = Math.hypot(out.x, out.z);
  if (len < 1e-9) return 0;
  p.x += out.x;
  p.z += out.z;
  return bounce(v, out.x / len, out.z / len);
};

/**
 * A slab's underside the body flies up into on the step from `was` to `p` (G-1205), or the ceiling it flies along stepping
 * down over its way within `DUCK` of its crown (`steppedDown`, G-1221): it stops under it, the speed into it taken away
 * (`offCeiling`), as a wall stops it in plan; the speed it had into it. Else it flew up through the slab, and landed on it a
 * storey higher, or fell back through it.
 */
const hitCeiling = (was: Mut, p: Mut, v: Mut, world: StrikeWorld): number => {
  if (!world.ceiling) return 0;
  const under = (v.y > 0 ? world.ceiling(p.x, p.z, was.y + CROWN, p.y + CROWN) : null) ?? steppedDown(was, p, world.ceiling);
  if (under === null) return 0;
  p.y = under - CROWN - HAIR;
  return offCeiling(v, world.ceiling, p.x, p.z, under);
};

/**
 * The underside within `DUCK` under the crown at `p` where the ceiling over `was` is at most `DUCK` over it: an inner edge of
 * one ceiling in steps (G-1221), as a chain shape's between its segments (Box2D's ghost vertices), not a slab's edge met from
 * under the open sky or a beam deeper than the step, which stay walls (`strikeWorld`'s `wall`). Null where none.
 */
const steppedDown = (was: Mut, p: Mut, ceiling: NonNullable<StrikeWorld["ceiling"]>): number | null => {
  const crown = p.y + CROWN;
  const next = ceiling(p.x, p.z, crown - DUCK, crown);
  return next !== null && ceiling(was.x, was.z, next, next + DUCK) !== null ? next : null;
};

/**
 * Takes the velocity into the ceiling at (x, z) away (a little bounce), its face facing down across the gradient of its
 * steps across `AHEAD` about the point (the undersides within `DUCK` of `under`), as the ground's face is taken (`offGround`):
 * a ramp's cover in steps glances as the slope it stands for, a body flying along it takes the slope's sine of its speed, not
 * the speed into a step's face (G-1221). A level underside takes the speed up into it, as before. The speed into it.
 */
const offCeiling = (v: Mut, ceiling: NonNullable<StrikeWorld["ceiling"]>, x: number, z: number, under: number): number => {
  const e = AHEAD / 2;
  const at = (ax: number, az: number): number => ceiling(ax, az, under - DUCK, under + DUCK) ?? under;
  const gx = at(x + e, z) - at(x - e, z);
  const gz = at(x, z + e) - at(x, z - e);
  if (gx === 0 && gz === 0) {
    if (v.y <= 0) return 0;
    const into = v.y;
    v.y = -into * WALL_BOUNCE;
    return into;
  }
  // The face's normal out of the slab, downwards: (gx, -1, gz) over its length.
  const n = Math.hypot(gx, 1, gz);
  const [nx, ny, nz] = [gx / n, -1 / n, gz / n];
  const into = -(v.x * nx + v.y * ny + v.z * nz);
  if (into <= 0) return 0;
  v.x += nx * into * (1 + WALL_BOUNCE);
  v.y += ny * into * (1 + WALL_BOUNCE);
  v.z += nz * into * (1 + WALL_BOUNCE);
  return into;
};

/** Takes the velocity into a wall facing (nx, nz) away (a little bounce); the speed it had into it. */
const bounce = (v: Mut, nx: number, nz: number): number => {
  const into = -(v.x * nx + v.z * nz);
  if (into <= 0) return 0;
  v.x += nx * into * (1 + WALL_BOUNCE);
  v.z += nz * into * (1 + WALL_BOUNCE);
  return into;
};

/**
 * A bank steeper than `CLIMB` before a body sliding on the floor at `p` (G-1197), once the body touches it
 * (its rise past `TOUCH` within `BODY_R`, as a solid's wall is met at `BODY_R`): a wall facing down its slope
 * there (the floor's gradient across `AHEAD` about the touch, or back along the way for a sheer step). Till
 * then the body slides on to it over the level floor before it. The blow is the speed into its face, the
 * speed into it times the slope's sine: a sheer wall's whole, a bank of 1 in 2 under half.
 * Down a drop within `DROP` the slide goes on as before: the floor under it is where it lies next; deeper, the body falls (G-1223).
 */
const hitBank = (p: Mut, v: Mut, world: StrikeWorld): number => {
  const speed = Math.hypot(v.x, v.z);
  if (speed < 1e-9) return 0;
  const floor = (x: number, z: number): number => world.floor(x, z, p.y + FLOOR_FROM);
  const here = p.y - LYING;
  const ux = v.x / speed;
  const uz = v.z / speed;
  const rise = floor(p.x + ux * AHEAD, p.z + uz * AHEAD) - here;
  if (rise <= CLIMB * AHEAD) return 0;
  const ax = p.x + ux * BODY_R;
  const az = p.z + uz * BODY_R;
  if (floor(ax, az) - here <= TOUCH) return 0;
  return (offGround(v, floor, ax, az) * rise) / Math.hypot(rise, AHEAD);
};

/**
 * Takes the velocity into the ground's face at (ax, az) away (a little bounce), the face facing down the floor's gradient
 * across `AHEAD` about it, against the way it goes: else (a sheer step, a saddle) straight back. The speed it had into it.
 */
const offGround = (v: Mut, floor: (x: number, z: number) => number, ax: number, az: number): number => {
  const e = AHEAD / 2;
  const gx = floor(ax + e, az) - floor(ax - e, az);
  const gz = floor(ax, az + e) - floor(ax, az - e);
  const g = Math.hypot(gx, gz);
  const speed = Math.hypot(v.x, v.z);
  const down = g > 1e-9 && gx * v.x + gz * v.z > 0;
  return down ? bounce(v, -gx / g, -gz / g) : bounce(v, -v.x / speed, -v.z / speed);
};

/**
 * A wall of the ground the flying body meets at its front (G-1213), as a character controller's step offset: the floor
 * `BODY_R` ahead of it more than a kerb (`FLOOR_FROM`) over the floor under its centre and more than `TOUCH` over its
 * back, as a solid's top is a wall to it (`hitWall`). A cut's or a pit's side with no solid down to its floor: it stops
 * there, back where it was in plan, its speed into the face taken away; the speed it had into it. Else it landed on the
 * face's crown, metres higher. A solid's top is a floor only under its back (`StrikeWorld.floor`), so this is the ground's.
 */
const hitLedge = (was: Mut, p: Mut, v: Mut, world: StrikeWorld): number => {
  const speed = Math.hypot(v.x, v.z);
  if (speed < 1e-9) return 0;
  const floor = (x: number, z: number): number => world.floor(x, z, p.y + FLOOR_FROM);
  const ax = p.x + (v.x / speed) * BODY_R;
  const az = p.z + (v.z / speed) * BODY_R;
  const top = floor(ax, az);
  if (top <= p.y - LYING + TOUCH || top - floor(p.x, p.z) <= FLOOR_FROM) return 0;
  p.x = was.x;
  p.z = was.z;
  return offGround(v, floor, ax, az);
};

/**
 * A step of the slide onto a floor over the slope limit along its way (`SlideClimb`) that the bank's probe ahead missed
 * (G-1219): a strip of ground under a metre deep between two lower floors (a bridge's deck where the bank under it rises
 * within its headroom), an edge met at a glance, a bank whose gradient about the probe is a deck's seam's. It stops there,
 * back where it was in plan, its speed into the face taken away (as `hitBank`'s, the face's sine of it); the speed into
 * the face, or null for a step within the limit. The step back is no step of the slope (`slope`): it went nowhere.
 */
const hitSteep = (was: Mut, p: Mut, v: Mut, world: StrikeWorld, climb: SlideClimb, floor: number): number | null => {
  const most = climb.most(Math.hypot(p.x - was.x, p.z - was.z));
  if (floor <= most) return null;
  const rise = floor - most + CLIMB * AHEAD;
  const at = (x: number, z: number): number => world.floor(x, z, p.y + FLOOR_FROM);
  const into = offGround(v, at, p.x, p.z);
  p.x = was.x;
  p.z = was.z;
  return (into * rise) / Math.hypot(rise, AHEAD);
};

/**
 * The slope limit along the slide's way (G-1219): the highest floor it goes on next is, over every floor it went on since
 * the landing, `CLIMB` a metre of the way since, a metre at least (`AHEAD`), so no stretch of it climbs steeper than the
 * slope limit, nor a step higher than the rise of a metre. `hitBank` reads it ahead of the body at a point; this, the way
 * the body goes. The floors of the last metre kept rising from the lowest (a sliding window's minimum: a floor no lower
 * than a later one never bounds it again), the older ones folded into one bound.
 */
class SlideClimb {
  private way = 0;
  /** The least floor less `CLIMB` times its way of those over a metre back. */
  private old = Infinity;
  private readonly ways: number[] = [];
  private readonly floors: number[] = [];
  private head = 0;

  constructor(floor: number) {
    this.keep(floor);
  }

  /** The highest floor the slide may go on `run` further on. */
  most(run: number): number {
    const way = this.way + run;
    let old = this.old;
    let i = this.head;
    for (; i < this.ways.length && this.ways[i]! < way - AHEAD; i++) old = Math.min(old, this.floors[i]! - CLIMB * this.ways[i]!);
    const near = i < this.floors.length ? this.floors[i]! + CLIMB * AHEAD : Infinity;
    return Math.min(near, old + CLIMB * way);
  }

  /** The slide went `run` further on, onto the floor at `floor`. */
  go(run: number, floor: number): void {
    this.way += run;
    for (; this.head < this.ways.length && this.ways[this.head]! < this.way - AHEAD; this.head++) this.old = Math.min(this.old, this.floors[this.head]! - CLIMB * this.ways[this.head]!);
    this.keep(floor);
  }

  private keep(floor: number): void {
    while (this.floors.length > this.head && this.floors[this.floors.length - 1]! >= floor) {
      this.floors.pop();
      this.ways.pop();
    }
    this.floors.push(floor);
    this.ways.push(this.way);
  }
}
