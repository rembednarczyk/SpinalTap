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
 * How far her hips sit over a car's (`driverSeat`'s 0.33 m): the heights below are a car's on its wheels, each this
 * much higher in a car whose cabin stands higher (Tessen's patrol car on repulsors, its floor 0.8 m over the road
 * at its hover, ADR-0116). 0 in every car on wheels, whose checks stay as they were.
 */
const CAR_HIPS = 0.33;

/** A node's extras straight from a GLB's JSON chunk (the engine's parser keeps only what it draws with). */
export const glbExtras = (bytes: ArrayBuffer, name: string): Record<string, unknown> => {
  const view = new DataView(bytes);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, view.getUint32(12, true)))) as { nodes: { name?: string; extras?: Record<string, unknown> }[] };
  return json.nodes.find((n) => n.name === name)?.extras ?? {};
};
const rise = (seat: SeatAt): number => seat.y - CAR_HIPS;

/**
 * What is wrong where the simulation seats her: measured at her hips and round them (a hand's breadth each way),
 * the floor 0.15 m under her at least and off the road, the seat's cushion under her (8 cm under her hips at
 * most), nothing over it up to 0.85 m; the roof over her head from 1.05 m up (in a car, `rise` higher in a taller one). Empty when nothing.
 */
export const seatFaults = (t: VehicleTemplate, seat: SeatAt): string[] => {
  const out: string[] = [];
  for (const [dx, dz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.15], [0, -0.15]] as const) {
    const ys = surfacesAt(t, seat.x + dx, seat.z + dz);
    if (!(ys[0]! < seat.y - 0.15 && ys[0]! > rise(seat) + 0.05)) out.push(`floor at ${dx},${dz}: ${f2(ys[0])}`);
    const over = ys.filter((y) => y > seat.y - 0.08 && y < rise(seat) + 0.85);
    if (over.length) out.push(`room at ${dx},${dz}: ${over.map(f2).join(" ")}`);
  }
  if (!surfacesAt(t, seat.x, seat.z).some((y) => y > rise(seat) + 0.15 && y <= seat.y - 0.08)) out.push("no cushion");
  for (const dz of [0.05, -0.1]) {
    const roof = surfacesAt(t, seat.x, seat.z + dz).find((y) => y > rise(seat) + 0.85);
    if (!(roof! > rise(seat) + 1.05)) out.push(`roof at ${dz}: ${f2(roof)}`);
  }
  return out;
};

/** The elevations (degrees) `openRays` looks along: down all round and up. */
export const DOWN_AND_UP: readonly number[] = [-25, -45, -70, 80];
/** And level round her (G-1627): the cabin's walls and frames between its panes, where the panes don't cover. */
export const LEVEL: readonly number[] = [-10, 0, 10, 20];

/**
 * The rays out of the cabin with no face turned to her eye (azimuth/elevation, degrees): down all round and up
 * from it (`DOWN_AND_UP`), the road seen through the floor or the sky through the roof; or along `elevations`.
 * Empty when the cabin is closed.
 */
export const openRays = (t: VehicleTemplate, seat: SeatAt, elevations: readonly number[] = DOWN_AND_UP): string[] => {
  const eye = [seat.x, rise(seat) + 0.95, seat.z - 0.3] as const;
  const open: string[] = [];
  for (let az = 0; az < 360; az += 30) {
    for (const el of elevations) {
      const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
      if (!seesFace(t, eye, [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)])) open.push(`${az}/${el}`);
    }
  }
  return open;
};

/** Her side looked over pane by pane (G-1635): azimuths from ahead of her to behind her, elevations under the belt to the canopy over her (degrees). */
const SIDE_AZ: readonly number[] = Array.from({ length: 33 }, (_, i) => 10 + i * 5);
const SIDE_EL: readonly number[] = Array.from({ length: 19 }, (_, i) => -20 + i * 5);
/**
 * Her view ahead over the dashboard and the wheel (G-1643): azimuths 15 degrees to either side of straight ahead (to her
 * side +), elevations level to 10 degrees up. Every ray leaves through a pane: the windscreen.
 */
const AHEAD_AZ: readonly number[] = Array.from({ length: 7 }, (_, i) => -15 + i * 5);
const AHEAD_EL: readonly number[] = [0, 5, 10];

