import { poseDoor } from "../src/renderer/vehicle-door";
import type { VehicleTemplate } from "../src/renderer/vehicle-models";
import type { Rgba } from "./png-rgba";
import type { SeatAt } from "./vehicle-probes";

/**
 * Probes of a close-up's driver's door (the user's decision of 6.12: the door cut out along the car's real line, its
 * opening and its card from inside with no strip of paint and no slit, the door from outside the side's own panel), in
 * the template's frame (the simulation's: the driver's side -x). What the player sees, by rays against the faces the
 * renderer draws (back faces culled) and the skin's texels where they meet them (the paint: the kit's alpha code
 * 128, ADR-0022). The looks' tests hold each look's file to them, and the glitch scan every close-up of the street.
 */

/** The kit's alpha code (ADR-0022) of a texel tinted by the vehicle's paint. */
const TINTED = 128;
/** The grid over the door's side (m): a point of its panel has its four neighbours on the panel too (one step within its edge). */
const STEP = 0.025;
/** The door's parts may lie this far past its outward faces' hull in the side view (m). */
const PAST = 0.01;
/** A cut through the side's paint: the door's paint and the body's meeting along edges this long at least (m). */
const CUT = 0.05;
/** The rays' grid's cell (m): some 11 thousand faces of a close-up in some 20 thousand cells, a few faces a cell. */
const CELL = 0.06;

interface Hit {
  readonly face: number;
  readonly paint: boolean;
  readonly dist: number;
}

/** The faces as rays meet them (corners and edges, the corners' normals summed) and each face's UVs' middle. */
const faces = (positions: Float32Array, normals: Float32Array, t: VehicleTemplate): Float64Array => {
  const I = t.indices;
  const out = new Float64Array((I.length / 3) * 14);
  for (let i = 0, f = 0; i < I.length; i += 3, f += 14) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!];
    for (let k = 0; k < 3; k++) {
      out[f + k] = positions[a * 3 + k]!;
      out[f + 3 + k] = positions[b * 3 + k]! - positions[a * 3 + k]!;
      out[f + 6 + k] = positions[c * 3 + k]! - positions[a * 3 + k]!;
      out[f + 9 + k] = normals[a * 3 + k]! + normals[b * 3 + k]! + normals[c * 3 + k]!;
    }
    out[f + 12] = (t.uvs[a * 2]! + t.uvs[b * 2]! + t.uvs[c * 2]!) / 3;
    out[f + 13] = (t.uvs[a * 2 + 1]! + t.uvs[b * 2 + 1]! + t.uvs[c * 2 + 1]!) / 3;
  }
  return out;
};

/** Is the skin's texel at a UV the paint's? */
const paintAt = (skin: Rgba, u: number, v: number): boolean => {
  const x = Math.min(skin.width - 1, Math.max(0, Math.floor(u * skin.width)));
  const y = Math.min(skin.height - 1, Math.max(0, Math.floor(v * skin.height)));
  return skin.data[4 * (y * skin.width + x) + 3] === TINTED;
};

/** Where a ray (origin `o`, unit direction `d`) meets face `f` turned to it (Möller-Trumbore), else -1. */
const meet = (F: Float64Array, f: number, o: readonly number[], d: readonly number[]): number => {
  const [dx, dy, dz] = [d[0]!, d[1]!, d[2]!];
  if (F[f + 9]! * dx + F[f + 10]! * dy + F[f + 11]! * dz >= 0) return -1;
  const [e1x, e1y, e1z, e2x, e2y, e2z] = [F[f + 3]!, F[f + 4]!, F[f + 5]!, F[f + 6]!, F[f + 7]!, F[f + 8]!];
  const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x];
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return -1;
  const [sx, sy, sz] = [o[0]! - F[f]!, o[1]! - F[f + 1]!, o[2]! - F[f + 2]!];
  const u = (sx * px + sy * py + sz * pz) / det;
  if (u < 0 || u > 1) return -1;
  const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x];
  const w = (dx * qx + dy * qy + dz * qz) / det;
  if (w < 0 || u + w > 1) return -1;
  return (e2x * qx + e2y * qy + e2z * qz) / det;
};

/** The faces (`faces`) in a uniform grid of `CELL` cubes, each face in every cell its box overlaps. */
interface Grid {
  readonly F: Float64Array;
  readonly lo: readonly number[];
  readonly n: readonly number[];
  readonly cells: ReadonlyMap<number, readonly number[]>;
}

