import type { Transform } from "@seki/core";
import type { PointLightDef } from "../npr/lighting";
import type { RenderQuality } from "../npr/quality";
import type { HeadLamp } from "./vehicle-lamps";

/**
 * Where the cars' dipped beams fall at night (ADR-0134 stage 1), as PodRcr draws its pods' (`src/render/fx/Headlights.ts`):
 * per lamp a soft cone of additive light from the glass along the car's axis, a little down, fading along it and growing
 * over its first metres (seen from the seat a cone's cut right at the glass would look like a disc); per car a pool of
 * light on the road ahead, brightest near the car; per lamp a glare on its glass when it looks at the camera (an
 * oncoming car). Sizes are a car's (a 18 m beam, a 12 × 5 m pool), scaled to its width. Only the nearest few cars
 * get them, all in one mesh; one point light of the shader's slots (ADR-0047) goes ahead of the car nearest the camera.
 * Pure: vertices into buffers, no Babylon.
 */

/** A beam's length and its radius at the end (m), and how far it looks down (rad): its axis meets the road some 12 m on. */
export const BEAM_LENGTH = 18;
export const BEAM_RADIUS = 2.2;
export const BEAM_PITCH = 0.05;
/** The pool on the road: its length and width (m) and how far its middle is ahead of the lamps. */
export const POOL_LENGTH = 12;
export const POOL_WIDTH = 5;
export const POOL_AHEAD = 7.5;
/** A lamp's glare on its glass (m across). */
export const GLARE_SIZE = 1.4;
/** The street sedan's width (m): a car's beams and pool are scaled by its width over this, within the bounds below. */
const SEDAN_WIDTH = 1.82;
const SCALE_MIN = 0.9;
const SCALE_MAX = 1.4;
/** The halogen's warm white. */
export const HEADLIGHT_COLOR = { r: 1, g: 0.95, b: 0.84 } as const;
/** How bright each part is at full level. */
const BEAM_STRENGTH = 0.55;
const POOL_STRENGTH = 0.75;
const GLARE_STRENGTH = 0.9;

/**
 * How many of the nearest lit cars get beams, pools and glares, per quality: the rest (and all past the near level of
 * detail, `VEHICLE_LOD.near`) only the glow of their lamps. Measured on the night's busiest street (ADR-0134 stage 1).
 */
export const HEADLIGHT_CARS: Readonly<Record<RenderQuality, number>> = { high: 12, medium: 8, low: 4 };

/** The point light ahead of the car nearest the camera: how far ahead of its lamps, how high, its range and intensity. */
const LIGHT_AHEAD = 6;
const LIGHT_HEIGHT = 1.1;
const LIGHT_RANGE = 9;
const LIGHT_INTENSITY = 1.3;

/** A car whose beam is on: where it is, its lamps in its frame, its body's width and its beam's level (0..1). */
export interface LitCar {
  readonly transform: Transform;
  readonly lamps: readonly HeadLamp[];
  readonly width: number;
  readonly level: number;
  /** The road's grade ahead of it, eased (`gradeOf`, `easeGrade`); level without. */
  readonly grade?: number;
}

/** A beam's cone: sides round it, its rings along it (0 at the glass .. 1 at its end) and its radius at the glass over the end's. */
const CONE_SIDES = 12;
const CONE_RINGS = [0, 0.08, 0.2, 0.38, 0.6, 1] as const;
const CONE_TIP = 0.08;
const CONE_VERTS = CONE_SIDES * CONE_RINGS.length;
const CONE_INDICES = CONE_SIDES * (CONE_RINGS.length - 1) * 6;
/** A car's vertices and indices: two cones, the pool and two glares (four corners each). */
export const VERTS_PER_CAR = 2 * CONE_VERTS + 3 * 4;
const INDICES_PER_CAR = 2 * CONE_INDICES + 3 * 6;
/** The kinds the shader tells apart (`uv2.x`). */
export const BEAM = 0;
export const POOL = 1;
export const GLARE = 2;

/**
 * The cars' beams, pools and glares as one mesh in world space (one draw call, one active mesh, however many cars): per
 * vertex its place, normal (a beam's, for its soft edge), colour (the light times its strength and level), `uv` (along a
 * beam 0..1; across a pool or a glare −0.5..0.5) and `uv2` (its kind, a glare's size). A car not drawn folds to a point.
 */