/**
 * The rays from her eye out through the driver's window that meet a face turned to her: the street hidden by her own
 * door (G-1104: the engine's copy of a door's glass, a black slab). With no `kind` along a sedan's window (her side,
 * from its rear to its front, `dy/dz` up/forward); with the close-up's `kind` (its panes and its inside, G-1635) along
 * every ray round her side (`az/el`, degrees) that, the cabin taken out, leaves through a pane, not its body's paint:
 * a part inside turned to her before that pane (a lining over the glass) is a finding, a hovercar's frame with no
 * pane behind it not. And ahead of her (`AHEAD_AZ`, G-1643: a hovercar's windscreen painted on its near version, lined
 * on the close-up, a dark sheet over the dashboard) a ray that leaves through the body, not a pane, `az/el ahead`. Empty
 * when the window is clear.
 */
export const windowHits = (t: VehicleTemplate, seat: SeatAt, kind?: (triangle: number) => GlassKind): string[] => {
  const eye = [seat.x, rise(seat) + 0.95, seat.z] as const;
  if (!kind) return sedanWindowHits(t, seat);
  const F = faceTable(t);
  const out: string[] = [];
  const rays = [...SIDE_AZ.flatMap((az) => SIDE_EL.map((el) => [az, el, 0] as const)), ...AHEAD_AZ.flatMap((az) => AHEAD_EL.map((el) => [az, el, 1] as const))];
  for (const [az, el, ahead] of rays) {
    const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
    const hits = hitsAlong(F, eye, [Math.sign(seat.x) * Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], 2.5);
    const shell = hits.find((x) => kind(x.face) !== "inside");
    if (ahead && shell && kind(shell.face) !== "glass") out.push(`${az}/${el} ahead`);
    else if (shell && kind(shell.face) === "glass" && hits.some((x) => x.facing && x.dist < shell.dist - 1e-4)) out.push(`${az}/${el}`);
  }
  return out;
};

/** A plate behind a close-up's panes (its file's `plates`, ADR-0131 pkt 5) and its panes (`glass`), by triangle. */
export interface PlatesAt {
  readonly plate: (triangle: number) => boolean;
  readonly glass: (triangle: number) => boolean;
}

/**
 * `windowHits` with no `kind`: a sedan's window, its three rays (`dy/dz`) meeting a face turned to her within 2.5 m. On a
 * close-up with plates (`plates`) a plate turned to her counts before a pane alone (at it a tenth of a millimetre on): one
 * laid on the body from inside with no pane behind it is the body's (a hovercar's pillar, culled from her seat before
 * ADR-0131 3b, the street seen through a pane across the cabin through it), not her window.
 */
export const sedanWindowHits = (t: VehicleTemplate, seat: SeatAt, plates?: PlatesAt): string[] => {
  const eye = [seat.x, rise(seat) + 0.95, seat.z] as const;
  const F = plates && faceTable(t);
  return ([[0.15, 0.6], [0.2, 1.0], [0.1, 1.4]] as const)
    .filter(([dy, dz]) => {
      const l = Math.hypot(1, dy, dz);
      const d = [Math.sign(seat.x) / l, dy / l, dz / l];
      if (!F || !plates) return seesFace(t, eye, d);
      const hits = hitsAlong(F, eye, d, 2.5);
      const pane = hits.find((x) => plates.glass(x.face));
      return hits.some((x) => x.facing && (!plates.plate(x.face) || (pane !== undefined && x.dist < pane.dist + 1e-4)));
    })
    .map(([dy, dz]) => `${dy}/${dz}`);
};

/** The template's faces as rays meet them: corners and edges flat, and their corners' normals summed (`seesFace`). */
const faceTable = (t: VehicleTemplate): Float64Array => {
  const [P, N, I] = [t.positions, t.normals, t.indices];
  const out = new Float64Array((I.length / 3) * 12);
  for (let i = 0, f = 0; i < I.length; i += 3, f += 12) {
    const [a, b, c] = [I[i]! * 3, I[i + 1]! * 3, I[i + 2]! * 3];
    for (let k = 0; k < 3; k++) {
      out[f + k] = P[a + k]!;
      out[f + 3 + k] = P[b + k]! - P[a + k]!;
      out[f + 6 + k] = P[c + k]! - P[a + k]!;
      out[f + 9 + k] = N[a + k]! + N[b + k]! + N[c + k]!;
    }
  }
  return out;
};

