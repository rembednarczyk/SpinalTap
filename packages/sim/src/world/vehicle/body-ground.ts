import type { VehicleModel, VehicleSpec } from "@seki/core";
import { DRIVE_OVER, type MovingBody, restHeight } from "./body";
import { type Contact, answer, opposed, pushOut, solve } from "./contact";
import { type Quat, type V3, add, cross, dot, length, normalize, scale, sub, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import type { CarGround } from "./suspension";

/*
 * The body against the ground (G-1158). The wheels' rays (`suspension.ts`) carry the car up what they
 * reach; a bank steeper than that (W-3's basin's, 1.7 m over 1.5 m) rose past the front mounts, the
 * rays saw no ground, and the body drove into the terrain and fell under the map. The pattern: the
 * raycast vehicle (Bullet's `btRaycastVehicle`), whose chassis is a rigid body meeting the ground by
 * its own collision shape; the contacts solved by sequential impulses (a point with its mirror across
 * the body at once, Box2D's block solver, G-1227) and pushed out of the ground as
 * Box2D's position solver does (Catto, "Iterative Dynamics with Temporal Coherence", GDC 2005;
 * nonlinear Gauss-Seidel), the push shared between moving and turning the body as an impulse is.
 * Unlike Bullet's chassis, the shape is a few points of the box against the height field each substep
 * (a box's vertices against a height field, as ODE's), and they lie `DRIVE_OVER` over the floor at
 * rest: what a car drives over (a kerb, a body on the road) is the wheels' (a character controller's
 * step offset), as against the solids (`collideSolids`); higher ground the body meets.
 */

/** Coulomb friction of the body sliding on the ground (a bumper on asphalt or turf; Bullet's default). */
export const SCRAPE = 0.5;

/**
 * Ground more than this over a point is not ground the body meets but a wall's far side (the earth
 * round P-1 or a trench, its wall a solid, `collideSolids`): as for the wheels' rays (`groundHit`).
 */
const WALL = 0.5;

/** How far either side of a point its ground's slope is read (m), as `groundNormal`'s. */
const E = 0.25;

/** Of two one-sided slopes the gentler (minmod): on a slope both alike, at a step the side the point is on. */
const minmod = (a: number, b: number): number => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);

/**
 * The ground's normal under a point (`h` its height there) from one-sided differences, the gentler of
 * each pair (G-1158 round 4). The central difference (`groundNormal`) straddles a step within `E` of
 * its edge and reads a 2 m step as a slope of 76°: the push out of the floor at its foot went sideways,
 * the point sank past `WALL` and the car fell through the lower floor.
 */
const contactNormal = (g: CarGround, x: number, z: number, h: number): V3 => {
  const dx = minmod(h - g.heightAt(x - E, z, h), g.heightAt(x + E, z, h) - h);
  const dz = minmod(h - g.heightAt(x, z - E, h), g.heightAt(x, z + E, h) - h);
  return normalize(v3(-dx, E, -dz));
};

/** How far beside a point under the ground the open air is sought (m), and in steps of how much: a step's face nearer than the ground over it is a wall to it. */
const FACE = { reach: 0.5, step: 0.05 } as const;

/** The eight level ways out through a step's face. */
const AROUND: readonly V3[] = Array.from({ length: 8 }, (_, k) => v3(Math.sin((k * Math.PI) / 4), 0, Math.cos((k * Math.PI) / 4)));

/** A face of the body a point lies on (G-1204): the body's pose, the point in its frame and the face's half extents across it. */
interface Face {
  readonly pos: V3;
  readonly q: Quat;
  readonly local: V3;
  readonly half: { readonly x: number; readonly z: number };
}