export interface HeadlightBuffers {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  readonly uvs: Float32Array;
  readonly uvs2: Float32Array;
  readonly indices: Uint32Array;
}

/** The buffers for `cars` cars, their triangles laid out once. */
export const headlightBuffers = (cars: number): HeadlightBuffers => {
  const indices = new Uint32Array(cars * INDICES_PER_CAR);
  let i = 0;
  const quad = (v: number) => indices.set([v, v + 2, v + 1, v, v + 3, v + 2], (i += 6) - 6);
  for (let car = 0; car < cars; car++) {
    const base = car * VERTS_PER_CAR;
    for (const cone of [base, base + CONE_VERTS]) {
      for (let ring = 0; ring + 1 < CONE_RINGS.length; ring++) {
        for (let k = 0; k < CONE_SIDES; k++) {
          const a = cone + ring * CONE_SIDES + k;
          const b = cone + ring * CONE_SIDES + ((k + 1) % CONE_SIDES);
          indices.set([a, b, a + CONE_SIDES, b, b + CONE_SIDES, a + CONE_SIDES], (i += 6) - 6);
        }
      }
    }
    for (let q = 0; q < 3; q++) quad(base + 2 * CONE_VERTS + q * 4);
  }
  const n = cars * VERTS_PER_CAR;
  return { positions: new Float32Array(n * 3), normals: new Float32Array(n * 3), colors: new Float32Array(n * 4), uvs: new Float32Array(n * 2), uvs2: new Float32Array(n * 2), indices };
};

/** The `max` cars nearest the eye within `reach` (m), nearest first. */
export const nearestCars = <T extends { readonly transform: Transform }>(cars: readonly T[], eye: { x: number; z: number }, max: number, reach: number): T[] => {
  const d = (c: T) => Math.hypot(c.transform.position.x - eye.x, c.transform.position.z - eye.z);
  return cars
    .map((c) => [d(c), c] as const)
    .filter(([dist]) => dist <= reach)
    .sort((a, b) => a[0] - b[0])
    .slice(0, max)
    .map(([, c]) => c);
};

/** A car's scale of its beams and pool by its width. */
const scaleOf = (width: number): number => Math.min(SCALE_MAX, Math.max(SCALE_MIN, width / SEDAN_WIDTH));

type Vec = [number, number, number];

/**
 * The road's height at (x, z) for a car at height `near`, null where it is not known: the map city's terrain and its
 * bridges' decks (`MapCity.heightAt` with `near`).
 */
export type GroundAt = (x: number, z: number, near: number) => number | null;

/** How far over the road a beam's underside is laid (m), and a pool. */
const BEAM_FLOOR = 0.02;
const POOL_LIFT = 0.04;
/** How far ahead the road's grade is read (m), how near the car the ground must be to be its road (m), and the steepest grade. */
const GRADE_AHEAD = 12;
const GRADE_MATCH = 0.5;
const GRADE_MAX = 0.3;
/**
 * Where the road under a car's beams and pool is read (m): ahead of its middle and across it, a grid the vertices'
 * heights are interpolated in. The drawn ground is the terrain's drape (`DRAPE_GRID` 2.5 m), not a plane: off a plane by
 * a few decimetres it cut the beams with a sharp line again (G-1683). A sample off the row before by more than
 * ROAD_MATCH and a 20% grade is not the car's road (a valley beside a deck's end, a wall): the row before carried on,
 * eased in up to twice that.
 */
const ROAD_ALONG = [0, 5, 10, 15, 20, 26] as const;
const ROAD_ACROSS = [-3.5, 0, 3.5] as const;
const ROAD_MATCH = 1;

/** 1 up to `limit`, easing to 0 at twice it. */
const ease = (d: number, limit: number): number => Math.max(0, Math.min(1, 2 - d / limit));

/**
 * The road's height under a point of a car's lights: the grade's plane (`grade`), bent to the ground read on the grid
 * (`ROAD_ALONG` × `ROAD_ACROSS`) when `groundAt` knows it, lifted as the car is over the ground under it (its carriageway).
 */