const grid = (F: Float64Array): Grid => {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const box = (f: number, k: number) => [F[f + k]!, F[f + k]! + F[f + 3 + k]!, F[f + k]! + F[f + 6 + k]!];
  for (let f = 0; f < F.length; f += 14) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k]!, ...box(f, k));
      hi[k] = Math.max(hi[k]!, ...box(f, k));
    }
  }
  const n = lo.map((l, k) => Math.max(1, Math.ceil((hi[k]! - l) / CELL)));
  const cell = (v: number, k: number) => Math.min(n[k]! - 1, Math.max(0, Math.floor((v - lo[k]!) / CELL)));
  const cells = new Map<number, number[]>();
  for (let f = 0; f < F.length; f += 14) {
    const [a, b] = [0, 1, 2].map((k) => [cell(Math.min(...box(f, k)), k), cell(Math.max(...box(f, k)), k)]).reduce<[number[], number[]]>(([l, h], [x, y]) => [[...l, x!], [...h, y!]], [[], []]);
    for (let i = a[0]!; i <= b[0]!; i++) {
      for (let j = a[1]!; j <= b[1]!; j++) {
        for (let k = a[2]!; k <= b[2]!; k++) {
          const key = (i * n[1]! + j) * n[2]! + k;
          const list = cells.get(key);
          if (list) list.push(f);
          else cells.set(key, [f]);
        }
      }
    }
  }
  return { F, lo, n, cells };
};

/**
 * The nearest face turned to the ray within `far`, faces `skip` says left out: the grid's cells along the ray in turn
 * (Amanatides and Woo's traversal, 1987), done at the first cell a hit lies within.
 */
const firstHit = (g: Grid, skin: Rgba, o: readonly number[], d: readonly number[], far: number, skip?: (face: number) => boolean): Hit | null => {
  // The ray within the grid's box (slabs).
  let [t0, t1] = [0, far];
  for (let k = 0; k < 3; k++) {
    const [a, b] = [(g.lo[k]! - o[k]!) / d[k]!, (g.lo[k]! + g.n[k]! * CELL - o[k]!) / d[k]!];
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    [t0, t1] = [Math.max(t0, Math.min(a, b)), Math.min(t1, Math.max(a, b))];
  }
  if (t0 > t1) return null;
  const at = [0, 1, 2].map((k) => Math.min(g.n[k]! - 1, Math.max(0, Math.floor((o[k]! + d[k]! * t0 - g.lo[k]!) / CELL))));
  const step = [0, 1, 2].map((k) => (d[k]! > 0 ? 1 : -1));
  const next = [0, 1, 2].map((k) => (d[k] === 0 ? Infinity : (g.lo[k]! + (at[k]! + (d[k]! > 0 ? 1 : 0)) * CELL - o[k]!) / d[k]!));
  const delta = [0, 1, 2].map((k) => (d[k] === 0 ? Infinity : CELL / Math.abs(d[k]!)));
  let best: { face: number; dist: number } | null = null;
  for (;;) {
    for (const f of g.cells.get((at[0]! * g.n[1]! + at[1]!) * g.n[2]! + at[2]!) ?? []) {
      const dist = meet(g.F, f, o, d);
      if (dist > 0 && dist < far && (!best || dist < best.dist) && !skip?.(f / 14)) best = { face: f / 14, dist };
    }
    const k = next[0]! < next[1]! ? (next[0]! < next[2]! ? 0 : 2) : next[1]! < next[2]! ? 1 : 2;
    if ((best && best.dist <= next[k]!) || next[k]! > t1) break;
    at[k] = at[k]! + step[k]!;
    if (at[k]! < 0 || at[k]! >= g.n[k]!) break;
    next[k] = next[k]! + delta[k]!;
  }
  return best && { ...best, paint: paintAt(skin, g.F[best.face * 14 + 12]!, g.F[best.face * 14 + 13]!) };
};

const f2 = (v: number) => v.toFixed(2);

/** What is wrong with a door, by kind: each a list of places (z/y, m) or pieces; empty lists when nothing. */
export interface DoorFaults {
  /**
   * The door sliced out of the side's paint: its paint and the body's meeting edge to edge (a cut, its corners the
   * same on both), so a strip of the wing or the sill goes with the door, or of the door stays in its opening.
   */
  readonly strips: string[];
  /** The door up, through its opening from outside: the body's paint (a strip in the opening) or the street (a slit). */
  readonly opening: string[];
  /** The door shut, from her eye toward its panel: the paint (its skin's inside) or the street (a slit by its card). */
  readonly card: string[];
  /**
   * The door's shape: its parts past what it shows outside (the side view's hull of its faces turned out: its skin,
   * glass and mirror) by over `PAST`, its card or its edges standing out of the lifted door.
   */
  readonly shape: string[];
}

