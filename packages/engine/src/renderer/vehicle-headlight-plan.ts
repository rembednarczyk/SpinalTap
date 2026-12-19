import type { Transform } from "@seki/core";
import type { PointLightDef } from "../npr/lighting";
import type { RenderQuality } from "../npr/quality";
import { rampPitch } from "./alchemia/parking-traffic";
import type { HeadLamp } from "./vehicle-lamps";

/**
 * Where the cars' dipped beams fall at night (ADR-0134 stage 1), as PodRcr draws its pods' (`src/render/fx/Headlights.ts`):
 * per lamp a soft cone of additive light from the glass along the car's axis, a little down, fading along it and growing
 * over its first metres (seen from the seat a cone's cut right at the glass would look like a disc); per car a pool of
 * light on the road ahead, brightest near the car and fading out at its far edge; per lamp a glare on its glass when it
 * looks at the camera (an oncoming car). All rigid with the car, in its frame (decision of 19.12): no road is read, so
 * nothing jumps. Sizes are a car's (a 18 m beam, a 6 × 5 m pool), the beam's and the pool's width scaled to its width. Only the nearest few cars
 * get them, all in one mesh; one point light of the shader's slots (ADR-0047) goes ahead of the car nearest the camera.
 * Pure: vertices into buffers, no Babylon.
 */

/** A beam's length and its radius at the end (m), and how far it looks down (rad): its axis meets the road some 12 m on. */
export const BEAM_LENGTH = 18;
export const BEAM_RADIUS = 2.2;
export const BEAM_PITCH = 0.05;
/**
 * The pool on the road from the bumper on: its length and width (m). Short (decision of 19.12): rigid with the car, its
 * far edge leaves a road that bends by about a grade's change times its length (8%: some 0.4 m at 6 m), and fades out.
 */
export const POOL_LENGTH = 6;
export const POOL_WIDTH = 5;
/** Where the pool fades (`poolAlpha`, the shader's): out to its sides past this of its half width, and from here (−1 at the bumper, 1 at its far edge) to its far edge; in over its first 15%. */
export const POOL_SIDE = 0.35;
export const POOL_FAR = -0.5;
export const POOL_IN = -0.7;

/** A pool's light at (u, w) across and along it (−0.5..0.5, w −0.5 at the bumper), as the shader draws it. */
export const poolAlpha = (u: number, w: number): number => {
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const side = 1 - smooth(POOL_SIDE, 1, Math.abs(2 * u));
  const far = 1 - smooth(POOL_FAR, 1, 2 * w);
  return side * side * far * far * smooth(-1, POOL_IN, 2 * w);
};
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

/** How far over the car's wheels' plane a beam's underside is laid (m), and a pool. */
const BEAM_FLOOR = 0.02;
const POOL_LIFT = 0.04;

/**
 * A car's frame as its body is drawn (`placeTemplate`): over to its right about its own z (`roll`), its nose up about its
 * own x (a car with physics by its tilt, on Alchemia's ramp by the ramp's grade), then its heading about y. Takes a point
 * (or a direction, `point` false) in the car's frame (x right, y up from its wheels, z ahead) to the world.
 */