/** `seesFace` over a `faceTable`: thousands of rays through a close-up of 12 thousand faces. */
const meets = (F: Float64Array, o: readonly number[], d: readonly number[]): boolean => {
  const [ox, oy, oz, dx, dy, dz] = [o[0]!, o[1]!, o[2]!, d[0]!, d[1]!, d[2]!];
  for (let f = 0; f < F.length; f += 12) {
    if (F[f + 9]! * dx + F[f + 10]! * dy + F[f + 11]! * dz >= 0) continue;
    const [e1x, e1y, e1z, e2x, e2y, e2z] = [F[f + 3]!, F[f + 4]!, F[f + 5]!, F[f + 6]!, F[f + 7]!, F[f + 8]!];
    const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x];
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) continue;
    const [sx, sy, sz] = [ox - F[f]!, oy - F[f + 1]!, oz - F[f + 2]!];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x];
    const w = (dx * qx + dy * qy + dz * qz) / det;
    if (w < 0 || u + w > 1) continue;
    const dist = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (dist > 0 && dist < 2.5) return true;
  }
  return false;
};

/**
 * What stands loose by the A-pillar on her side, seen from her eye (the cabin's camera, 1 m up at her hips) along
 * rows 5°, 10° and 15° up (the windscreen's corner ahead of her), straight ahead to 70° to her side in steps of
 * 0.1°: within 3° of the pillar (the widest run of faces in the row), a run of faces narrower than 0.5° with the
 * street on both sides (a sliver: the door frame's lining of 12 thousand triangles, its seals moved in each on its
 * own, the coordinator's review of 4.12) or a slit of street narrower than 0.6° between faces (the pillar and the
 * door's frame apart). Empty when the pillar stands whole.
 */
export const pillarSlivers = (t: VehicleTemplate, seat: SeatAt): string[] => {
  const F = faceTable(t);
  const eye = [seat.x, rise(seat) + 1.0, seat.z] as const;
  const out: string[] = [];
  for (const el of [5, 10, 15]) {
    const e = (el * Math.PI) / 180;
    const hits: boolean[] = [];
    for (let i = 0; i <= 700; i++) {
      const a = (i * 0.1 * Math.PI) / 180;
      hits.push(meets(F, eye, [Math.sign(seat.x) * Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]));
    }
    // Runs of the same (hit or not), each with where it starts and how wide it is (tenths of a degree).
    const runs: { hit: boolean; at: number; n: number }[] = [];
    hits.forEach((h, i) => (runs.length && runs[runs.length - 1]!.hit === h ? runs[runs.length - 1]!.n++ : runs.push({ hit: h, at: i, n: 1 })));
    const inner = runs.slice(1, -1);
    const pillar = inner.filter((r) => r.hit).reduce((p, r) => (r.n > p.n ? r : p), { hit: true, at: 0, n: 0 });
    for (const r of inner) {
      if (r.at + r.n < pillar.at - 30 || r.at > pillar.at + pillar.n + 30) continue;
      if (r.hit && r.n < 5) out.push(`sliver ${el}°/${(r.at / 10).toFixed(1)}° ${(r.n / 10).toFixed(1)}° wide`);
      if (!r.hit && r.n < 6) out.push(`slit ${el}°/${(r.at / 10).toFixed(1)}° ${(r.n / 10).toFixed(1)}° wide`);
    }
  }
  return out;
};

/**
 * The triangles of a model with a corner's normal over 60 degrees off its face (17.12: the close-ups' normals the
 * source's carried through meshoptimizer's collapses, shreds in the toon shader's bands). The file's winding either
 * way round: the normals agree with most faces' turn.
 */
export const normalsOff = (m: { readonly positions: ArrayLike<number>; readonly normals: ArrayLike<number>; readonly indices: ArrayLike<number> }): number => {
  const p = m.positions;
  const n = m.normals;
  const at = (a: number, k: number): number => p[3 * a + k]!;
  const dots: number[][] = [];
  let along = 0;
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [m.indices[i]!, m.indices[i + 1]!, m.indices[i + 2]!];
    const e1 = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)];
    const e2 = [at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
    const f = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const len = Math.hypot(f[0]!, f[1]!, f[2]!) || 1;
    const d = [a, b, c].map((v) => (n[3 * v]! * f[0]! + n[3 * v + 1]! * f[1]! + n[3 * v + 2]! * f[2]!) / len / (Math.hypot(n[3 * v]!, n[3 * v + 1]!, n[3 * v + 2]!) || 1));
    along += d.filter((x) => x > 0).length;
    dots.push(d);
  }
  const sign = along > m.indices.length / 2 ? 1 : -1;
  return dots.filter((d) => Math.min(...d.map((x) => sign * x)) < 0.5).length;
};

