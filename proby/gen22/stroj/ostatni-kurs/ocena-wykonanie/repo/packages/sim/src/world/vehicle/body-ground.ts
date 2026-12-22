import type { VehicleModel, VehicleSpec } from "@seki/core";
import { DRIVE_OVER, type MovingBody, restHeight } from "./body";
import { type Contact, answer, opposed, pushOut, solve } from "./contact";
import { type Quat, type V3, add, cross, dot, length, normalize, pointAt, scale, sub, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import { type CarGround, outAlong, seenLower } from "./car-ground";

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

/** Its up nearer the vertical than this (cos 45°): on its wheels, and a turn's sweep asks its floor only (`righting.ts`). */
export const UPRIGHT = 0.7;

/**
 * How far apart the body's points lie over its level (m), at most (G-1195, G-1198): a cell of its grid
 * no wider nor longer. Point samples against a height field miss what of the ground rises between them:
 * a step's edge went 0.6 m into the floor between its sides' points under a car rolling off it, and
 * between its front and middle rows (2.25 m apart) under one driven nose first off it; it hung on the
 * edge with its middle in the step. Between two points `s` apart the edge reaches in `s/2` at most
 * (tipped 45°): at 0.3 m with the floor's `DRIVE_OVER` it stays within the kerb a car drives over.
 */
const SPACING = 0.3;

/**
 * How far over the ground a point whose mirror is under it still meets it (m, G-1227): Box2D's
 * `b2_linearSlop`, the tolerance its collision keeps a nearly level edge's two points in one manifold
 * with. Tilted by less, a car's corner came down alone and took the impulse of both.
 */
const SLOP = 0.005;

/**
 * How much higher than at the lower end of its row the ground must rise under a point between its ends
 * for that point to meet it (m, `groundContacts`), in the rows between the front, middle and back rows:
 * a block or a ridge under the floor between its sides (G-1254), or one side of the floor on a block and
 * the other clear of the ground. A row lying across ground that meets it at both its ends (a ditch's side,
 * a bank) is held by its ends, as the front, middle and back rows' edge is: those points only added
 * impulses of their own, one pair after another, and cars rolled over in a ditch main drove through
 * (`pnpm car:probe ditch` against main bd4a5157: 16 -> 88 on their side, 1 -> 16 over their nose). The
 * most a body may sink out of sight (P5 of ADR-0120): at 0 the ditch's rim crossed askew let them back
 * in; past 0.15 a 0.12 m bump under the floor of a car dropped from 2 m went 6.6 cm into it.
 */
const INSIDE = 0.05;

/**
 * A level of the body's points (its frame) at height `y`: a grid over its whole outline, `SPACING` apart at
 * most, its lines across at `zs` (front to back, the middle row among them) and along at `xs` (left to right);
 * `points` row by row, front first, each row left to right. Its rows in the order their points meet the
 * ground (`rows`): the front, middle and back rows first, then those between them from the front.
 */
interface Level {
  readonly y: number;
  readonly xs: readonly number[];
  readonly zs: readonly number[];
  readonly points: readonly V3[];
  readonly rows: readonly number[];
  /**
   * Its points in pairs with their mirrors across the body (G-1227), in the order `meeting` reads them: its
   * `rows`, each row's pairs from its ends in, the middle one alone with an odd count; `a` and `b` their indices
   * in `points`. Made with the level, not anew each substep.
   */
  readonly pairs: readonly { readonly a: number; readonly b: number; readonly group: readonly V3[] }[];
  /**
   * The nodes `descend` walks, in the order it asks them (each before its children, the first child first), `NODE`
   * numbers each: the node's [i0, i1] across and [j0, j1] along, and where in the list the node after its subtree
   * begins. Made with the level: the walk is the same for every pose, only the asks' answers differ.
   */
  readonly nodes: readonly number[];
  /** The marks of `meeting`'s walk, made once: a new array each walk cost as much as the rest of the contacts (G-1266). */
  readonly near: Uint8Array;
}

/** Numbers a node of `Level.nodes` takes. */
const NODE = 5;

/**
 * The nodes of a level's grid (`Level.nodes`), from [i0, i1] x [j0, j1] down to its cells: its longer side halved,
 * across while it spans two cells or more and is no shorter than along it.
 */
const nodesOf = (xs: readonly number[], zs: readonly number[], i0: number, i1: number, j0: number, j1: number, out: number[]): number[] => {
  const at = out.length;
  out.push(i0, i1, j0, j1, 0);
  if (i1 - i0 > 1 || j1 - j0 > 1) {
    if (i1 - i0 >= 2 && (j1 - j0 < 2 || xs[i1]! - xs[i0]! >= zs[j0]! - zs[j1]!)) {
      const m = (i0 + i1) >> 1;
      nodesOf(xs, zs, i0, m, j0, j1, out);
      nodesOf(xs, zs, m, i1, j0, j1, out);
    } else {
      const m = (j0 + j1) >> 1;
      nodesOf(xs, zs, i0, i1, j0, m, out);
      nodesOf(xs, zs, i0, i1, m, j1, out);
    }
  }
  out[at + 4] = out.length;
  return out;
};

/** The lines from `a` to `b` and those between them, `SPACING` apart at most. */
const lines = (a: number, b: number): number[] => {
  const n = Math.ceil(Math.abs(b - a) / SPACING);
  return Array.from({ length: n + 1 }, (_, k) => (k === n ? b : a + ((b - a) * k) / n));
};

/** A level at `y` of a body's half extents `x`, `z`: its rows at its front, middle and back and those between them. */
const levelAt = (x: number, y: number, z: number): Level => {
  const xs = lines(-x, x);
  const zs = [...lines(z, 0), ...lines(0, -z).slice(1)];
  const ends = [0, lines(z, 0).length - 1, zs.length - 1];
  const rows = [...ends, ...zs.map((_, j) => j).filter((j) => !ends.includes(j))];
  const points = zs.flatMap((at) => xs.map((across) => v3(across, y, at)));
  const nx = xs.length;
  const pairs = rows.flatMap((j) =>
    Array.from({ length: Math.ceil(nx / 2) }, (_, k) => {
      const [a, b] = [j * nx + k, j * nx + nx - 1 - k];
      return { a, b, group: a === b ? [points[a]!] : [points[a]!, points[b]!] };
    }),
  );
  const nodes = nodesOf(xs, zs, 0, xs.length - 1, 0, zs.length - 1, []);
  return { y, xs, zs, rows, points, pairs, nodes, near: new Uint8Array(points.length) };
};

/** A model's levels: its floor `DRIVE_OVER` over the floor at rest, and its roof (`y` the levels' heights). */
interface Frame {
  readonly y: readonly [number, number];
  readonly floor: Level;
  readonly roof: Level;
}

/**
 * Each model's levels, made once (G-1198; the Flyweight, "Game Programming Patterns"): the body's
 * points are its spec's, shared by every car of the model and its every substep, not made anew each.
 */
const FRAMES = new Map<VehicleModel, Frame>();

/**
 * The body's points that meet the ground (its frame): on its floor `DRIVE_OVER` over the floor at rest,
 * and on its roof, which a car on its side or its roof lies on and an upright one leans into a step's face
 * with (round 2, the user's decision of 6.12: nothing of it goes through the ground; G-1266).
 */
const frameOf = (model: VehicleModel, spec: VehicleSpec): Frame => {
  const y = [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight] as const;
  const made = FRAMES.get(model);
  if (made && made.y[0] === y[0] && made.y[1] === y[1] && made.floor.xs.at(-1) === spec.half.x && made.floor.zs[0] === spec.half.z) return made;
  const frame = { y, floor: levelAt(spec.half.x, y[0], spec.half.z), roof: levelAt(spec.half.x, y[1], spec.half.z) };
  FRAMES.set(model, frame);
  return frame;
};

/** Where a body is and how it is turned. */
type Pose = Pick<MovingBody, "pos" | "q">;

/**
 * Marks in `near` the points of `level` that may meet the ground (ADR-0120 D2): a conservative bound's
 * test before the fine one (Ericson, "Real-Time Collision Detection", ch. 4, a bounding volume's overlap
 * before the exact test), walked down as the maximum mipmaps of a height field (Tevs et al., 2008) are by
 * a ray. A node is a rectangle of the level's grid, [i0, i1] across by [j0, j1] along; its box in the world
 * asks the ground's highest there (`highestIn`), seen from its highest corner. Where that is under its
 * lowest corner (the level is a plane: no point of the node lower), no point of it meets the ground and
 * the node is passed; else its longer side is halved, down to a cell of the grid, whose corners are read.
 * Unlike the maximum mipmaps', the nodes are the body's (its level, turned with it), not the field's: on a
 * level road one ask answers the floor, on a slope a few levels down, by a block the cells round it.
 * The tree is walked as the list `Level.nodes`, and each ask says only whether the bound is under the
 * node's lowest corner (`highestIn`'s `need`): the walk reads every substep (ADR-0083: the cost, not the
 * limit).
 */
const descend =(pose: Pose, level: Level, g: CarGround, near: Uint8Array): void => {
  const { xs, zs, nodes } = level;
  const nx = xs.length;
  // The level's axes in the world: a point (x, y, z) of it is at `o` + x `ax` + z `az`.
  const [ax, ay, az] = [toWorld(pose.q, v3(1, 0, 0)), toWorld(pose.q, v3(0, 1, 0)), toWorld(pose.q, v3(0, 0, 1))];
  const o = add(pose.pos, scale(ay, level.y));
  // The least and the most of a coordinate over a node's corners (`a` and `b` the coordinate's parts of the axes
  // across and along, multiplied by the lines, not made into arrays first: the walk mostly ends at the root, G-1266):
  // each at one end of each side (the box of a rectangle of a plane is its corners').
  const least = (a: number, b: number, i0: number, i1: number, j0: number, j1: number): number =>
    Math.min(xs[i0]! * a, xs[i1]! * a) + Math.min(zs[j0]! * b, zs[j1]! * b);
  const most = (a: number, b: number, i0: number, i1: number, j0: number, j1: number): number =>
    Math.max(xs[i0]! * a, xs[i1]! * a) + Math.max(zs[j0]! * b, zs[j1]! * b);
  for (let k = 0; k < nodes.length; ) {
    const [i0, i1, j0, j1] = [nodes[k]!, nodes[k + 1]!, nodes[k + 2]!, nodes[k + 3]!];
    const lowest = o.y + least(ax.y, az.y, i0, i1, j0, j1);
    const from = o.y + most(ax.y, az.y, i0, i1, j0, j1);
    const [x0, z0] = [o.x + least(ax.x, az.x, i0, i1, j0, j1), o.z + least(ax.z, az.z, i0, i1, j0, j1)];
    const [x1, z1] = [o.x + most(ax.x, az.x, i0, i1, j0, j1), o.z + most(ax.z, az.z, i0, i1, j0, j1)];
    // Passed: on past its subtree. Else a cell's corners are marked, and the next node is the one after it in the
    // list (a node's first child).
    if (g.highestIn!(x0, z0, x1, z1, from, lowest) < lowest) {
      k = nodes[k + 4]!;
      continue;
    }
    if (i1 - i0 <= 1 && j1 - j0 <= 1) near[j0 * nx + i0] = near[j0 * nx + i1] = near[j1 * nx + i0] = near[j1 * nx + i1] = 1;
    k += NODE;
  }
};

/**
 * The points of a level that may meet the ground (ADR-0120 D2, `descend`), each with its mirror across the
 * body (G-1227), in a fixed order: its `rows`, each row's pairs from its ends in, the middle one alone with
 * an odd count. A point marked brings its mirror, so the set is the same either side of the body over
 * ground alike under both. Every point of the level on a ground with no bound (a test floor). The rows at
 * the level's ends and middle first, as the contacts were read before (G-1198): in one pass of the
 * contacts one after another (Gauss-Seidel), an edge lying along the ground is pushed out at its ends
 * first, and its points between them then meet nothing. Read from the front, each point of the edge was
 * pushed out by itself in turn: a sedan let down on its side's edge at 55° crept up it and fell asleep
 * there before its wait to be turned upright was over.
 */
const meeting = (body: Pose, level: Level, g: CarGround): (readonly V3[])[] => {
  if (!g.highestIn) return level.pairs.map((p) => p.group);
  const near = level.near.fill(0);
  descend(body, level, g, near);
  const groups: (readonly V3[])[] = [];
  for (const { a, b, group } of level.pairs) if (near[a] || near[b]) groups.push(group);
  return groups;
};

/**
 * The deepest a point of a body of `model` at `pose` goes under the ground (m), of its floor's and (with
 * `roof`) its roof's, the points `groundContacts` asks (`meeting`), those it passes by within `INSIDE`
 * of their row's sides as well (G-1198, ADR-0120 D2: a turn's sweep, `righting.ts`). Exact at or over 0;
 * under it (clear of the ground), no more than that, and -Infinity with no point near it.
 */
export const bodyUnder = (model: VehicleModel, spec: VehicleSpec, pose: Pose, g: CarGround, roof = true): number => {
  const frame = frameOf(model, spec);
  const at = v3(0, 0, 0);
  let deepest = -Infinity;
  for (const level of roof ? [frame.floor, frame.roof] : [frame.floor]) {
    for (const group of meeting(pose, level, g)) {
      for (const local of group) {
        const p = pointAt(pose.pos, pose.q, local, at);
        deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
      }
    }
  }
  return deepest;
};

/**
 * The deepest a point of the floor of a body of `model` at `pose` goes under the ground (m, negative
 * clear of it), its floor read over its whole outline (G-1209): every point of its grid, `SPACING` apart
 * at most.
 */
export const floorUnder = (model: VehicleModel, spec: VehicleSpec, pose: Pose, g: CarGround): number => {
  const at = v3(0, 0, 0);
  let deepest = -Infinity;
  for (const local of frameOf(model, spec).floor.points) {
    const p = pointAt(pose.pos, pose.q, local, at);
    deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
  }
  return deepest;
};

/**
 * The deepest a point of the floor's rows at its front, middle and back (its rows' points) of a body of
 * `model` at `pose` goes under the ground (m, negative clear of it): its floor read as its contacts read
 * it before ADR-0120 where nothing was near its sides, a relaxed measure of a spot it may be set down on
 * (`righting.ts`, G-1209 round 2), blind to ground rising between its rows.
 */
export const rowsUnder = (model: VehicleModel, spec: VehicleSpec, pose: Pose, g: CarGround): number => {
  const { xs, points, rows } = frameOf(model, spec).floor;
  const at = v3(0, 0, 0);
  let deepest = -Infinity;
  for (const j of rows.slice(0, 3)) {
    for (let i = 0; i < xs.length; i++) {
      const p = pointAt(pose.pos, pose.q, points[j * xs.length + i]!, at);
      deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
    }
  }
  return deepest;
};

/**
 * A pair of points at one spot out opposite ways (`opposed`, G-1256, ADR-0120 D3): the floor in the
 * facing sides of two blocks, which no move of the body takes out. Both go out the one way of the
 * separating axes with the least overlap: up their level's face (up the body for its floor, as `edgeNormal`)
 * as deep as the ground over them, or along the body as far as either has to go (G-1265: up alone, a car
 * entering a gap a few mm narrower than it between walls 0.6-1.2 m high was lifted onto them or hung there
 * nose up). So set, the pair is well conditioned. Null if neither way is open (face from the sky, none near).
 */
const alongFace = (car: CarState, g: CarGround, cs: readonly Contact[]): Contact[] | null => {
  const faced = cs.map((c) => {
    const n = toWorld(car.q, v3(0, toBody(car.q, c.r).y < 0 ? 1 : -1, 0));
    const p = add(car.pos, c.r);
    return { r: c.r, n, depth: (g.heightAt(p.x, p.z, p.y) - p.y) * n.y };
  });
  const up = faced.every((c) => c.n.y > 0) ? Math.max(...faced.map((c) => c.depth)) : Infinity;
  const [fore, back] = [1, -1].map((s) => cs.map((c) => ({ r: c.r, n: toWorld(car.q, v3(0, 0, s)), depth: 0 })));
  for (const c of [...fore!, ...back!]) c.depth = outAlong(g, add(car.pos, c.r), c.n, FACE);
  const far = (way: readonly Contact[]): number => Math.max(...way.map((c) => c.depth));
  const way = far(fore!) <= far(back!) ? fore! : back!;
  return far(way) < up ? way : up < Infinity ? faced : null;
};

/**
 * A point's slide `slide` along the ground (normal `n`) less its part the way its wheels drive it
 * (`along`, crawling on, G-1267): its floor slides on what it bears on that way only. Across it, or
 * back against it (down a slope its wheels do not climb, its handbrake off), it scrapes as before:
 * set across a 15% slope on blocks, unscraped every way, it slid 0.8-2.2 m down it on its floor.
 */
const freed = (slide: V3, along: V3 | null, n: V3): V3 => {
  const on = along && sub(along, scale(n, dot(along, n)));
  // Head on into a face (its way along the face's normal): no way along it to free.
  if (!on || length(on) < 1e-6) return slide;
  const way = normalize(on);
  const k = dot(slide, way);
  return k > 0 ? sub(slide, scale(way, k)) : slide;
};

/**
 * Each point of the body under the ground (seen from it, as a wheel's mount sees it): out on the
 * ground's plane and its speed into the ground taken out (`pushOut`), then, up to `SCRAPE` of that,
 * its slide along it. A point and its mirror across the body (left and right) go out together, as
 * one contact of the body's edge (G-1227: Box2D's two-point manifold and its block solver): solved
 * one after the other from the left, the first took the impulse of both and rolled the car onto its
 * side over a dip alike under both its sides. The mirror within `SLOP` over the ground goes with it.
 * Crawling on (`crawls`, G-1267), its slide the way its wheels drive it (`along`) is not scraped.
 */
export const groundContacts = (car: CarState, spec: VehicleSpec, g: CarGround, h: number, along: V3 | null = null): void => {
  const body = answer(car, spec);
  const frame = frameOf(car.model, spec);
  // The ground the level read now sees: the roof's of an upright car from its floor's height (`seenLower`).
  let seen = g;
  const under = (local: V3, margin: number): Contact | null => {
    const r = toWorld(car.q, local);
    const p = add(car.pos, r);
    const h = seen.heightAt(p.x, p.z, p.y);
    if (h + margin <= p.y) return null;
    const way = wayOut(seen, p, h, { pos: car.pos, q: car.q, local, half: spec.half });
    return way && { r, n: way.n, depth: way.depth };
  };
  // Each point's slide along the ground, `SCRAPE` of its push out at most, the two solved together.
  const scrape = (cs: readonly Contact[], jn: readonly number[]): void => {
    const sliding = cs.flatMap((c, i) => {
      const vp = add(car.vel, cross(car.ang, c.r));
      const slide = freed(sub(vp, scale(c.n, dot(vp, c.n))), along, c.n);
      const s = length(slide);
      return jn[i]! > 0 && s >= 1e-6 ? [{ r: c.r, d: scale(slide, -1 / s), s, cap: SCRAPE * jn[i]! }] : [];
    });
    if (sliding.length === 0) return;
    const x = solve(body, sliding.map((p) => p.r), sliding.map((p) => p.d), sliding.map((p) => p.s));
    sliding.forEach((p, i) => body.push(p.r, scale(p.d, Math.min(x[i]!, p.cap))));
  };
  // A point of the body in the world (`pointAt`), written over by each read: these reads keep none.
  const at = v3(0, 0, 0);
  // How deep (m, up) a point of the body is in the ground under it, as it lies now.
  const deep = (local: V3): number => {
    const p = pointAt(car.pos, car.q, local, at);
    return seen.heightAt(p.x, p.z, p.y) - p.y;
  };
  // Is a point of the body over the ground under it, as it lies now (`under` with no margin gives none)?
  const clear = (local: V3): boolean => deep(local) <= 0;
  const [side, plumb] = [spec.half.x, toBody(car.q, v3(0, 1, 0))];
  // The roof whatever the pose (G-1266: pitched nose down at a step's face, it leant 0.1-0.3 m into it). An upright
  // car's roof plumb over its floor (`over`, within `SLOP`) is passed: the floor meets the ground there first, and
  // only the roof's overhang past the floor's outline is read (its whole grid made a high-centred car's steps
  // 35-50% dearer on a ground with no bound).
  const lean = (frame.y[1] - frame.y[0]) / plumb.y;
  const over = (p: V3): boolean => Math.abs(p.x - lean * plumb.x) <= side + SLOP && Math.abs(p.z - lean * plumb.z) <= spec.half.z + SLOP;
  for (const level of [frame.floor, frame.roof]) {
    const upright = level === frame.roof && plumb.y >= UPRIGHT;
    if (upright && Math.max(Math.abs(lean * plumb.x), Math.abs(lean * plumb.z)) <= SLOP) continue;
    seen = upright ? seenLower(g, (frame.y[1] - frame.y[0]) * plumb.y) : g;
    const ends = level.rows.slice(0, 3).map((j) => level.zs[j]);
    for (const group of meeting(car, level, seen)) {
      // Most groups are clear of the ground: told so before any contact is made for them.
      if ((upright && group.every(over)) || group.every(clear)) continue;
      const { y, z } = group[0]!;
      // A point between its row's sides, in a row between the front, middle and back ones (`INSIDE`): read
      // before the ways out of its points (`wayOut`), which it passes by either way.
      if (Math.abs(group[0]!.x) < side && !ends.includes(z)) {
        if (Math.max(...group.map(deep)) <= Math.min(deep(v3(-side, y, z)), deep(v3(side, y, z))) + INSIDE) continue;
      }
      const first = group.map((p) => under(p, 0));
      if (!first.some((c) => c)) continue;
      const found = group.map((p, i) => first[i] ?? under(p, SLOP)).filter((c): c is Contact => c !== null);
      const contacts = opposed(body, found) ? (alongFace(car, seen, found) ?? found) : found;
      const jn = pushOut(car, spec, contacts, h);
      scrape(contacts, jn);
    }
  }
};