export const roadUnder = (t: Transform, grade: number, groundAt: GroundAt | null): ((x: number, z: number) => number) => {
  const s = Math.sin(t.yaw);
  const c = Math.cos(t.yaw);
  const { x: x0, y: y0, z: z0 } = t.position;
  const plane = (a: number) => y0 + grade * a;
  if (!groundAt) return (x, z) => plane((x - x0) * s + (z - z0) * c);
  const here = groundAt(x0, z0, y0);
  // The car over its road (a carriageway's lift), eased out past GRADE_MATCH: no jump as the ground under it changes.
  const lift = here === null ? 0 : (y0 - here) * ease(Math.abs(y0 - here), GRADE_MATCH);
  // A sample the ground does not give (the map's edge, a valley) carries on from the row before along the plane's grade:
  // as the edge moves past the samples, the road under the lights does not jump (G-1684).
  const rows: number[][] = [];
  for (const [r, a] of ROAD_ALONG.entries()) {
    const prev = rows[r - 1];
    const step = r > 0 ? plane(a) - plane(ROAD_ALONG[r - 1] ?? 0) : 0;
    rows.push(
      ROAD_ACROSS.map((b, k) => {
        // Off the row before (the car's height first) by more than a 20% grade's rise is not its road.
        const carried = prev ? (prev[k] ?? plane(a)) + step : y0;
        const h = groundAt(x0 + s * a + c * b, z0 + c * a - s * b, carried);
        if (h === null) return carried;
        // Eased out from the limit to twice it, not cut: a sample near it does not switch between frames.
        const before = prev ? (prev[k] ?? y0) : y0;
        return carried + (h + lift - carried) * ease(Math.abs(h + lift - before), ROAD_MATCH + 0.2 * (a - (ROAD_ALONG[r - 1] ?? 0)));
      }),
    );
  }
  const last = ROAD_ALONG.length - 1;
  const along = (i: number): number => ROAD_ALONG[i] ?? 0;
  const across = (j: number): number => ROAD_ACROSS[j] ?? 0;
  return (x, z) => {
    const a = Math.max(0, Math.min(along(last), (x - x0) * s + (z - z0) * c));
    const b = Math.max(across(0), Math.min(across(2), (x - x0) * c - (z - z0) * s));
    let i = 0;
    while (i < last - 1 && a > along(i + 1)) i++;
    const ta = (a - along(i)) / (along(i + 1) - along(i));
    const j = b > 0 ? 1 : 0;
    const tb = (b - across(j)) / (across(j + 1) - across(j));
    const at = (r: number, k: number) => rows[r]?.[k] ?? plane(a);
    const near = at(i, j) * (1 - tb) + at(i, j + 1) * tb;
    const far = at(i + 1, j) * (1 - tb) + at(i + 1, j + 1) * tb;
    // Where the grid ends (behind the car's middle, past its last row) the plane carries on.
    return near * (1 - ta) + far * ta + (plane((x - x0) * s + (z - z0) * c) - plane(a));
  };
};

/** How fast a car's grade follows the road's (s): a change of what it is read off (a deck's end, the map's edge) eases in. */
export const GRADE_EASE = 0.4;

/** A car's grade `dt` seconds on towards the road's `target`; null `dt` (the reference frame, a car new in view): at once. */
export const easeGrade = (grade: number, target: number, dt: number | null): number =>
  dt === null ? target : grade + (target - grade) * (1 - Math.exp(-Math.max(0, dt) / GRADE_EASE));

/**
 * The road's grade ahead of a car (rise over run): off the ground under it and `GRADE_AHEAD` on (nearer where the ground
 * ends before), when the ground under it
 * is its road (`groundAt` reads a bridge's deck, not the valley under it); else its own tilt (a car with physics, nose up for
 * a negative pitch); else level.
 */