/** Every face a ray meets within `far` (m), nearest first: its index, how far, and whether it is turned to the ray. */
const hitsAlong = (F: Float64Array, o: readonly number[], d: readonly number[], far: number): { face: number; dist: number; facing: boolean }[] => {
  const [ox, oy, oz, dx, dy, dz] = [o[0]!, o[1]!, o[2]!, d[0]!, d[1]!, d[2]!];
  const out: { face: number; dist: number; facing: boolean }[] = [];
  for (let f = 0; f < F.length; f += 12) {
    const [e1x, e1y, e1z, e2x, e2y, e2z] = [F[f + 3]!, F[f + 4]!, F[f + 5]!, F[f + 6]!, F[f + 7]!, F[f + 8]!];
    const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x];
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) continue;
    const [sx, sy, sz] = [ox - F[f]!, oy - F[f + 1]!, oz - F[f + 2]!];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x];
    const w = (dx * qx + dy * qy + dz * qz) / det;
    if (w < 0 || u + w > 1) continue;
    const dist = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (dist > 0 && dist < far) out.push({ face: f / 12, dist, facing: F[f + 9]! * dx + F[f + 10]! * dy + F[f + 11]! * dz < 0 });
  }
  return out.sort((a, b) => a.dist - b.dist);
};

/** What a close-up's triangle is to the glass's probe: a pane, the body's shell, or a part inside it (the cabin). */
export type GlassKind = "glass" | "body" | "inside";

/**
 * The rays from her eye (as `openRays`'s) along `elevations` (`LEVEL`: looking round her) that leave the cabin through
 * its walls, not its panes (G-1627): the first of the body's faces met turned away from her (its paint from inside, the
 * street past it; a part inside turned away is culled and passed) or none within 2.5 m, before any face turned to her
 * or any pane (the street through the glass, stage 3 of ADR-0131). A finding: `azimuth/elevation: x, y, z` where the
 * ray leaves, or "out". Empty when only the panes open.
 */
export const wallRays = (t: VehicleTemplate, seat: SeatAt, kind: (triangle: number) => GlassKind, elevations: readonly number[] = LEVEL): string[] => {
  const F = faceTable(t);
  const eye = [seat.x, rise(seat) + 0.95, seat.z - 0.3] as const;
  const out: string[] = [];
  for (let az = 0; az < 360; az += 30) {
    for (const el of elevations) {
      const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
      const d = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
      const hits = hitsAlong(F, eye, d, 2.5);
      const first = hits.find((x) => x.facing || kind(x.face) !== "inside");
      // A lining laid on the paint it lines is met at the same distance: drawn, it hides the street.
      if (first && (first.facing || kind(first.face) === "glass" || hits.some((y) => y.facing && Math.abs(y.dist - first.dist) < 1e-3))) continue;
      out.push(`${az}/${el}: ${first ? eye.map((v, k) => (v + d[k]! * first.dist).toFixed(2)).join(", ") : "out"}`);
    }
  }
  return out;
};

/**
 * What the street will see through a close-up's glass once it is clear (ADR-0131, its gate for the glass of stage 3b):
 * from 16 eyes round the car (4 m off its sides and ends, at 1.2 m and 1.7 m), a ray to the middle of each pane's
 * triangle turned to the eye and not hidden behind the body; past the pane, as the renderer draws it (faces turned away
 * culled), the first face turned to the ray must come before any of the body's faces turned away (its paint from
 * inside: the street through it), or the ray must leave through another pane to the street. A part inside turned away
 * (a door card's back) is culled and passed. A finding: `azimuth/eye height: triangle (x, y, z) to face k at (x, y, z)`,
 * the body's face it went through, or "to no face". `kind(i)`: what triangle i is. Empty when the cabin is closed
 * behind every pane.
 */
