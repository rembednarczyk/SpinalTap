import type { VehicleTemplate } from "../src/renderer/vehicle-models";

/**
 * Probes of a car's close-up from the driver's seat (4.12), in its own frame (the simulation's: the seat is
 * `driverSeat`, the driver's side is -x): what she sits on, what she sees round her and out of her window. The
 * looks' tests hold each look's file to them, and the glitch scan every close-up of the street (G-1104).
 */

/** Where the driver's hips are (`driverSeat`). */
export interface SeatAt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A template's surfaces over (x, z), lowest first. */
export const surfacesAt = (t: VehicleTemplate, x: number, z: number): number[] => {
  const [P, I] = [t.positions, t.indices];
  const ys: number[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!] as const);
    const d = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((x - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (z - a![2])) / d;
    const w = ((b![0] - a![0]) * (z - a![2]) - (x - a![0]) * (b![2] - a![2])) / d;
    if (u >= 0 && w >= 0 && u + w <= 1) ys.push(a![1] + u * (b![1] - a![1]) + w * (c![1] - a![1]));
  }
  return ys.sort((p, q) => p - q);
};

/**
 * Whether a ray from `o` along `d` meets a triangle of the template turned to it (its corners' normals against the
 * ray) within 2.5 m: what the renderer, culling back faces, draws there (Möller-Trumbore).
 */
export const seesFace = (t: VehicleTemplate, o: readonly number[], d: readonly number[]): boolean => {
  const [P, N, I] = [t.positions, t.normals, t.indices];
  const v = (i: number) => [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!];
  const sub = (a: number[], b: readonly number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  const cross = (a: readonly number[], b: readonly number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
  const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!];
    const facing = [a, b, c].reduce((s, k) => s + N[k * 3]! * d[0]! + N[k * 3 + 1]! * d[1]! + N[k * 3 + 2]! * d[2]!, 0);
    if (facing >= 0) continue;
    const [p0, e1, e2] = [v(a), sub(v(b), v(a)), sub(v(c), v(a))];
    const p = cross(d, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-12) continue;
    const s = sub([...o], p0);
    const u = dot(s, p) / det;
    const q = cross(s, e1);
    const w = dot(d, q) / det;
    const dist = dot(e2, q) / det;
    if (u >= 0 && w >= 0 && u + w <= 1 && dist > 0 && dist < 2.5) return true;
  }
  return false;
};

const f2 = (y: number | undefined) => (y === undefined ? "none" : y.toFixed(2));

/**
 * What is wrong where the simulation seats her: measured at her hips and round them (a hand's breadth each way),
 * the floor 0.15 m under her at least and off the road, the seat's cushion under her (8 cm under her hips at
 * most), nothing over it up to 0.85 m; the roof over her head from 1.05 m up. Empty when nothing.
 */
export const seatFaults = (t: VehicleTemplate, seat: SeatAt): string[] => {
  const out: string[] = [];
  for (const [dx, dz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.15], [0, -0.15]] as const) {
    const ys = surfacesAt(t, seat.x + dx, seat.z + dz);
    if (!(ys[0]! < seat.y - 0.15 && ys[0]! > 0.05)) out.push(`floor at ${dx},${dz}: ${f2(ys[0])}`);
    const over = ys.filter((y) => y > seat.y - 0.08 && y < 0.85);
    if (over.length) out.push(`room at ${dx},${dz}: ${over.map(f2).join(" ")}`);
  }
  if (!surfacesAt(t, seat.x, seat.z).some((y) => y > 0.15 && y <= seat.y - 0.08)) out.push("no cushion");
  for (const dz of [0.05, -0.1]) {
    const roof = surfacesAt(t, seat.x, seat.z + dz).find((y) => y > 0.85);
    if (!(roof! > 1.05)) out.push(`roof at ${dz}: ${f2(roof)}`);
  }
  return out;
};

/**
 * The rays out of the cabin with no face turned to her eye (azimuth/elevation, degrees): down all round and up
 * from it, the road seen through the floor or the sky through the roof. Empty when the cabin is closed.
 */
export const openRays = (t: VehicleTemplate, seat: SeatAt): string[] => {
  const eye = [seat.x, 0.95, seat.z - 0.3] as const;
  const open: string[] = [];
  for (let az = 0; az < 360; az += 30) {
    for (const el of [-25, -45, -70, 80]) {
      const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
      if (!seesFace(t, eye, [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)])) open.push(`${az}/${el}`);
    }
  }
  return open;
};

/**
 * The rays from her eye out through the driver's window (her side, from its rear to its front, up/forward) that
 * meet a face turned to her: the street hidden by her own door (G-1104: the engine's copy of a door's glass, a
 * black slab). Empty when the window is clear.
 */
export const windowHits = (t: VehicleTemplate, seat: SeatAt): string[] => {
  const eye = [seat.x, 0.95, seat.z] as const;
  return ([[0.15, 0.6], [0.2, 1.0], [0.1, 1.4]] as const)
    .filter(([dy, dz]) => {
      const l = Math.hypot(1, dy, dz);
      return seesFace(t, eye, [Math.sign(seat.x) / l, dy / l, dz / l]);
    })
    .map(([dy, dz]) => `${dy}/${dz}`);
};