export const gradeOf = (t: Transform, groundAt: GroundAt | null): number => {
  const s = Math.sin(t.yaw);
  const c = Math.cos(t.yaw);
  const here = groundAt?.(t.position.x, t.position.z, t.position.y) ?? null;
  if (groundAt && here !== null && Math.abs(here - t.position.y) <= GRADE_MATCH) {
    // Nearer, where the ground ends before GRADE_AHEAD (the map's edge): the grade it has up to there.
    for (const d of [GRADE_AHEAD, (GRADE_AHEAD * 3) / 4, GRADE_AHEAD / 2, GRADE_AHEAD / 4]) {
      const there = groundAt(t.position.x + s * d, t.position.z + c * d, t.position.y);
      if (there !== null) return Math.max(-GRADE_MAX, Math.min(GRADE_MAX, (there - here) / d));
    }
  }
  return Math.max(-GRADE_MAX, Math.min(GRADE_MAX, t.tilt ? Math.tan(-t.tilt.pitch) : 0));
};

/** A lamp of a car in the world: local (x, y, z) turned by its yaw and moved to its place (`GeometrySink.addModel`'s turn). */
const worldOf = (t: Transform, l: HeadLamp): Vec => {
  const s = Math.sin(t.yaw);
  const c = Math.cos(t.yaw);
  return [t.position.x + l.x * c + l.z * s, t.position.y + l.y, t.position.z - l.x * s + l.z * c];
};

/** Writes vertex `v`: place, normal, colour (the light times `k`), uv, kind and size. */
const put = (out: HeadlightBuffers, v: number, p: Vec, n: Vec, k: number, u: number, w: number, kind: number, size = 0): void => {
  out.positions.set(p, v * 3);
  out.normals.set(n, v * 3);
  out.colors.set([HEADLIGHT_COLOR.r * k, HEADLIGHT_COLOR.g * k, HEADLIGHT_COLOR.b * k, 1], v * 4);
  out.uvs.set([u, w], v * 2);
  out.uvs2.set([kind, size], v * 2);
};

/**
 * A beam's cone from lamp `at` along `fwd`, its rings of radius growing to `r` over `len`; `right` and `up` across it.
 * Its underside is laid on the road (`road`: its height under a point) a little above it, so the asphalt never cuts it
 * with a hard line (G-1683), and each vertex keeps its height over the road (`uv2.y`), by which the shader fades the
 * beam out towards the road: the pool lights the road, the beam the air over it.
 */
const putCone = (out: HeadlightBuffers, v0: number, at: Vec, fwd: Vec, right: Vec, up: Vec, len: number, r: number, k: number, road: (p: Vec) => number): void => {
  const slope = 1 - CONE_TIP;
  // The normal of the cone (radius r·(TIP + slope·z) over length len): out across it, back along it.
  const back = (slope * r) / len;
  let v = v0;
  for (const z of CONE_RINGS) {
    const rad = r * (CONE_TIP + slope * z);
    for (let i = 0; i < CONE_SIDES; i++) {
      const a = (i / CONE_SIDES) * Math.PI * 2;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const across = (j: 0 | 1 | 2) => right[j] * ca + up[j] * sa;
      const p: Vec = [at[0] + fwd[0] * z * len + across(0) * rad, at[1] + fwd[1] * z * len + across(1) * rad, at[2] + fwd[2] * z * len + across(2) * rad];
      const over = p[1] - road(p);
      if (over < BEAM_FLOOR) p[1] += BEAM_FLOOR - over;
      put(out, v++, p, [across(0) - fwd[0] * back, across(1) - fwd[1] * back, across(2) - fwd[2] * back], k, z, 0, BEAM, Math.max(over, BEAM_FLOOR));
    }
  }
};

/** A quad of four corners round `at`, spanned by `x` and `z` (whole lengths), of a kind; a pool's corners on the `road`. */
const putQuad = (out: HeadlightBuffers, v: number, at: Vec, x: Vec, z: Vec, k: number, kind: number, size = 0, road?: (p: Vec) => number): void => {
  const corners = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ] as const;
  for (const [i, [u, w]] of corners.entries()) {
    // A glare's corners sit at its middle: the shader spreads them to the eye by `uv` and its size.
    const p: Vec = kind === GLARE ? at : [at[0] + x[0] * u + z[0] * w, at[1] + x[1] * u + z[1] * w, at[2] + x[2] * u + z[2] * w];
    if (road) p[1] = road(p) + POOL_LIFT;
    put(out, v + i, p, [0, 1, 0], k, u, w, kind, size);
  }
};