/**
 * The normal of the face of the body a point under the ground lies on, where the ground's edge is in
 * the face (G-1204): the separating axis's least overlap between a box's face and a step's edge is the
 * face's normal (Box2D's `b2CollidePolygons`: the box's face the reference face, the step's edge the
 * incident feature; Ericson, "Real-Time Collision Detection", 5.2.1). Walked from the point along the
 * face the way it goes deeper into the ground (`n` the ground's normal), the face comes out of the
 * ground again within `FACE.reach`, before its own outline ends. Else the face's outline (a row's end,
 * a side) goes deepest, as a vertex into the ground's face, and the ground's normal stands. Along the
 * ground's normal, a car's floor tipped 45° nose down over a ledge had the friction of a level floor
 * (`SCRAPE` across it) and hung on the edge with its wheels in the air. Only with the ground's normal
 * outside the face's cone of friction (over atan `SCRAPE` off its normal): within it either normal
 * holds a body at rest alike, and the ground's spares a body sliding over a crest the blow the face's
 * makes of its speed along the ground (the internal edges of Bullet's `btAdjustInternalEdgeContacts`):
 * with the face's always, 20 groups of cars of the probe went over in its ditches and dips, not 9.
 */
const edgeNormal = (g: CarGround, n: V3, f: Face): V3 | null => {
  const up = toWorld(f.q, v3(0, f.local.y < 0 ? 1 : -1, 0));
  const deeper = sub(scale(up, dot(n, up)), n);
  if (up.y <= 0 || dot(n, up) > 1 / Math.hypot(1, SCRAPE)) return null;
  const d = toBody(f.q, normalize(deeper));
  const clamp = (v: number, e: number): number => Math.max(-e, Math.min(e, v));
  let last = f.local;
  for (let t: number = FACE.step; t <= FACE.reach + 1e-9; t += FACE.step) {
    const local = v3(clamp(f.local.x + d.x * t, f.half.x), f.local.y, clamp(f.local.z + d.z * t, f.half.z));
    // The face's outline turns the way off the way in: its own edge goes deepest, not the ground's.
    if (length(sub(local, last)) < FACE.step / 2) return null;
    last = local;
    const w = add(f.pos, toWorld(f.q, local));
    if (g.heightAt(w.x, w.z, w.y) <= w.y) return up;
  }
  return null;
};

/**
 * The way a point under the ground (`h` over it) gets out, and how far along it (G-1158 round 5): the
 * ground's steps are solids to the body, a point pushed out the shorter way, as a box out of a box
 * (the separating axis's least overlap). Open air beside it nearer than the ground over it: it is in
 * a step's face, out sideways (a car rolling against a ledge's face no longer sinks into it, nor
 * through it under the lower floor). Else up onto the ground along its normal, or along its face's
 * where the ground's edge is in it (`edgeNormal`), while within `WALL`; deeper with no face near it
 * is a wall's far side, no ground of the body's.
 */
const wayOut = (g: CarGround, p: V3, h: number, face: Face): { n: V3; depth: number } | null => {
  const under = h - p.y;
  const open = (n: V3, d: number): boolean => g.heightAt(p.x + n.x * d, p.z + n.z * d, p.y) <= p.y;
  for (let d: number = FACE.step; d <= Math.min(under, FACE.reach) + 1e-9; d += FACE.step) {
    // Each way open within this step, its distance narrowed down (a slanting way reaches the face
    // within the same step as the straight one): the nearest is the face's normal.
    let best: { n: V3; depth: number } | null = null;
    for (const n of AROUND) {
      if (!open(n, d)) continue;
      let [lo, hi] = [d - FACE.step, d];
      for (let k = 0; k < 6; k++) [lo, hi] = open(n, (lo + hi) / 2) ? [lo, (lo + hi) / 2] : [(lo + hi) / 2, hi];
      if (!best || hi < best.depth) best = { n, depth: hi };
    }
    if (best) return best;
  }
  if (under > WALL) return null;
  const ground = contactNormal(g, p.x, p.z, h);
  const n = edgeNormal(g, ground, face) ?? ground;
  return { n, depth: under * n.y };
};

/** Its up nearer the vertical than this (cos 45°): its roof cannot reach the ground, only its floor is asked. */
export const UPRIGHT = 0.7;

/**
 * How far apart the body's points lie along a stretch of its level that the ground nears (m), at most
 * (G-1195, G-1198). Point samples against a height field miss what of the ground rises between them:
 * a step's edge went 0.6 m into the floor between its sides' points under a car rolling off it, and
 * between its front and middle rows (2.25 m apart) under one driven nose first off it; it hung on the
 * edge with its middle in the step. Between two points `s` apart the edge reaches in `s/2` at most
 * (tipped 45°): at 0.3 m with the floor's `DRIVE_OVER` it stays within the kerb a car drives over.
 */
const SPACING = 0.3;

