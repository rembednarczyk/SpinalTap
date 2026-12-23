import type { Camera, Matrix } from "../babylon";
import { lookScaleFor } from "../camera/camera-rig";

/**
 * Draw distance of the characters (ADR-0040). Past it a character is a few pixels behind the
 * night haze, yet costs a skinned mesh or three in every pass and its animation; it is switched
 * off until the camera comes closer. The camera's own character always stays.
 */
export const CHARACTER_DRAW_DISTANCE = 60;

/** Is a character at `p` close enough to the camera at `c` to be drawn (on the ground plane)? */
export const withinDrawDistance = (p: { readonly x: number; readonly z: number }, c: { readonly x: number; readonly z: number }, limit = CHARACTER_DRAW_DISTANCE): boolean => {
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  return dx * dx + dz * dz <= limit * limit;
};

/**
 * Past this (m), in the view from the hip, a hand is some seven pixels tall at 1080p and its fingers keep still
 * (G-2017): no work for a crowd far off. A scope brings it nearer: as far as the hand looks as big.
 */
export const FINGER_DRAW_DISTANCE = 30;
/** How far from its place on the ground a figure's hands get (m): up, thrown or carried aside. */
export const HANDS_REACH = 2.5;

/** What a view sees of a character's hands: `tanX` and `tanY` the tangents of half its angles across and up, `far` how far off (m). */
export interface HandsView {
  readonly view: Matrix;
  readonly far: number;
  readonly tanX: number;
  readonly tanY: number;
}

export const handsViewOf = (camera: Camera | null, aspect: number): HandsView | null => {
  if (!camera) return null;
  const tanY = Math.tan(camera.fov / 2);
  return { view: camera.getViewMatrix(), far: FINGER_DRAW_DISTANCE / lookScaleFor(camera.fov), tanX: tanY * aspect, tanY };
};

/** Can the hands of a character at `p` be seen: near enough and, as far as they reach, in the picture? Without a camera: yes. */
export const handsInSight = (p: { readonly x: number; readonly y: number; readonly z: number }, v: HandsView | null): boolean => {
  if (!v) return true;
  const m = v.view.m;
  const x = p.x * m[0]! + p.y * m[4]! + p.z * m[8]! + m[12]!;
  const y = p.x * m[1]! + p.y * m[5]! + p.z * m[9]! + m[13]!;
  const z = p.x * m[2]! + p.y * m[6]! + p.z * m[10]! + m[14]!;
  if (x * x + y * y + z * z > v.far * v.far || z < -HANDS_REACH) return false;
  // How far past the edge planes of the picture, which lean by half its angle.
  return Math.abs(x) - z * v.tanX <= HANDS_REACH * Math.hypot(1, v.tanX) && Math.abs(y) - z * v.tanY <= HANDS_REACH * Math.hypot(1, v.tanY);
};