/**
 * Writes the beams, pools and glares of `cars` (each with its lamps and level) seen from `eye` into `out`, two lamps a
 * car; the places of `cars.length` up to `drawn` (the cars drawn before) fold to a point. Returns how many cars.
 */
export const writeHeadlights = (cars: readonly LitCar[], eye: { x: number; y: number; z: number }, out: HeadlightBuffers, drawn = 0, groundAt: GroundAt | null = null): number => {
  const room = out.positions.length / 3 / VERTS_PER_CAR;
  const n = Math.min(cars.length, room);
  for (let i = 0; i < n; i++) {
    const car = cars[i];
    if (!car) break;
    const t = car.transform;
    const k = scaleOf(car.width);
    const s = Math.sin(t.yaw);
    const c = Math.cos(t.yaw);
    const right: Vec = [c, 0, -s];
    // Along the road's grade ahead (G-1684), a little down from it.
    const grade = car.grade ?? 0;
    const under = roadUnder(t, grade, groundAt);
    const road = (p: Vec): number => under(p[0], p[2]);
    const aim = Math.atan(grade) - BEAM_PITCH;
    const fwd: Vec = [s * Math.cos(aim), Math.sin(aim), c * Math.cos(aim)];
    // up = fwd × right.
    const up: Vec = [fwd[1] * right[2] - fwd[2] * right[1], fwd[2] * right[0] - fwd[0] * right[2], fwd[0] * right[1] - fwd[1] * right[0]];
    const base = i * VERTS_PER_CAR;
    const lamps = [car.lamps[0], car.lamps[1] ?? car.lamps[0]];
    let [mx, mz] = [0, 0];
    for (const [j, lamp] of lamps.entries()) {
      const w = lamp ? worldOf(t, lamp) : ([t.position.x, t.position.y, t.position.z] as Vec);
      mx += w[0] / 2;
      mz += w[2] / 2;
      putCone(out, base + j * CONE_VERTS, w, fwd, right, up, BEAM_LENGTH * k, BEAM_RADIUS * k, BEAM_STRENGTH * car.level, road);
      // The glare grows as the lamp looks at the eye (PodRcr: facing³), and fades close up, where the beam is seen.
      const to: Vec = [eye.x - w[0], eye.y - w[1], eye.z - w[2]];
      const dist = Math.hypot(...to);
      const facing = Math.max(0, (to[0] * s + to[2] * c) / Math.max(1e-3, dist));
      const glow = car.level * facing ** 3 * Math.min(1, dist / 6);
      putQuad(out, base + 2 * CONE_VERTS + 4 + j * 4, [w[0] + s * 0.15, w[1], w[2] + c * 0.15], right, up, GLARE_STRENGTH * glow, GLARE, GLARE_SIZE);
    }
    const ahead = POOL_AHEAD * k;
    const pool: Vec = [mx + s * ahead, t.position.y, mz + c * ahead];
    putQuad(out, base + 2 * CONE_VERTS, pool, [c * POOL_WIDTH * k, 0, -s * POOL_WIDTH * k], [s * POOL_LENGTH * k, 0, c * POOL_LENGTH * k], POOL_STRENGTH * car.level, POOL, 0, road);
  }
  // The cars drawn before and not now: folded to the origin, no area, nothing drawn.
  const from = n * VERTS_PER_CAR;
  const to = Math.min(Math.max(drawn, n), room) * VERTS_PER_CAR;
  out.positions.fill(0, from * 3, to * 3);
  out.colors.fill(0, from * 4, to * 4);
  return n;
};

/** The point light ahead of a lit car (one of the shader's slots, ADR-0047): warm, low over the road, as bright as its beam. */
export const headlightLight = (car: LitCar): PointLightDef => {
  const t = car.transform;
  const s = Math.sin(t.yaw);
  const c = Math.cos(t.yaw);
  const front = car.lamps.reduce((m, l) => Math.max(m, l.z), 0);
  const ahead = front + LIGHT_AHEAD * scaleOf(car.width);
  return {
    position: { x: t.position.x + s * ahead, y: t.position.y + LIGHT_HEIGHT, z: t.position.z + c * ahead },
    color: "#fff2d6",
    range: LIGHT_RANGE,
    intensity: LIGHT_INTENSITY * car.level,
  };
};