/**
 * How near the ground at an end of a stretch may come to the stretch's lower end (m) before the ground
 * between its ends is sampled: more than the body moves in a substep at 20 m/s, less than its floor's
 * `DRIVE_OVER` over level ground (a car on its wheels on a road samples its ends alone).
 */
const NEAR = 0.1;

/**
 * How far over the ground a point whose mirror is under it still meets it (m, G-1227): Box2D's
 * `b2_linearSlop`, the tolerance its collision keeps a nearly level edge's two points in one manifold
 * with. Tilted by less, a car's corner came down alone and took the impulse of both.
 */
const SLOP = 0.005;

/** A stretch of a level between two of its ends (their indices), and its points between them, `SPACING` apart at most. */
interface Stretch {
  readonly a: number;
  readonly b: number;
  readonly between: readonly V3[];
}

/** A level of the body's points (its frame): the ends of its rows at its front, middle and back, its rows across and its sides' stretches between the rows, left and right. */
interface Level {
  readonly ends: readonly V3[];
  readonly rows: readonly Stretch[];
  readonly sides: readonly (readonly [Stretch, Stretch])[];
}

/** The points a stretch from `a` to `b` has between its ends, `SPACING` apart at most. */
const between = (a: V3, b: V3): V3[] => {
  const n = Math.ceil(length(sub(b, a)) / SPACING);
  return Array.from({ length: n - 1 }, (_, k) => add(a, scale(sub(b, a), (k + 1) / n)));
};

/** The ends' indices of a level's rows across (front, middle, back) and of its sides' stretches (front and back, each left and right). */
const ROWS = [
  [0, 1],
  [2, 3],
  [4, 5],
] as const;
const SIDES = [
  [
    [0, 2],
    [1, 3],
  ],
  [
    [2, 4],
    [3, 5],
  ],
] as const;

/** A level at `y` of a body's half extents `x`, `z`: its rows' ends (front, middle, back; left, right) and its stretches. */
const levelAt = (x: number, y: number, z: number): Level => {
  const ends = [z, 0, -z].flatMap((at) => [v3(-x, y, at), v3(x, y, at)]);
  const stretch = ([a, b]: readonly [number, number]): Stretch => ({ a, b, between: between(ends[a]!, ends[b]!) });
  return { ends, rows: ROWS.map(stretch), sides: SIDES.map(([l, r]) => [stretch(l), stretch(r)] as const) };
};

/** A model's levels: its floor `DRIVE_OVER` over the floor at rest, and its roof (`y` the levels' heights); and its floor's points over its whole outline (`floorUnder`). */
interface Frame {
  readonly y: readonly [number, number];
  readonly floor: Level;
  readonly roof: Level;
  readonly area: readonly V3[];
}

/** A level's points over its whole outline: its rows' points across each point of its left side, so its rows and sides among them. */
const areaOf = ({ ends }: Level): V3[] => {
  const across = [ends[0]!, ...between(ends[0]!, ends[1]!), ends[1]!];
  const along = [ends[0]!, ...between(ends[0]!, ends[2]!), ends[2]!, ...between(ends[2]!, ends[4]!), ends[4]!];
  return along.flatMap((z) => across.map((x) => v3(x.x, x.y, z.z)));
};

/**
 * Each model's levels, made once (G-1198; the Flyweight, "Game Programming Patterns"): the body's
 * points are its spec's, shared by every car of the model and its every substep, not made anew each.
 */
const FRAMES = new Map<VehicleModel, Frame>();

/**
 * The body's points that meet the ground (its frame): on its floor `DRIVE_OVER` over the floor at rest,
 * and on its roof, which a car on its side or its roof lies on (round 2, the user's decision of 6.12:
 * nothing of it goes through the ground).
 */
const frameOf = (model: VehicleModel, spec: VehicleSpec): Frame => {
  const y = [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight] as const;
  const made = FRAMES.get(model);
  if (made && made.y[0] === y[0] && made.y[1] === y[1] && made.floor.ends[1]!.x === spec.half.x && made.floor.ends[0]!.z === spec.half.z) return made;
  const floor = levelAt(spec.half.x, y[0], spec.half.z);
  const frame = { y, floor, roof: levelAt(spec.half.x, y[1], spec.half.z), area: areaOf(floor) };
  FRAMES.set(model, frame);
  return frame;
};