/**
 * The door's faults (`DoorFaults`) on a close-up `t` with its skin's texels `skin`, the driver at `seat`. The door's
 * panel: the points of a grid over its side where a ray from outside meets the door's own paint first, shut, and so do
 * its four neighbours (a point of the panel, not of its edge).
 */
export const doorFaults = (t: VehicleTemplate, skin: Rgba, seat: SeatAt): DoorFaults => {
  const door = t.door;
  if (!door) return { strips: [], opening: [], card: [], shape: [] };
  const side = door.side;
  const I = t.indices;
  const inDoor = (face: number) => I[face * 3]! >= door.first && I[face * 3]! < door.first + door.count;
  const shut = grid(faces(t.positions, t.normals, t));
  const posed = poseDoor(t, door, 1, { positions: new Float32Array(0), normals: new Float32Array(0) });
  const open = grid(faces(posed.positions, posed.normals, t));
  const [lo, hi] = [
    [Infinity, Infinity],
    [-Infinity, -Infinity],
  ];
  for (let v = door.first; v < door.first + door.count; v++) {
    for (const k of [1, 2]) {
      lo[k - 1] = Math.min(lo[k - 1]!, t.positions[v * 3 + k]!);
      hi[k - 1] = Math.max(hi[k - 1]!, t.positions[v * 3 + k]!);
    }
  }
  const out = side * 2;
  const [rows, cols] = [Math.floor((hi[0]! - lo[0]!) / STEP) + 1, Math.floor((hi[1]! - lo[1]!) / STEP) + 1];
  // Where a ray from outside meets the door's paint first, shut: its distance there, else NaN.
  const panel = new Float64Array(rows * cols).fill(Number.NaN);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = firstHit(shut, skin, [out, lo[0]! + r * STEP, lo[1]! + c * STEP], [-side, 0, 0], 4);
      if (h && inDoor(h.face) && h.paint) panel[r * cols + c] = h.dist;
    }
  }
  const on = (r: number, c: number) => r >= 0 && c >= 0 && r < rows && c < cols && !Number.isNaN(panel[r * cols + c]!);
  const eye = [seat.x, seat.y - 0.33 + 0.95, seat.z];
  const opening: string[] = [];
  const card: string[] = [];
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dr, dc]) => on(r + dr!, c + dc!))) continue;
      const [y, z] = [lo[0]! + r * STEP, lo[1]! + c * STEP];
      const at = `${f2(z)}/${f2(y)}`;
      const through = firstHit(open, skin, [out, y, z], [-side, 0, 0], 4, inDoor);
      if (!through) opening.push(`slit ${at}`);
      else if (through.paint) opening.push(`paint ${at}`);
      // Toward the panel's skin from her eye: the panel's own outer face is turned away (culled).
      const d = [out - side * panel[r * cols + c]! - eye[0]!, y - eye[1]!, z - eye[2]!];
      const len = Math.hypot(d[0]!, d[1]!, d[2]!);
      const inside = firstHit(shut, skin, eye, [d[0]! / len, d[1]! / len, d[2]! / len], 2.5);
      if (!inside) card.push(`slit ${at}`);
      else if (inside.paint) card.push(`paint ${at}`);
    }
  }
  return { strips: strips(t, skin, inDoor), opening, card, shape: shape(t, side) };
};

/** Union-find over keys: each key's root, and the union of two. */
const pieces = () => {
  const parent = new Map<string, string>();
  const root = (k: string): string => {
    const p = parent.get(k) ?? k;
    if (p === k) return k;
    const r = root(p);
    parent.set(k, r);
    return r;
  };
  return { root, join: (a: string, b: string) => parent.set(root(a), root(b)) };
};

/**
 * Strips cut off along the door's line (`DoorFaults.strips`): the paint's faces of the door and of the body in pieces
 * (corners at the same place joined), and where a door's piece and a body's meet along a cut (an edge both have),
 * each must be its side's largest, the door's panel and the body's shell (the first car's door, sliced out of its
 * welded body along its own lines, is one piece cut from the other). A smaller one on either side of a cut over `CUT`
 * long is a strip: of the wing or the sill come away with the door, or of the door's panel left in its opening.
 */