export const throughGlass = (t: VehicleTemplate, kind: (triangle: number) => GlassKind): string[] => {
  const F = faceTable(t);
  const P = t.positions;
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) [lo[k], hi[k]] = [Math.min(lo[k]!, P[i + k]!), Math.max(hi[k]!, P[i + k]!)];
  const [cx, cz, hx, hz] = [(lo[0]! + hi[0]!) / 2, (lo[2]! + hi[2]!) / 2, (hi[0]! - lo[0]!) / 2, (hi[2]! - lo[2]!) / 2];
  const glass = (i: number) => kind(i) === "glass";
  const out: string[] = [];
  for (let az = 0; az < 360; az += 45) {
    for (const h of [1.2, 1.7]) {
      const a = (az * Math.PI) / 180;
      const eye = [cx + Math.sin(a) * (hx + 4), h, cz + Math.cos(a) * (hz + 4)];
      for (let f = 0; f < F.length; f += 12) {
        if (!glass(f / 12)) continue;
        const mid = [0, 1, 2].map((k) => F[f + k]! + (F[f + 3 + k]! + F[f + 6 + k]!) / 3);
        const to = mid.map((v, k) => v - eye[k]!);
        const len = Math.hypot(to[0]!, to[1]!, to[2]!);
        const d = to.map((v) => v / len);
        // Turned to the eye, not edge on (within 6 degrees of grazing: a ray along a pane skims the faces behind it).
        const n = Math.hypot(F[f + 9]!, F[f + 10]!, F[f + 11]!) || 1;
        if ((F[f + 9]! * d[0]! + F[f + 10]! * d[1]! + F[f + 11]! * d[2]!) / n > -0.1) continue;
        const hits = hitsAlong(F, eye, d, len + 8);
        const at = hits.findIndex((x) => x.face === f / 12);
        // Hidden behind the body (a pillar, the mirror): the street sees the body there, not the pane.
        if (at < 0 || hits.slice(0, at).some((x) => x.facing && !glass(x.face) && x.dist < len - 1e-4)) continue;
        const past = hits.slice(at + 1).filter((x) => x.dist > len + 1e-4);
        // The first face drawn past the pane (a lining laid on the paint it lines is met at the same distance: either
        // turned to the ray will do), the first of the body's faces culled, and the next pane.
        const shown = past.find((x) => !glass(x.face) && x.facing);
        const hole = past.find((x) => kind(x.face) === "body" && !x.facing && !past.some((y) => y.facing && !glass(y.face) && Math.abs(y.dist - x.dist) < 1e-3));
        const pane = past.find((x) => glass(x.face));
        const end = Math.min(shown?.dist ?? Infinity, hole?.dist ?? Infinity);
        if ((shown && shown.dist <= (hole?.dist ?? Infinity)) || (pane && pane.dist < end)) continue;
        const meet = hole && eye.map((v, k) => (v + d[k]! * hole.dist).toFixed(2)).join(", ");
        out.push(`${az}/${h}: ${f / 12} (${mid.map((v) => v.toFixed(2)).join(", ")}) ${hole ? `to ${hole.face} at (${meet})` : "to no face"}`);
      }
    }
  }
  return out;
};

/**
 * The rays from under the car and low beside it (an overturned or rolled car shows its underside, G-1158; the close-up
 * draws its tilt): from 12 eyes 1.5 m under its footprint and 8 round it 0.05 m up, 2 m off, to a grid over its
 * footprint 0.5 m up (the cabin over the floor). A finding where the first face met past the panes is turned away
 * with none turned to the ray within 1 cm (`hole`), or no face turned to the ray at all (`through`, the street past
 * the car): `under|low x,z: hole|through`. Empty when the underside is whole.
 */
export const underRays = (t: VehicleTemplate, kind: (triangle: number) => GlassKind): string[] => {
  const F = faceTable(t);
  const P = t.positions;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) [lo[k], hi[k]] = [Math.min(lo[k]!, P[i + k]!), Math.max(hi[k]!, P[i + k]!)];
  const [cx, cz, hx, hz] = [(lo[0]! + hi[0]!) / 2, (lo[2]! + hi[2]!) / 2, (hi[0]! - lo[0]!) / 2, (hi[2]! - lo[2]!) / 2];
  const eyes: [string, number[]][] = [];
  for (const x of [-0.6, 0, 0.6]) for (const z of [-0.65, -0.22, 0.22, 0.65]) eyes.push(["under", [cx + x * hx, -1.5, cz + z * hz]]);
  for (let a = 0; a < 360; a += 45) eyes.push(["low", [cx + Math.sin((a * Math.PI) / 180) * (hx + 2), 0.05, cz + Math.cos((a * Math.PI) / 180) * (hz + 2)]]);
  const out: string[] = [];
  for (const [name, eye] of eyes) {
    for (let i = 0; i <= 6; i++) {
      for (let j = 0; j <= 12; j++) {
        const q = [cx + (i / 3 - 1) * 0.7 * hx, 0.5, cz + (j / 6 - 1) * 0.8 * hz];
        const v = [q[0]! - eye[0]!, q[1]! - eye[1]!, q[2]! - eye[2]!];
        const l = Math.hypot(v[0]!, v[1]!, v[2]!);
        const hits = hitsAlong(F, eye, [v[0]! / l, v[1]! / l, v[2]! / l], l + 8).filter((h) => kind(h.face) !== "glass");
        const first = hits[0];
        const at = `${name} ${q[0]!.toFixed(2)},${q[2]!.toFixed(2)}`;
        if (!hits.some((h) => h.facing)) out.push(`${at}: through`);
        else if (first && !first.facing && !hits.some((h) => h.facing && h.dist - first.dist < 0.01)) out.push(`${at}: hole`);
      }
    }
  }
  return out;
};