/** Where a body is and how it is turned. */
type Pose = Pick<MovingBody, "pos" | "q">;

/** A point of a level (its frame) and, at its rows' ends, the ground read under it. */
interface Point {
  readonly local: V3;
  readonly h?: number;
}

/** A row's points (left to right) paired with their mirrors across the body, from its ends in: the middle one, with an odd count, alone. */
const mirrored = (row: readonly Point[]): Point[][] =>
  Array.from({ length: Math.ceil(row.length / 2) }, (_, k) => (k === row.length - 1 - k ? [row[k]!] : [row[k]!, row[row.length - 1 - k]!]));

/**
 * The points of a level that may meet the ground (G-1198), each with its mirror across the body where
 * it has one (G-1227), and the ground under each of its ends: its
 * rows' ends always, the points of a stretch between them where the ground at one of its ends comes
 * within `NEAR` of the lower end, and with `whole` its rows' points always (G-1195: a ridge between
 * the wheels, narrower than the car and higher than the floor over the road, has a row's ends on the
 * road either side of it). A conservative bound's test before the fine one (Ericson, "Real-Time
 * Collision Detection", ch. 4, a bounding volume's overlap before the exact test; as the maximum
 * mipmaps of a height field's ray tracing, Tevs et al. 2008): the ground between the ends of a stretch
 * rising no higher than at the higher of them (a step, a slope, a ramp's crest), and the stretch's
 * floor between them sinking no lower than at its lower end, with no overlap of the two nothing of
 * the ground meets it. A straight step's edge across the level goes deepest into it where it crosses
 * its outline (a plane's height along a line is extreme at its ends), so its sides sampled finely
 * bound it as its rows across do. Unlike sampling its sides finely always (a sedan's 2 × 14 points
 * more a level), a car on a road reads its rows alone, as before; what a side's stretch misses is
 * ground rising between two rows higher than at both, in under their 2.25 m (a hump across the car
 * between its wheels), which the rows alone missed before too.
 */
const meeting = (body: Pose, level: Level, g: CarGround, whole: boolean): Point[][] => {
  const ends = level.ends.map((local) => {
    const p = add(body.pos, toWorld(body.q, local));
    return { local, y: p.y, h: g.heightAt(p.x, p.z, p.y) };
  });
  const near = ({ a, b }: Stretch): boolean => Math.max(ends[a]!.h, ends[b]!.h) > Math.min(ends[a]!.y, ends[b]!.y) - NEAR;
  const read = (s: Stretch): Point[] => s.between.map((local) => ({ local }));
  const groups: Point[][] = [];
  // Each row's points from its ends in, each with its mirror (G-1227).
  for (const row of level.rows) groups.push(...mirrored([ends[row.a]!, ...(whole || near(row) ? read(row) : []), ends[row.b]!]));
  for (const [left, right] of level.sides) {
    const [l, r] = [near(left) ? read(left) : [], near(right) ? read(right) : []];
    if (l.length && r.length) groups.push(...l.map((p, k) => [p, r[k]!]));
    else groups.push(...[...l, ...r].map((p) => [p]));
  }
  return groups;
};

/**
 * The deepest a point of a body of `model` at `pose` goes under the ground (m, negative clear of it):
 * of its floor's and (with `roof`) its roof's, as `groundContacts` reads them but for its rows' points between
 * their ends where the ground is not near them (G-1198, a turn's sweep, `righting.ts`: read for
 * many poses, a ridge between its wheels not worth their cost); with `whole` as `groundContacts` reads
 * them (a spot a turn sets it down on, read once, G-1203 round 2).
 */
export const bodyUnder = (model: VehicleModel, spec: VehicleSpec, pose: Pose, g: CarGround, roof = true, whole = false): number => {
  const frame = frameOf(model, spec);
  let deepest = -Infinity;
  for (const level of roof ? [frame.floor, frame.roof] : [frame.floor]) {
    for (const group of meeting(pose, level, g, whole)) {
      for (const { local, h: read } of group) {
        const p = add(pose.pos, toWorld(pose.q, local));
        deepest = Math.max(deepest, (read ?? g.heightAt(p.x, p.z, p.y)) - p.y);
      }
    }
  }
  return deepest;
};

