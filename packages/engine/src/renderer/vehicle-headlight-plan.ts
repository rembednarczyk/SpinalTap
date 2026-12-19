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
 * get them; one point light of the shader's slots (ADR-0047) goes ahead of the car nearest the camera. Pure: matrices
 * and colours into buffers, no Babylon.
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
}

/** The buffers of the three kinds of instances: 16 floats of matrix and 4 of colour each. */
export interface HeadlightBuffers {
  readonly beams: Float32Array;
  readonly beamColors: Float32Array;
  readonly pools: Float32Array;
  readonly poolColors: Float32Array;
  readonly glares: Float32Array;
  readonly glareColors: Float32Array;
}

export const headlightBuffers = (cars: number): HeadlightBuffers => ({
  beams: new Float32Array(cars * 2 * 16),
  beamColors: new Float32Array(cars * 2 * 4),
  pools: new Float32Array(cars * 16),
  poolColors: new Float32Array(cars * 4),
  glares: new Float32Array(cars * 2 * 16),
  glareColors: new Float32Array(cars * 2 * 4),
});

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

/** A lamp of a car in the world: local (x, y, z) turned by its yaw and moved to its place (`GeometrySink.addModel`'s turn). */
const worldOf = (t: Transform, l: HeadLamp): { x: number; y: number; z: number } => {
  const s = Math.sin(t.yaw);
  const c = Math.cos(t.yaw);
  return { x: t.position.x + l.x * c + l.z * s, y: t.position.y + l.y, z: t.position.z - l.x * s + l.z * c };
};

type Vec = [number, number, number];

/** Writes a matrix of axes `x`, `y`, `z` (already scaled) and origin `o` at instance `i` (Babylon's row-vector layout). */
const putMatrix = (out: Float32Array, i: number, x: readonly number[], y: readonly number[], z: readonly number[], o: { x: number; y: number; z: number }): void => {
  out.set([x[0] ?? 0, x[1] ?? 0, x[2] ?? 0, 0, y[0] ?? 0, y[1] ?? 0, y[2] ?? 0, 0, z[0] ?? 0, z[1] ?? 0, z[2] ?? 0, 0, o.x, o.y, o.z, 1], i * 16);
};

const putColor = (out: Float32Array, i: number, k: number): void => {
  out.set([HEADLIGHT_COLOR.r * k, HEADLIGHT_COLOR.g * k, HEADLIGHT_COLOR.b * k, 1], i * 4);
};

/**
 * Writes the beams, pools and glares of `cars` (each with its lamps and level) seen from `eye` into `out`; returns how
 * many of each. A beam is the unit cone (apex at the origin, along +z to 1, radius 1 at its end) stretched to its
 * length and radius; a pool the unit square (x, z in −0.5..0.5) laid on the road under the car; a glare a point the
 * shader turns to the camera, its size in the matrix's first axis.
 */
export const writeHeadlights = (cars: readonly LitCar[], eye: { x: number; y: number; z: number }, out: HeadlightBuffers): { beams: number; pools: number; glares: number } => {
  let beams = 0;
  let pools = 0;
  let glares = 0;
  const cosP = Math.cos(BEAM_PITCH);
  const sinP = Math.sin(BEAM_PITCH);
  for (const car of cars) {
    const t = car.transform;
    const k = scaleOf(car.width);
    const s = Math.sin(t.yaw);
    const c = Math.cos(t.yaw);
    const right: Vec = [c, 0, -s];
    const fwd: Vec = [s * cosP, -sinP, c * cosP];
    // up = fwd × right.
    const up: Vec = [fwd[1] * right[2] - fwd[2] * right[1], fwd[2] * right[0] - fwd[0] * right[2], fwd[0] * right[1] - fwd[1] * right[0]];
    const r = BEAM_RADIUS * k;
    const len = BEAM_LENGTH * k;
    let mx = 0;
    let mz = 0;
    for (const lamp of car.lamps) {
      const w = worldOf(t, lamp);
      mx += w.x / car.lamps.length;
      mz += w.z / car.lamps.length;
      if ((beams + 1) * 16 <= out.beams.length) {
        putMatrix(out.beams, beams, right.map((v) => v * r), up.map((v) => v * r), fwd.map((v) => v * len), w);
        putColor(out.beamColors, beams++, BEAM_STRENGTH * car.level);
      }
      // The glare grows as the lamp looks at the eye (PodRcr: facing³), and fades close up, where the beam is seen.
      const tx = eye.x - w.x;
      const ty = eye.y - w.y;
      const tz = eye.z - w.z;
      const dist = Math.hypot(tx, ty, tz);
      const facing = Math.max(0, (tx * s + tz * c) / Math.max(1e-3, dist));
      const glow = car.level * facing ** 3 * Math.min(1, dist / 6);
      if (glow > 0.01 && (glares + 1) * 16 <= out.glares.length) {
        putMatrix(out.glares, glares, [GLARE_SIZE, 0, 0], [0, GLARE_SIZE, 0], [0, 0, GLARE_SIZE], { x: w.x + s * 0.15, y: w.y, z: w.z + c * 0.15 });
        putColor(out.glareColors, glares++, GLARE_STRENGTH * glow);
      }
    }
    if ((pools + 1) * 16 <= out.pools.length) {
      const ahead = POOL_AHEAD * k;
      const at = { x: mx + s * ahead, y: t.position.y + 0.03, z: mz + c * ahead };
      putMatrix(out.pools, pools, [c * POOL_WIDTH * k, 0, -s * POOL_WIDTH * k], [0, 1, 0], [s * POOL_LENGTH * k, 0, c * POOL_LENGTH * k], at);
      putColor(out.poolColors, pools++, POOL_STRENGTH * car.level);
    }
  }
  return { beams, pools, glares };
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
