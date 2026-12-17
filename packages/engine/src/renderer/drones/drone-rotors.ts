/**
 * A drone's fans spinning (the user's decision of 17.12): each rotor of the model (its blades and hub,
 * tools/city_drone_rotors.py, extras `rotors`) is a range of the template's vertices turned about its fan's axis
 * through its hub, on the frames' clock, before the views move the drone to its pose. Drawing only: the game's
 * state and its hash know nothing of it. The two fans turn opposite ways, as a twin-rotor craft's do so their torques
 * cancel. Pure data, no Babylon.
 */

/** A rotor of a template: its vertices, its hub's centre and its axis (unit), in the template's frame. */
export interface DroneRotor {
  readonly from: number;
  readonly to: number;
  readonly at: readonly [number, number, number];
  readonly axis: readonly [number, number, number];
  /** Which way it turns about its axis: +1 or -1. */
  readonly spin: 1 | -1;
}

/**
 * How fast the rotors turn (radians a second): three turns a second, 18 degrees a frame at 60 fps, under half the
 * 45 degrees between two of the eight blades, so the eye reads them turning forward. Faster, a frame steps past the
 * half and the blades seem to stand or turn back (the wagon-wheel effect); a real fan's 50 to 100 turns a second
 * can only be drawn so.
 */
export const ROTOR_SPEED = 6 * Math.PI;

/** A rotor's angle at `time` (the game's seconds), `beat` (0 to 1) shifting it per drone. */
export const rotorAngle = (r: DroneRotor, time: number, beat: number): number => r.spin * (time * ROTOR_SPEED + beat * 2 * Math.PI);

/** A template's arrays with room for its rotors turned: copies, the rest of the vertices as the template's. */
export interface Spun {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
}

/** Copies of the template's positions and normals to turn its rotors in, null without rotors. */
export const spinBuffers = (t: { readonly positions: Float32Array; readonly normals: Float32Array; readonly rotors?: readonly DroneRotor[] }): Spun | null =>
  t.rotors && t.rotors.length > 0 ? { positions: Float32Array.from(t.positions), normals: Float32Array.from(t.normals) } : null;

/**
 * Writes the template's rotors into `out` turned to their angles at `time` (Rodrigues' rotation about each axis
 * through its hub, positions and normals); the other vertices of `out` are left as they are.
 */
export const spinRotors = (
  t: { readonly positions: Float32Array; readonly normals: Float32Array; readonly rotors?: readonly DroneRotor[] },
  time: number,
  beat: number,
  out: Spun,
): void => {
  for (const r of t.rotors ?? []) {
    const a = rotorAngle(r, time, beat);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const [kx, ky, kz] = r.axis;
    const turn = (src: Float32Array, dst: Float32Array, i: number, ox: number, oy: number, oz: number): void => {
      const x = src[i]! - ox;
      const y = src[i + 1]! - oy;
      const z = src[i + 2]! - oz;
      const d = (kx * x + ky * y + kz * z) * (1 - c);
      dst[i] = ox + x * c + (ky * z - kz * y) * s + kx * d;
      dst[i + 1] = oy + y * c + (kz * x - kx * z) * s + ky * d;
      dst[i + 2] = oz + z * c + (kx * y - ky * x) * s + kz * d;
    };
    for (let i = r.from * 3; i < r.to * 3; i += 3) {
      turn(t.positions, out.positions, i, r.at[0], r.at[1], r.at[2]);
      turn(t.normals, out.normals, i, 0, 0, 0);
    }
  }
};
