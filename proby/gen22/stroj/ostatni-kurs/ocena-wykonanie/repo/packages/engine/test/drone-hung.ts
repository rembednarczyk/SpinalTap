// @ts-expect-error The engine is typed for the browser; the tests read the kit off disk.
import { readFileSync } from "node:fs";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { boxDrone, type DroneTemplate, propsDrone } from "../src/renderer/drones/drone-models";
import type { DroneKind } from "../src/renderer/drones/drone-flight";

/*
 * What hangs under a drone (the courier's parcel, G-1163; the ad drone's screen, G-1194) and what holds it up: the
 * parts standing on its top, each with the hull's underside over it as rays up from under it find it (the attachment
 * point the model's `socket` of tools/city_drones.py finds the same way).
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("drone-props.glb")));

/** What glows (a lamp, a stripe): not what the load hangs from. */
const LIGHTS = ["neon-red", "neon-blue", "neon-green", "neon-amber", "neon-pink", "neon-cyan", "neon-violet", "win-white"];
/** A part's top no further under the hull than this (m); its foot this near the load's top. */
export const GAP = 0.01;

type V = readonly [number, number, number];
type Tri = readonly [V, V, V];
export interface Bounds {
  readonly min: V;
  readonly max: V;
}
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How far up from `o` a ray meets the triangle (Möller-Trumbore), Infinity for none. */
const upHit = (o: V, [a, b, c]: Tri): number => {
  const d: V = [0, 1, 0];
  const [e1, e2] = [sub(b, a), sub(c, a)];
  const h = cross(d, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return Infinity;
  const s = sub(o, a);
  const u = dot(s, h) / det;
  const q = cross(s, e1);
  const v = dot(d, q) / det;
  const t = dot(e2, q) / det;
  return u >= 0 && v >= 0 && u + v <= 1 && t > 1e-6 ? t : Infinity;
};

/** The template's load (its triangles on `swatch`) and the rest of its body as parts: runs of triangles sharing corners, lights left out. */
const parts = (t: DroneTemplate, swatch: string): { load: Tri[]; rest: Tri[][] } => {
  const p = (v: number): V => [t.positions[v * 3]!, t.positions[v * 3 + 1]!, t.positions[v * 3 + 2]!];
  const at = (s: string) => swatchUv(data, s);
  const on = (v: number, s: string) => Math.abs(t.uvs[v * 2]! - at(s)[0]) < 1e-4 && Math.abs(t.uvs[v * 2 + 1]! - at(s)[1]) < 1e-4;
  const parent = new Map<string, string>();
  const find = (k: string): string => (parent.get(k) === k ? k : find(parent.get(k)!));
  const load: Tri[] = [];
  const tris: { key: string; tri: Tri }[] = [];
  for (let i = 0; i < t.indices.length; i += 3) {
    const vs = [t.indices[i]!, t.indices[i + 1]!, t.indices[i + 2]!];
    const tri = vs.map(p) as unknown as Tri;
    if (on(vs[0]!, swatch)) load.push(tri);
    else if (!LIGHTS.some((s) => on(vs[0]!, s))) {
      const keys = tri.map((q) => q.map((x) => Math.round(x * 1e4)).join(","));
      for (const k of keys) if (!parent.has(k)) parent.set(k, k);
      for (const k of keys.slice(1)) parent.set(find(k), find(keys[0]!));
      tris.push({ key: keys[0]!, tri });
    }
  }
  const groups = new Map<string, Tri[]>();
  for (const { key, tri } of tris) groups.set(find(key), [...(groups.get(find(key)) ?? []), tri]);
  return { load, rest: [...groups.values()] };
};

const bounds = (tris: readonly Tri[]): Bounds => {
  const pts = tris.flat();
  const min = [0, 1, 2].map((a) => Math.min(...pts.map((q) => q[a]!))) as unknown as V;
  const max = [0, 1, 2].map((a) => Math.max(...pts.map((q) => q[a]!))) as unknown as V;
  return { min, max };
};

/** A part standing on the load: its bounds, the hull's underside over its middle, corners and the middles of its sides (a millimetre in), and a line for a failure. */
export interface Hold {
  readonly box: Bounds;
  readonly highest: number;
  readonly where: string;
}

/** Whether the template has its load (on `swatch`), and the parts whose foot is on the load's top within its footprint, up from there. */
export const holds = (t: DroneTemplate, swatch: string): { readonly load: boolean; readonly holds: readonly Hold[] } => {
  const { load, rest } = parts(t, swatch);
  if (load.length === 0) return { load: false, holds: [] };
  const box = bounds(load);
  const top = box.max[1];
  const inside = (b: Bounds) => b.min[0] >= box.min[0] && b.max[0] <= box.max[0] && b.min[2] >= box.min[2] && b.max[2] <= box.max[2];
  const standing = rest.filter((tris) => {
    const b = bounds(tris);
    return Math.abs(b.min[1] - top) < GAP && inside(b) && b.max[1] > top + GAP;
  });
  const hull = rest.filter((tris) => !standing.includes(tris)).flat();
  const out = standing.map((tris): Hold => {
    const h = bounds(tris);
    const xs = [h.min[0] + 1e-3, (h.min[0] + h.max[0]) / 2, h.max[0] - 1e-3];
    const zs = [h.min[2] + 1e-3, (h.min[2] + h.max[2]) / 2, h.max[2] - 1e-3];
    const under = xs.flatMap((x) => zs.map((z) => top + Math.min(...hull.map((tri) => upHit([x, top, z], tri)))));
    const where = `${h.min[1].toFixed(3)}..${h.max[1].toFixed(3)} at x ${((h.min[0] + h.max[0]) / 2).toFixed(2)}, z ${((h.min[2] + h.max[2]) / 2).toFixed(2)}, hull ${under.map((y) => y.toFixed(3)).join(" ")}`;
    return { box: h, highest: Math.max(...under), where };
  });
  return { load: true, holds: out };
};

/** Every version of a kind: the near model of drone-props.glb (tools/city_drones.py) and the boxes drawn far and without the file. */
export const versions = (kind: DroneKind): [string, DroneTemplate][] => [
  ["near (drone-props.glb)", propsDrone(data, props, kind)!],
  ["far and without the file (boxes)", boxDrone(data, kind)],
];