const strips = (t: VehicleTemplate, skin: Rgba, inDoor: (face: number) => boolean): string[] => {
  const [P, U, I] = [t.positions, t.uvs, t.indices];
  const at = (v: number) => `${P[v * 3]},${P[v * 3 + 1]},${P[v * 3 + 2]}`;
  const sides = [pieces(), pieces()];
  const edges = [new Map<string, number>(), new Map<string, number>()];
  const faces: [number, number][] = [];
  for (let f = 0; f < I.length / 3; f++) {
    const [a, b, c] = [I[f * 3]!, I[f * 3 + 1]!, I[f * 3 + 2]!];
    if (!paintAt(skin, (U[a * 2]! + U[b * 2]! + U[c * 2]!) / 3, (U[a * 2 + 1]! + U[b * 2 + 1]! + U[c * 2 + 1]!) / 3)) continue;
    const k = inDoor(f) ? 0 : 1;
    sides[k]!.join(at(a), at(b));
    sides[k]!.join(at(b), at(c));
    faces.push([f, k]);
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
      const [kp, kq] = [at(p), at(q)];
      edges[k]!.set(kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`, p);
    }
  }
  // Each side's pieces' areas, and its largest.
  const area = [new Map<string, number>(), new Map<string, number>()];
  for (const [f, k] of faces) {
    const [a, b, c] = [I[f * 3]!, I[f * 3 + 1]!, I[f * 3 + 2]!].map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]);
    const [e1, e2] = [b!.map((x, i) => x - a![i]!), c!.map((x, i) => x - a![i]!)];
    const s = Math.hypot(e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!) / 2;
    const r = sides[k]!.root(at(I[f * 3]!));
    area[k]!.set(r, (area[k]!.get(r) ?? 0) + s);
  }
  const largest = area.map((m) => [...m].reduce((p, q) => (q[1] > p[1] ? q : p), ["", 0])[0]);
  const cut = new Map<string, { length: number; z: number; y: number }>();
  for (const [key, p] of edges[0]!) {
    if (!edges[1]!.has(key)) continue;
    const [kp, kq] = key.split("|") as [string, string];
    const [a, b] = [kp, kq].map((k) => k.split(",").map(Number));
    const length = Math.hypot(a![0]! - b![0]!, a![1]! - b![1]!, a![2]! - b![2]!);
    for (const k of [0, 1]) {
      const r = sides[k]!.root(kp);
      if (r === largest[k]) continue;
      const tag = `${k === 0 ? "door" : "body"} ${r}`;
      const c = cut.get(tag) ?? { length: 0, z: P[p * 3 + 2]!, y: P[p * 3 + 1]! };
      cut.set(tag, { ...c, length: c.length + length });
    }
  }
  return [...cut]
    .filter(([, c]) => c.length > CUT)
    .map(([tag, c]) => `${tag.startsWith("door") ? "the body's paint with the door" : "the door's paint left on the body"}: ${(area[tag.startsWith("door") ? 0 : 1]!.get(tag.slice(5))! * 1e4).toFixed(0)} cm² along ${c.length.toFixed(2)} m of cut at ${f2(c.z)}/${f2(c.y)}`);
};

/** The convex hull of points (z, y), counter-clockwise (Andrew's monotone chain). */
const hull = (pts: [number, number][]): [number, number][] => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const half = (q: [number, number][]) => {
    const out: [number, number][] = [];
    for (const v of q) {
      while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, v) <= 0) out.pop();
      out.push(v);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
};

/** The door's vertices past the side view's hull of its faces turned out (`DoorFaults.shape`), the furthest per 5 cm of its run. */
const shape = (t: VehicleTemplate, side: number): string[] => {
  const door = t.door!;
  const [P, N, I] = [t.positions, t.normals, t.indices];
  const out: [number, number][] = [];
  for (let f = 0; f < I.length / 3; f++) {
    const [a, b, c] = [I[f * 3]!, I[f * 3 + 1]!, I[f * 3 + 2]!];
    if (a < door.first || a >= door.first + door.count || (N[a * 3]! + N[b * 3]! + N[c * 3]!) * side < 0.9) continue;
    for (const v of [a, b, c]) out.push([P[v * 3 + 2]!, P[v * 3 + 1]!]);
  }
  const h = hull(out);
  if (h.length < 3) return [];
  const past = new Map<number, [number, number, number]>();
  for (let v = door.first; v < door.first + door.count; v++) {
    const [z, y] = [P[v * 3 + 2]!, P[v * 3 + 1]!];
    let d = -Infinity;
    for (let i = 0; i < h.length; i++) {
      const [a, b] = [h[i]!, h[(i + 1) % h.length]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      d = Math.max(d, ((b[0] - a[0]) * (a[1] - y) - (b[1] - a[1]) * (a[0] - z)) / len);
    }
    const bin = Math.round(z / 0.05);
    if (d > PAST && d > (past.get(bin)?.[2] ?? 0)) past.set(bin, [z, y, d]);
  }
  return [...past.values()].map(([z, y, d]) => `${f2(z)}/${f2(y)} ${(d * 100).toFixed(0)} cm past`);
};