/**
 * The deepest a point of the floor of a body of `model` at `pose` goes under the ground (m, negative
 * clear of it), its floor read over its whole outline (G-1209): its rows' and sides' points and those
 * between them, `SPACING` apart at most.
 */
export const floorUnder = (model: VehicleModel, spec: VehicleSpec, pose: Pose, g: CarGround): number => {
  let deepest = -Infinity;
  for (const local of frameOf(model, spec).area) {
    const p = add(pose.pos, toWorld(pose.q, local));
    deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
  }
  return deepest;
};

/**
 * A pair of points at one spot out opposite ways (`opposed`, G-1256, ADR-0120 D3): the floor in the
 * facing sides of two blocks, which no move of the body takes out. Both go out along their level's face
 * instead (up the body for its floor, as `edgeNormal`), as deep as the ground over them: the floor's
 * least overlap with the two blocks, the separating axis's. So set, the pair is well conditioned.
 * Null with the face turned from the sky.
 */
const alongFace = (car: CarState, g: CarGround, cs: readonly Contact[]): Contact[] | null => {
  const faced = cs.map((c) => {
    const n = toWorld(car.q, v3(0, toBody(car.q, c.r).y < 0 ? 1 : -1, 0));
    const p = add(car.pos, c.r);
    return { r: c.r, n, depth: (g.heightAt(p.x, p.z, p.y) - p.y) * n.y };
  });
  return faced.every((c) => c.n.y > 0) ? faced : null;
};

/**
 * Each point of the body under the ground (seen from it, as a wheel's mount sees it): out on the
 * ground's plane and its speed into the ground taken out (`pushOut`), then, up to `SCRAPE` of that,
 * its slide along it. A point and its mirror across the body (left and right) go out together, as
 * one contact of the body's edge (G-1227: Box2D's two-point manifold and its block solver): solved
 * one after the other from the left, the first took the impulse of both and rolled the car onto its
 * side over a dip alike under both its sides. The mirror within `SLOP` over the ground goes with it.
 */
export const groundContacts = (car: CarState, spec: VehicleSpec, g: CarGround, h: number): void => {
  const body = answer(car, spec);
  const frame = frameOf(car.model, spec);
  const levels = toWorld(car.q, v3(0, 1, 0)).y < UPRIGHT ? [frame.floor, frame.roof] : [frame.floor];
  // The ground read under an end stands until a contact moves the body.
  let moved = false;
  const under = ({ local, h: read }: Point, margin: number): Contact | null => {
    const r = toWorld(car.q, local);
    const p = add(car.pos, r);
    const h = read !== undefined && !moved ? read : g.heightAt(p.x, p.z, p.y);
    if (h + margin <= p.y) return null;
    const way = wayOut(g, p, h, { pos: car.pos, q: car.q, local, half: spec.half });
    return way && { r, n: way.n, depth: way.depth };
  };
  // Each point's slide along the ground, `SCRAPE` of its push out at most, the two solved together.
  const scrape = (cs: readonly Contact[], jn: readonly number[]): void => {
    const sliding = cs.flatMap((c, i) => {
      const vp = add(car.vel, cross(car.ang, c.r));
      const slide = sub(vp, scale(c.n, dot(vp, c.n)));
      const s = length(slide);
      return jn[i]! > 0 && s >= 1e-6 ? [{ r: c.r, d: scale(slide, -1 / s), s, cap: SCRAPE * jn[i]! }] : [];
    });
    if (sliding.length === 0) return;
    const x = solve(body, sliding.map((p) => p.r), sliding.map((p) => p.d), sliding.map((p) => p.s));
    sliding.forEach((p, i) => body.push(p.r, scale(p.d, Math.min(x[i]!, p.cap))));
  };
  for (const group of levels.flatMap((level) => meeting(car, level, g, true))) {
    const first = group.map((p) => under(p, 0));
    if (!first.some((c) => c)) continue;
    const found = group.map((p, i) => first[i] ?? under(p, SLOP)).filter((c): c is Contact => c !== null);
    const contacts = opposed(body, found) ? (alongFace(car, g, found) ?? found) : found;
    moved = true;
    const jn = pushOut(car, spec, contacts, h);
    scrape(contacts, jn);
  }
};