const frameOf = (t: Transform): ((v: Vec, point?: boolean) => Vec) => {
  const pitch = t.tilt ? -t.tilt.pitch : rampPitch(t.position.x, t.position.z, t.yaw);
  const roll = t.tilt?.roll ?? 0;
  const [cp, sp, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const [c, s] = [Math.cos(t.yaw), Math.sin(t.yaw)];
  const { x: px, y: py, z: pz } = t.position;
  return ([x0, y0, z0], point = true) => {
    const x = x0 * cr + y0 * sr;
    const yr = y0 * cr - x0 * sr;
    const y = yr * cp + z0 * sp;
    const z = z0 * cp - yr * sp;
    return point ? [px + x * c + z * s, py + y, pz - x * s + z * c] : [x * c + z * s, y, -x * s + z * c];
  };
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
 * A beam's cone in the car's frame (`world`), from lamp `at` along the car's axis a little down (BEAM_PITCH), its rings
 * of radius growing to `r` over `len`. Its underside is laid on the plane of the car's wheels a little over it, and each
 * vertex keeps its height over that plane (`uv2.y`), by which the shader fades the beam out towards it: the pool lights
 * the road, the beam the air over it. Rigid with the car (decision of 19.12): no road is read, nothing jumps.
 */
const putCone = (out: HeadlightBuffers, v0: number, at: Vec, world: (v: Vec, point?: boolean) => Vec, len: number, r: number, k: number): void => {
  const [cb, sb] = [Math.cos(BEAM_PITCH), Math.sin(BEAM_PITCH)];
  const slope = 1 - CONE_TIP;
  // The normal of the cone (radius r·(TIP + slope·z) over length len): out across it, back along it.
  const back = (slope * r) / len;
  let v = v0;
  for (const z of CONE_RINGS) {
    const rad = r * (CONE_TIP + slope * z);
    for (let i = 0; i < CONE_SIDES; i++) {
      const a = (i / CONE_SIDES) * Math.PI * 2;
      // Across it: right (x) and up (fwd × right: 0, cos, sin); along it: ahead and down (0, −sin, cos).
      const across: Vec = [Math.cos(a), Math.sin(a) * cb, Math.sin(a) * sb];
      const p: Vec = [at[0] + across[0] * rad, at[1] - sb * z * len + across[1] * rad, at[2] + cb * z * len + across[2] * rad];
      const over = p[1];
      if (over < BEAM_FLOOR) p[1] = BEAM_FLOOR;
      put(out, v++, world(p), world([across[0], across[1] + sb * back, across[2] - cb * back], false), k, z, 0, BEAM, Math.max(over, BEAM_FLOOR));
    }
  }
};

/** A quad of four corners round `at` (the world's), spanned by `x` and `z` (whole lengths), of a kind. */
const putQuad = (out: HeadlightBuffers, v: number, at: Vec, x: Vec, z: Vec, k: number, kind: number, size = 0): void => {
  const corners = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ] as const;
  for (const [i, [u, w]] of corners.entries()) {
    // A glare's corners sit at its middle: the shader spreads them to the eye by `uv` and its size.
    const p: Vec = kind === GLARE ? at : [at[0] + x[0] * u + z[0] * w, at[1] + x[1] * u + z[1] * w, at[2] + x[2] * u + z[2] * w];
    put(out, v + i, p, [0, 1, 0], k, u, w, kind, size);
  }
};

/**
 * Writes the beams, pools and glares of `cars` (each with its lamps and level) seen from `eye` into `out`, two lamps a
 * car, all rigid in its frame (`frameOf`); the places of `cars.length` up to `drawn` (the cars drawn before) fold to a
 * point. Returns how many cars.
 */
export const writeHeadlights = (cars: readonly LitCar[], eye: { x: number; y: number; z: number }, out: HeadlightBuffers, drawn = 0): number => {
  const room = out.positions.length / 3 / VERTS_PER_CAR;
  const n = Math.min(cars.length, room);
  for (let i = 0; i < n; i++) {
    const car = cars[i];
    if (!car) break;
    const world = frameOf(car.transform);
    const k = scaleOf(car.width);
    const ahead = world([0, 0, 1], false);
    const base = i * VERTS_PER_CAR;
    const lamps = [car.lamps[0], car.lamps[1] ?? car.lamps[0]];
    let front = 0;
    for (const [j, lamp] of lamps.entries()) {
      const at: Vec = lamp ? [lamp.x, lamp.y, lamp.z] : [0, 0, 0];
      front = Math.max(front, at[2]);
      putCone(out, base + j * CONE_VERTS, at, world, BEAM_LENGTH * k, BEAM_RADIUS * k, BEAM_STRENGTH * car.level);
      // The glare grows as the lamp looks at the eye (PodRcr: facing³), and fades close up, where the beam is seen.
      const w = world(at);
      const to: Vec = [eye.x - w[0], eye.y - w[1], eye.z - w[2]];
      const dist = Math.hypot(...to);
      const facing = Math.max(0, (to[0] * ahead[0] + to[1] * ahead[1] + to[2] * ahead[2]) / Math.max(1e-3, dist));
      const glow = car.level * facing ** 3 * Math.min(1, dist / 6);
      putQuad(out, base + 2 * CONE_VERTS + 4 + j * 4, world([at[0], at[1], at[2] + 0.15]), [0, 0, 0], [0, 0, 0], GLARE_STRENGTH * glow, GLARE, GLARE_SIZE);
    }
    // The pool from the bumper on, POOL_LENGTH long (not scaled: a long car's no longer), over the wheels' plane.
    const pool = world([0, POOL_LIFT, front + POOL_LENGTH / 2]);
    putQuad(out, base + 2 * CONE_VERTS, pool, world([POOL_WIDTH * k, 0, 0], false), world([0, 0, POOL_LENGTH], false), POOL_STRENGTH * car.level, POOL);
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
